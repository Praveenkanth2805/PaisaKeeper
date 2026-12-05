
import { validateDriveKey } from "./backup-crypto.service";

const DRIVE_API = "https://www.googleapis.com/drive/v3/files";
const DRIVE_UPLOAD_API = "https://www.googleapis.com/upload/drive/v3/files";
const BACKUP_FILE_NAME = "paisakeeper-backup-v1.enc";
const KEY_FILE_NAME = "paisakeeper-encryption-key-v1.json";

export type DriveAppDataFile = {
  id: string;
  name: string;
  mimeType: string;
  modifiedTime?: string;
  size?: string;
};

type DriveFileList = {
  files?: DriveAppDataFile[];
};

type DriveEncryptionKeyFile = {
  formatVersion: 1;
  algorithm: "AES-256-GCM";
  key: string;
};

async function driveRequest(
  url: string,
  accessToken: string,
  options: RequestInit = {}
): Promise<Response> {
  if (!accessToken.trim()) {
    throw new Error("Google Drive access token is missing.");
  }

  const response = await fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      ...options.headers
    }
  });

  if (!response.ok) {
    let message = `Google Drive request failed (${response.status}).`;

    try {
      const body = await response.json();
      if (typeof body?.error?.message === "string") {
        message = body.error.message;
      }
    } catch {
      // Keep the HTTP status message.
    }

    throw new Error(message);
  }

  return response;
}

async function listFiles(
  accessToken: string,
  name: string
): Promise<DriveAppDataFile[]> {
  const params = new URLSearchParams({
    spaces: "appDataFolder",
    q: `name = '${name}' and trashed = false`,
    pageSize: "100",
    orderBy: "modifiedTime desc",
    fields: "files(id,name,mimeType,modifiedTime,size)"
  });

  const response = await driveRequest(
    `${DRIVE_API}?${params.toString()}`,
    accessToken
  );

  const result = await response.json() as DriveFileList;
  return Array.isArray(result.files) ? result.files : [];
}

async function downloadFile(
  accessToken: string,
  fileId: string
): Promise<string> {
  const response = await driveRequest(
    `${DRIVE_API}/${encodeURIComponent(fileId)}?alt=media`,
    accessToken
  );

  return response.text();
}

async function uploadFile(
  accessToken: string,
  name: string,
  content: string,
  existingFileId?: string
): Promise<DriveAppDataFile> {
  let response: Response;

  if (existingFileId) {
    response = await driveRequest(
      `${DRIVE_UPLOAD_API}/${encodeURIComponent(existingFileId)}?uploadType=media&fields=id,name,mimeType,modifiedTime,size`,
      accessToken,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json"
        },
        body: content
      }
    );
  } else {
    const boundary = `paisakeeper_${Date.now()}_${Math.random().toString(36).slice(2)}`;
    const metadata = {
      name,
      parents: ["appDataFolder"],
      mimeType: "application/json"
    };

    const body = [
      `--${boundary}`,
      "Content-Type: application/json; charset=UTF-8",
      "",
      JSON.stringify(metadata),
      `--${boundary}`,
      "Content-Type: application/json; charset=UTF-8",
      "",
      content,
      `--${boundary}--`
    ].join("\r\n");

    response = await driveRequest(
      `${DRIVE_UPLOAD_API}?uploadType=multipart&fields=id,name,mimeType,modifiedTime,size`,
      accessToken,
      {
        method: "POST",
        headers: {
          "Content-Type": `multipart/related; boundary=${boundary}`
        },
        body
      }
    );
  }

  return await response.json() as DriveAppDataFile;
}

async function upsertFile(
  accessToken: string,
  name: string,
  content: string
): Promise<DriveAppDataFile> {
  const files = await listFiles(accessToken, name);
  const existing = files[0];

  return uploadFile(accessToken, name, content, existing?.id);
}

function parseEncryptionKeyFile(content: string): DriveEncryptionKeyFile {
  let parsed: unknown;

  try {
    parsed = JSON.parse(content);
  } catch {
    throw new Error("Google Drive encryption key file is invalid.");
  }

  if (!parsed || typeof parsed !== "object") {
    throw new Error("Google Drive encryption key file is invalid.");
  }

  const value = parsed as Record<string, unknown>;

  if (
    value.formatVersion !== 1 ||
    value.algorithm !== "AES-256-GCM" ||
    typeof value.key !== "string"
  ) {
    throw new Error("Google Drive encryption key file has an unsupported format.");
  }

  try {
    validateDriveKey(value.key);
  } catch {
    throw new Error("Google Drive encryption key is invalid.");
  }

  return {
    formatVersion: 1,
    algorithm: "AES-256-GCM",
    key: value.key
  };
}

export const googleDriveService = {
  async listBackupFiles(accessToken: string): Promise<DriveAppDataFile[]> {
    return listFiles(accessToken, BACKUP_FILE_NAME);
  },

  async downloadBackup(accessToken: string, fileId: string): Promise<string> {
    return downloadFile(accessToken, fileId);
  },

  async uploadBackup(
    accessToken: string,
    encryptedContent: string
  ): Promise<DriveAppDataFile> {
    return upsertFile(accessToken, BACKUP_FILE_NAME, encryptedContent);
  },

  async getEncryptionKey(accessToken: string): Promise<string | null> {
    const files = await listFiles(accessToken, KEY_FILE_NAME);
    if (!files.length) return null;

    const content = await downloadFile(accessToken, files[0].id);
    const keyFile = parseEncryptionKeyFile(content);

    return keyFile.key;
  },

  async saveEncryptionKey(
    accessToken: string,
    key: string
  ): Promise<void> {
    try {
      validateDriveKey(key);
    } catch {
      throw new Error("Cannot save an invalid Google Drive encryption key.");
    }

    await upsertFile(
      accessToken,
      KEY_FILE_NAME,
      JSON.stringify({
        formatVersion: 1,
        algorithm: "AES-256-GCM",
        key
      })
    );
  }
};
