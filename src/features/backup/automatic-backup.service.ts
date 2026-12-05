
import { backupSettingsService } from "./backup-settings.service";
import { googleAuthService } from "./google-auth.service";
import { createGoogleDriveBackup } from "./google-drive-backup.service";

const AUTO_BACKUP_INTERVAL = 24 * 60 * 60 * 1000;

export type AutomaticBackupResult =
  | { status: "completed"; createdAt: string }
  | { status: "skipped"; reason: "disabled" | "not_connected" | "not_due" | "already_running" }
  | { status: "failed"; error: string };

let automaticBackupPromise: Promise<AutomaticBackupResult> | null = null;

async function performAutomaticBackup(): Promise<AutomaticBackupResult> {
  const settings = await backupSettingsService.get();

  if (!settings.backupEnabled) {
    return { status: "skipped", reason: "disabled" };
  }

  if (!settings.googleAccountEmail) {
    return { status: "skipped", reason: "not_connected" };
  }

  if (settings.lastBackupAt) {
    const lastBackupTime = Date.parse(settings.lastBackupAt);

    if (
      Number.isFinite(lastBackupTime) &&
      Date.now() - lastBackupTime < AUTO_BACKUP_INTERVAL
    ) {
      return { status: "skipped", reason: "not_due" };
    }
  }

  try {
    const accessToken = await googleAuthService.getAccessTokenSilently();
    const result = await createGoogleDriveBackup(accessToken);

    return {
      status: "completed",
      createdAt: result.createdAt
    };
  } catch (error) {
    return {
      status: "failed",
      error: error instanceof Error
        ? error.message
        : "Automatic backup failed."
    };
  }
}

export const automaticBackupService = {
  async run(): Promise<AutomaticBackupResult> {
    if (automaticBackupPromise) {
      return { status: "skipped", reason: "already_running" };
    }

    automaticBackupPromise = performAutomaticBackup();

    try {
      return await automaticBackupPromise;
    } finally {
      automaticBackupPromise = null;
    }
  }
};
