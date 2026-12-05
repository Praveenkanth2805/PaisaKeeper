import * as FileSystem from "expo-file-system/legacy";

const BACKUP_DIRECTORY = "PaisaKeeper";
const BACKUP_FILE_PREFIX = "PaisaKeeper-Backup";
const BACKUP_EXTENSION = ".json.enc";

async function getBackupDirectory(): Promise<string> {
  const root = FileSystem.documentDirectory;

  if (!root) {
    throw new Error("App document storage is unavailable.");
  }

  const directory = `${root}${BACKUP_DIRECTORY}/`;
  const info = await FileSystem.getInfoAsync(directory);

  if (!info.exists) {
    await FileSystem.makeDirectoryAsync(directory, { intermediates: true });
  }

  return directory;
}

function createBackupFilename(prefix = BACKUP_FILE_PREFIX): string {
  const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
  return `${prefix}-${timestamp}${BACKUP_EXTENSION}`;
}

export async function saveEncryptedBackup(
  encryptedContent: string,
  prefix?: string
): Promise<string> {
  const directory = await getBackupDirectory();
  const uri = `${directory}${createBackupFilename(prefix)}`;

  await FileSystem.writeAsStringAsync(uri, encryptedContent, {
    encoding: FileSystem.EncodingType.UTF8
  });

  return uri;
}

export async function readEncryptedBackup(uri: string): Promise<string> {
  if (!uri.startsWith("file://")) {
    throw new Error("Invalid local backup file location.");
  }

  const info = await FileSystem.getInfoAsync(uri);

  if (!info.exists || info.isDirectory) {
    throw new Error("Backup file could not be found.");
  }

  if (info.size > 100 * 1024 * 1024) {
    throw new Error("Backup file exceeds the 100 MB safety limit.");
  }

  return FileSystem.readAsStringAsync(uri, {
    encoding: FileSystem.EncodingType.UTF8
  });
}