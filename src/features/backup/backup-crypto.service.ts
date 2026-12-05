import {
  AESEncryptionKey,
  AESSealedData,
  aesDecryptAsync,
  aesEncryptAsync,
  getRandomBytesAsync
} from "expo-crypto";
import { pbkdf2Async } from "@noble/hashes/pbkdf2.js";
import { sha256 } from "@noble/hashes/sha2.js";

const BACKUP_MAGIC = "PAISAKEEPER_BACKUP";
const BACKUP_FORMAT_VERSION = 1;
const KDF_ITERATIONS = 600000;
const MIN_KDF_ITERATIONS = 100000;
const MAX_KDF_ITERATIONS = 2000000;
const SALT_LENGTH = 16;
const KEY_LENGTH = 32;
const TAG_LENGTH = 16;
const MIN_PASSWORD_LENGTH = 12;
const MAX_PASSWORD_BYTES = 1024;

type BackupEncryptionMetadata = {
  algorithm: "AES-256-GCM";
  kdf: "PBKDF2-SHA256";
  iterations: number;
  salt: string;
};

type EncryptedBackupEnvelope = {
  magic: typeof BACKUP_MAGIC;
  backupFormatVersion: typeof BACKUP_FORMAT_VERSION;
  encryption: BackupEncryptionMetadata;
  payload: string;
};

export class BackupCryptoError extends Error {
  constructor(
    public readonly code:
      | "INVALID_PASSWORD"
      | "INVALID_BACKUP"
      | "UNSUPPORTED_VERSION"
      | "DECRYPT_FAILED"
  , message: string) {
    super(message);
    this.name = "BackupCryptoError";
  }
}

function encodeBase64(bytes: Uint8Array): string {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  let result = "";

  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i];
    const hasB = i + 1 < bytes.length;
    const hasC = i + 2 < bytes.length;
    const b = hasB ? bytes[i + 1] : 0;
    const c = hasC ? bytes[i + 2] : 0;

    result += alphabet[a >> 2];
    result += alphabet[((a & 3) << 4) | (b >> 4)];
    result += hasB ? alphabet[((b & 15) << 2) | (c >> 6)] : "=";
    result += hasC ? alphabet[c & 63] : "=";
  }

  return result;
}

function decodeBase64(value: string): Uint8Array {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

  if (
    !value ||
    value.length % 4 !== 0 ||
    !/^[A-Za-z0-9+/]*={0,2}$/.test(value)
  ) {
    throw new BackupCryptoError("INVALID_BACKUP", "Backup data is invalid.");
  }

  const padding = value.endsWith("==") ? 2 : value.endsWith("=") ? 1 : 0;
  const output = new Uint8Array((value.length / 4) * 3 - padding);
  let outputIndex = 0;

  for (let i = 0; i < value.length; i += 4) {
    const chars = value.slice(i, i + 4);
    const a = alphabet.indexOf(chars[0]);
    const b = alphabet.indexOf(chars[1]);
    const c = chars[2] === "=" ? 0 : alphabet.indexOf(chars[2]);
    const d = chars[3] === "=" ? 0 : alphabet.indexOf(chars[3]);

    if (a < 0 || b < 0 || c < 0 || d < 0) {
      throw new BackupCryptoError("INVALID_BACKUP", "Backup data is invalid.");
    }

    const block = (a << 18) | (b << 12) | (c << 6) | d;

    if (outputIndex < output.length) output[outputIndex++] = (block >> 16) & 255;
    if (outputIndex < output.length) output[outputIndex++] = (block >> 8) & 255;
    if (outputIndex < output.length) output[outputIndex++] = block & 255;
  }

  return output;
}

function validatePassword(password: string): Uint8Array {
  if (typeof password !== "string" || password.length < MIN_PASSWORD_LENGTH) {
    throw new BackupCryptoError(
      "INVALID_PASSWORD",
      `Backup password must contain at least ${MIN_PASSWORD_LENGTH} characters.`
    );
  }

  const bytes = new TextEncoder().encode(password.normalize("NFC"));

  if (bytes.length > MAX_PASSWORD_BYTES) {
    throw new BackupCryptoError(
      "INVALID_PASSWORD",
      "Backup password is too long."
    );
  }

  return bytes;
}

function createAuthenticatedHeader(
  encryption: BackupEncryptionMetadata
): Uint8Array {
  const header = {
    magic: BACKUP_MAGIC,
    backupFormatVersion: BACKUP_FORMAT_VERSION,
    encryption
  };

  return new TextEncoder().encode(JSON.stringify(header));
}

async function deriveEncryptionKey(
  passwordBytes: Uint8Array,
  salt: Uint8Array,
  iterations: number
): Promise<AESEncryptionKey> {
  const derivedBytes = await pbkdf2Async(
    sha256,
    passwordBytes,
    salt,
    {
      c: iterations,
      dkLen: KEY_LENGTH,
      asyncTick: 100
    }
  );

  try {
    return await AESEncryptionKey.import(derivedBytes);
  } finally {
    derivedBytes.fill(0);
  }
}

function parseEnvelope(value: string): EncryptedBackupEnvelope {
  let parsed: unknown;

  try {
    parsed = JSON.parse(value);
  } catch {
    throw new BackupCryptoError("INVALID_BACKUP", "Backup file is not valid JSON.");
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new BackupCryptoError("INVALID_BACKUP", "Backup file is invalid.");
  }

  const envelope = parsed as Record<string, unknown>;

  if (envelope.magic !== BACKUP_MAGIC) {
    throw new BackupCryptoError("INVALID_BACKUP", "This is not a PaisaKeeper backup.");
  }

  if (envelope.backupFormatVersion !== BACKUP_FORMAT_VERSION) {
    throw new BackupCryptoError(
      "UNSUPPORTED_VERSION",
      "This backup format version is not supported by this app."
    );
  }

  const encryption = envelope.encryption;

  if (!encryption || typeof encryption !== "object" || Array.isArray(encryption)) {
    throw new BackupCryptoError("INVALID_BACKUP", "Backup encryption metadata is invalid.");
  }

  const metadata = encryption as Record<string, unknown>;

  if (
    metadata.algorithm !== "AES-256-GCM" ||
    metadata.kdf !== "PBKDF2-SHA256" ||
    typeof metadata.iterations !== "number" ||
    !Number.isSafeInteger(metadata.iterations) ||
    metadata.iterations < MIN_KDF_ITERATIONS ||
    metadata.iterations > MAX_KDF_ITERATIONS ||
    typeof metadata.salt !== "string" ||
    typeof envelope.payload !== "string"
  ) {
    throw new BackupCryptoError("INVALID_BACKUP", "Backup encryption settings are invalid.");
  }

  const salt = decodeBase64(metadata.salt);
  const payload = decodeBase64(envelope.payload);

  if (salt.length !== SALT_LENGTH || payload.length < 12 + TAG_LENGTH) {
    throw new BackupCryptoError("INVALID_BACKUP", "Backup data is incomplete.");
  }

  return {
    magic: BACKUP_MAGIC,
    backupFormatVersion: BACKUP_FORMAT_VERSION,
    encryption: {
      algorithm: "AES-256-GCM",
      kdf: "PBKDF2-SHA256",
      iterations: metadata.iterations,
      salt: metadata.salt
    },
    payload: envelope.payload
  };
}

export async function encryptBackupPayload(
  plaintext: string,
  password: string
): Promise<string> {
  if (typeof plaintext !== "string" || !plaintext.length) {
    throw new Error("Backup content cannot be empty.");
  }

  const passwordBytes = validatePassword(password);
  const salt = await getRandomBytesAsync(SALT_LENGTH);
  const saltBase64 = encodeBase64(salt);

  const encryption: BackupEncryptionMetadata = {
    algorithm: "AES-256-GCM",
    kdf: "PBKDF2-SHA256",
    iterations: KDF_ITERATIONS,
    salt: saltBase64
  };

  const additionalData = createAuthenticatedHeader(encryption);
  const plaintextBytes = new TextEncoder().encode(plaintext);

  try {
    const key = await deriveEncryptionKey(
      passwordBytes,
      salt,
      KDF_ITERATIONS
    );

    const sealedData = await aesEncryptAsync(plaintextBytes, key, {
      additionalData,
      tagLength: TAG_LENGTH
    });

    const payload = await sealedData.combined("base64");

    const envelope: EncryptedBackupEnvelope = {
      magic: BACKUP_MAGIC,
      backupFormatVersion: BACKUP_FORMAT_VERSION,
      encryption,
      payload: payload as string
    };

    return JSON.stringify(envelope);
  } finally {
    passwordBytes.fill(0);
    plaintextBytes.fill(0);
    salt.fill(0);
    additionalData.fill(0);
  }
}

export async function decryptBackupPayload(
  encryptedBackup: string,
  password: string
): Promise<string> {
  const envelope = parseEnvelope(encryptedBackup);
  const passwordBytes = validatePassword(password);
  const salt = decodeBase64(envelope.encryption.salt);
  const payload = decodeBase64(envelope.payload);
  const additionalData = createAuthenticatedHeader(envelope.encryption);

  let decryptedBytes: Uint8Array | null = null;

  try {
    const key = await deriveEncryptionKey(
      passwordBytes,
      salt,
      envelope.encryption.iterations
    );

    const sealedData = AESSealedData.fromCombined(payload, {
      ivLength: 12,
      tagLength: TAG_LENGTH
    });

    decryptedBytes = await aesDecryptAsync(sealedData, key, {
      additionalData,
      output: "bytes"
    }) as Uint8Array;

    return new TextDecoder("utf-8", { fatal: true }).decode(decryptedBytes);
  } catch (error) {
    if (error instanceof BackupCryptoError) throw error;

    throw new BackupCryptoError(
      "DECRYPT_FAILED",
      "Unable to decrypt backup. The password may be incorrect or the file may be corrupted."
    );
  } finally {
    passwordBytes.fill(0);
    salt.fill(0);
    payload.fill(0);
    additionalData.fill(0);
    decryptedBytes?.fill(0);
  }
}
const DRIVE_BACKUP_MAGIC = "PAISAKEEPER_DRIVE_BACKUP";
const DRIVE_KEY_LENGTH = 32;

type DriveBackupEnvelope = {
  magic: typeof DRIVE_BACKUP_MAGIC;
  backupFormatVersion: 1;
  encryption: {
    algorithm: "AES-256-GCM";
    keySource: "GOOGLE_DRIVE_APPDATA";
    keyVersion: 1;
  };
  payload: string;
};

function createDriveAuthenticatedHeader(): Uint8Array {
  return new TextEncoder().encode(JSON.stringify({
    magic: DRIVE_BACKUP_MAGIC,
    backupFormatVersion: 1,
    encryption: {
      algorithm: "AES-256-GCM",
      keySource: "GOOGLE_DRIVE_APPDATA",
      keyVersion: 1
    }
  }));
}

export function validateDriveKey(keyBase64: string): Uint8Array {
  const keyBytes = decodeBase64(keyBase64);

  if (keyBytes.length !== DRIVE_KEY_LENGTH) {
    keyBytes.fill(0);
    throw new BackupCryptoError(
      "INVALID_BACKUP",
      "Google Drive encryption key is invalid."
    );
  }

  return keyBytes;
}

export async function generateDriveEncryptionKey(): Promise<string> {
  const keyBytes = await getRandomBytesAsync(DRIVE_KEY_LENGTH);

  try {
    return encodeBase64(keyBytes);
  } finally {
    keyBytes.fill(0);
  }
}

export async function encryptDriveBackupPayload(
  plaintext: string,
  keyBase64: string
): Promise<string> {
  if (typeof plaintext !== "string" || !plaintext.length) {
    throw new Error("Backup content cannot be empty.");
  }

  const keyBytes = validateDriveKey(keyBase64);
  const plaintextBytes = new TextEncoder().encode(plaintext);
  const additionalData = createDriveAuthenticatedHeader();

  try {
    const key = await AESEncryptionKey.import(keyBytes);

    const sealedData = await aesEncryptAsync(plaintextBytes, key, {
      additionalData,
      tagLength: TAG_LENGTH
    });

    const envelope: DriveBackupEnvelope = {
      magic: DRIVE_BACKUP_MAGIC,
      backupFormatVersion: 1,
      encryption: {
        algorithm: "AES-256-GCM",
        keySource: "GOOGLE_DRIVE_APPDATA",
        keyVersion: 1
      },
      payload: await sealedData.combined("base64") as string
    };

    return JSON.stringify(envelope);
  } finally {
    keyBytes.fill(0);
    plaintextBytes.fill(0);
    additionalData.fill(0);
  }
}

export async function decryptDriveBackupPayload(
  encryptedBackup: string,
  keyBase64: string
): Promise<string> {
  let parsed: unknown;

  try {
    parsed = JSON.parse(encryptedBackup);
  } catch {
    throw new BackupCryptoError("INVALID_BACKUP", "Backup file is not valid JSON.");
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new BackupCryptoError("INVALID_BACKUP", "Backup file is invalid.");
  }

  const envelope = parsed as Record<string, unknown>;
  const encryption = envelope.encryption;

  if (
    envelope.magic !== DRIVE_BACKUP_MAGIC ||
    envelope.backupFormatVersion !== 1 ||
    !encryption ||
    typeof encryption !== "object" ||
    Array.isArray(encryption) ||
    (encryption as Record<string, unknown>).algorithm !== "AES-256-GCM" ||
    (encryption as Record<string, unknown>).keySource !== "GOOGLE_DRIVE_APPDATA" ||
    (encryption as Record<string, unknown>).keyVersion !== 1 ||
    typeof envelope.payload !== "string"
  ) {
    throw new BackupCryptoError(
      "INVALID_BACKUP",
      "Google Drive backup format is invalid or unsupported."
    );
  }

  const keyBytes = validateDriveKey(keyBase64);
  const payload = decodeBase64(envelope.payload);
  const additionalData = createDriveAuthenticatedHeader();

  let decryptedBytes: Uint8Array | null = null;

  try {
    if (payload.length < 12 + TAG_LENGTH) {
      throw new BackupCryptoError("INVALID_BACKUP", "Backup data is incomplete.");
    }

    const key = await AESEncryptionKey.import(keyBytes);
    const sealedData = AESSealedData.fromCombined(payload, {
      ivLength: 12,
      tagLength: TAG_LENGTH
    });

    decryptedBytes = await aesDecryptAsync(sealedData, key, {
      additionalData,
      output: "bytes"
    }) as Uint8Array;

    return new TextDecoder("utf-8", { fatal: true }).decode(decryptedBytes);
  } catch (error) {
    if (error instanceof BackupCryptoError) throw error;

    throw new BackupCryptoError(
      "DECRYPT_FAILED",
      "Unable to decrypt Google Drive backup. The encryption key may be incorrect or the file may be corrupted."
    );
  } finally {
    keyBytes.fill(0);
    payload.fill(0);
    additionalData.fill(0);
    decryptedBytes?.fill(0);
  }
}
