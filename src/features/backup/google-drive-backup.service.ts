
import { exportBackupJson } from "./backup.repository";
import {
  encryptDriveBackupPayload,
  generateDriveEncryptionKey
} from "./backup-crypto.service";
import { googleDriveService, type DriveAppDataFile, type DriveTransferProgress } from "./google-drive.service";
import { backupSettingsService } from "./backup-settings.service";

let backupInProgress = false;

export async function createGoogleDriveBackup(
  accessToken: string,
  onProgress?: DriveTransferProgress
): Promise<{ file: DriveAppDataFile; createdAt: string }> {
  if (backupInProgress) {
    throw new Error("A Google Drive backup is already in progress.");
  }

  if (!accessToken.trim()) {
    throw new Error("Google Drive access token is missing.");
  }

  backupInProgress = true;

  try {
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
      encryptedBackup,
      onProgress
    );

    const createdAt = new Date().toISOString();
    await backupSettingsService.setLastBackupAt(createdAt);

    return { file, createdAt };
  } finally {
    backupInProgress = false;
  }
}
