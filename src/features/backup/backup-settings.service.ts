
import * as SecureStore from "expo-secure-store";

const SETTINGS_KEY = "paisakeeper_backup_settings";
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export type BackupSettings = {
  backupEnabled: boolean;
  googleAccountEmail: string | null;
  lastBackupAt: string | null;
  lastWeeklyReminderAt: string | null;
  driveRestoreSafetyBackupUri: string | null;
};

const DEFAULT_SETTINGS: BackupSettings = {
  backupEnabled: true,
  googleAccountEmail: null,
  lastBackupAt: null,
  lastWeeklyReminderAt: null,
  driveRestoreSafetyBackupUri: null
};

async function readSettings(): Promise<BackupSettings> {
  const stored = await SecureStore.getItemAsync(SETTINGS_KEY);

  if (!stored) {
    return { ...DEFAULT_SETTINGS };
  }

  try {
    const parsed = JSON.parse(stored) as Partial<BackupSettings>;

    return {
      backupEnabled: typeof parsed.backupEnabled === "boolean"
        ? parsed.backupEnabled
        : true,
      googleAccountEmail: typeof parsed.googleAccountEmail === "string"
        ? parsed.googleAccountEmail
        : null,
      lastBackupAt: typeof parsed.lastBackupAt === "string"
        ? parsed.lastBackupAt
        : null,
      lastWeeklyReminderAt: typeof parsed.lastWeeklyReminderAt === "string"
        ? parsed.lastWeeklyReminderAt
        : null,
      driveRestoreSafetyBackupUri:
        typeof parsed.driveRestoreSafetyBackupUri === "string"
          ? parsed.driveRestoreSafetyBackupUri
          : null
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

async function writeSettings(settings: BackupSettings): Promise<void> {
  await SecureStore.setItemAsync(SETTINGS_KEY, JSON.stringify(settings));
}

export const backupSettingsService = {
  get: readSettings,

  async setBackupEnabled(enabled: boolean): Promise<BackupSettings> {
    const settings = await readSettings();
    const updated = { ...settings, backupEnabled: enabled };
    await writeSettings(updated);
    return updated;
  },

  async setGoogleAccountEmail(email: string | null): Promise<BackupSettings> {
    const settings = await readSettings();
    const updated = { ...settings, googleAccountEmail: email };
    await writeSettings(updated);
    return updated;
  },

  async setLastBackupAt(date: string): Promise<BackupSettings> {
    const settings = await readSettings();
    const updated = { ...settings, lastBackupAt: date };
    await writeSettings(updated);
    return updated;
  },

  async setDriveRestoreSafetyBackupUri(uri: string): Promise<BackupSettings> {
    const settings = await readSettings();
    const updated = {
      ...settings,
      driveRestoreSafetyBackupUri: uri
    };
    await writeSettings(updated);
    return updated;
  },

  async clearDriveRestoreSafetyBackup(): Promise<BackupSettings> {
    const settings = await readSettings();
    const updated = {
      ...settings,
      driveRestoreSafetyBackupUri: null
    };
    await writeSettings(updated);
    return updated;
  },

  async shouldShowWeeklyReminder(now = Date.now()): Promise<boolean> {
    const settings = await readSettings();

    if (settings.backupEnabled) {
      return false;
    }

    if (!settings.lastWeeklyReminderAt) {
      return true;
    }

    const lastReminder = Date.parse(settings.lastWeeklyReminderAt);

    if (!Number.isFinite(lastReminder)) {
      return true;
    }

    return now - lastReminder >= WEEK_MS;
  },

  async recordWeeklyReminderShown(
    date = new Date().toISOString()
  ): Promise<void> {
    const settings = await readSettings();
    await writeSettings({
      ...settings,
      lastWeeklyReminderAt: date
    });
  }
};
