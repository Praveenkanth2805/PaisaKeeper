import { Platform } from "react-native";
import * as FileSystem from "expo-file-system/legacy";
import * as IntentLauncher from "expo-intent-launcher";

const RELEASE_API =
  "https://api.github.com/repos/Praveenkanth2805/PaisaKeeper/releases/latest";

const APK_MIME_TYPE = "application/vnd.android.package-archive";

export type ApkRelease = {
  tagName: string;
  version: string;
  downloadUrl: string;
  fileName: string;
  isUpdateAvailable: boolean;
};

type GitHubRelease = {
  tag_name: string;
  assets: {
    name: string;
    browser_download_url: string;
  }[];
};

function compareVersions(first: string, second: string): number {
  const a = first.replace(/^[vV]/, "").split(/[.-]/).map(Number);
  const b = second.replace(/^[vV]/, "").split(/[.-]/).map(Number);
  const length = Math.max(a.length, b.length);

  for (let i = 0; i < length; i++) {
    const difference = (a[i] || 0) - (b[i] || 0);
    if (difference !== 0) return difference > 0 ? 1 : -1;
  }

  return 0;
}

export async function checkLatestApkRelease(
  installedVersion: string
): Promise<ApkRelease> {
  const response = await fetch(RELEASE_API, {
    headers: { Accept: "application/vnd.github+json" }
  });

  if (!response.ok) {
    throw new Error(
      response.status === 404
        ? "No GitHub release is available yet."
        : `Could not check GitHub release (${response.status}).`
    );
  }

  const release = (await response.json()) as GitHubRelease;
  const apk = release.assets?.find((asset) =>
    asset.name.toLowerCase().endsWith(".apk")
  );

  if (!apk) {
    throw new Error("The latest GitHub release does not contain an APK.");
  }

  const version = release.tag_name.replace(/^[vV]/, "");

  return {
    tagName: release.tag_name,
    version,
    downloadUrl: apk.browser_download_url,
    fileName: apk.name,
    isUpdateAvailable: compareVersions(version, installedVersion) > 0
  };
}

export async function downloadApk(
  release: ApkRelease,
  onProgress: (progress: number | null) => void
): Promise<string> {
  if (Platform.OS !== "android") {
    throw new Error("APK installation is supported only on Android.");
  }

  if (!FileSystem.documentDirectory) {
    throw new Error("App storage is unavailable.");
  }

  const directory = `${FileSystem.documentDirectory}updates/`;
  await FileSystem.makeDirectoryAsync(directory, { intermediates: true });

  const safeVersion = release.version.replace(/[^a-zA-Z0-9.-]/g, "_");
  const fileUri = `${directory}PaisaKeeper-${safeVersion}.apk`;

  const existingFile = await FileSystem.getInfoAsync(fileUri);
  if (existingFile.exists) {
    await FileSystem.deleteAsync(fileUri, { idempotent: true });
  }

  const task = FileSystem.createDownloadResumable(
    release.downloadUrl,
    fileUri,
    {},
    ({ totalBytesWritten, totalBytesExpectedToWrite }) => {
      if (totalBytesExpectedToWrite > 0) {
        onProgress(
          Math.min(
            100,
            Math.round((totalBytesWritten / totalBytesExpectedToWrite) * 100)
          )
        );
      } else {
        onProgress(null);
      }
    }
  );

  const result = await task.downloadAsync();

  if (!result || result.status !== 200) {
    throw new Error("APK download failed. Please try again.");
  }

  onProgress(100);
  return result.uri;
}

export async function installApk(fileUri: string): Promise<void> {
  if (Platform.OS !== "android") {
    throw new Error("APK installation is supported only on Android.");
  }

  const contentUri = await FileSystem.getContentUriAsync(fileUri);

  await IntentLauncher.startActivityAsync(
    "android.intent.action.VIEW",
    {
      data: contentUri,
      type: APK_MIME_TYPE,
      flags: 1
    }
  );
}
