import { exportBackupJson } from "./backup.repository";
import { encryptBackupPayload } from "./backup-crypto.service";
import { saveEncryptedBackup } from "./backup-storage.service";

export async function createEncryptedBackup(
  password: string,
  prefix?: string
): Promise<{ uri: string; createdAt: string }> {
  const json = await exportBackupJson();
  const encrypted = await encryptBackupPayload(json, password);
  const uri = await saveEncryptedBackup(encrypted, prefix);

  return {
    uri,
    createdAt: new Date().toISOString()
  };
}