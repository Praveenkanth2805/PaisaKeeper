import { exportBackupJson } from "./backup.repository";
import {
  encryptDriveBackupPayload,
  generateDriveEncryptionKey
} from "./backup-crypto.service";
import { googleDriveService, type DriveAppDataFile } from "./google-drive.service";
import { backupSettingsService } from "./backup-settings.service";

export async function createGoogleDriveBackup(
  accessToken: string
): Promise<{ file: DriveAppDataFile; createdAt: string }> {
  if (!accessToken.trim()) {
    throw new Error("Google Drive access token is missing.");
  }

  let encryptionKey = await googleDriveService.getEncryptionKey(accessToken);

  if (!encryptionKey) {
    encryptionKey = await generateDriveEncryptionKey();
    await googleDriveService.saveEncryptionKey(accessToken, encryptionKey);
  }

  const backupJson = await exportBackupJson();
  const encryptedBackup = await encryptDriveBackupPayload(
    backupJson,
    encryptionKey
  );

  const file = await googleDriveService.uploadBackup(
    accessToken,
    encryptedBackup
  );

  const createdAt = new Date().toISOString();
  await backupSettingsService.setLastBackupAt(createdAt);

  return { file, createdAt };
}
