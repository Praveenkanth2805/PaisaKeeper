
import Constants from "expo-constants";
import PaisaGoogleDrive from "../../../modules/paisa-google-drive/src/PaisaGoogleDrive";
import { backupSettingsService } from "./backup-settings.service";

const DRIVE_APP_DATA_SCOPE =
  "https://www.googleapis.com/auth/drive.appdata";

function getWebClientId(): string {
  const clientId = Constants.expoConfig?.extra?.googleWebClientId;

  if (typeof clientId !== "string" || !clientId.trim()) {
    throw new Error("Google Web Client ID is not configured.");
  }

  return clientId;
}

async function ensureConnectedAccount(): Promise<void> {
  const settings = await backupSettingsService.get();

  if (!settings.googleAccountEmail) {
    throw new Error("Connect a Google account first.");
  }
}

export const googleAuthService = {
  async connect(): Promise<{ email: string; grantedScopes: string[] }> {
    const connection = await PaisaGoogleDrive.connect(getWebClientId());

    if (!connection.email || !connection.email.includes("@")) {
      throw new Error("Google account email is invalid.");
    }

    if (!connection.grantedScopes.includes(DRIVE_APP_DATA_SCOPE)) {
      throw new Error("Google Drive app data permission was not granted.");
    }

    await backupSettingsService.setGoogleAccountEmail(connection.email);

    return connection;
  },

  async getAccessToken(): Promise<string> {
    await ensureConnectedAccount();

    const accessToken = await PaisaGoogleDrive.getAccessToken();

    if (!accessToken.trim()) {
      throw new Error("Unable to obtain Google Drive access token.");
    }

    return accessToken;
  },

  async getAccessTokenSilently(): Promise<string> {
    await ensureConnectedAccount();

    const accessToken = await PaisaGoogleDrive.getAccessTokenSilently();

    if (!accessToken.trim()) {
      throw new Error("Unable to obtain Google Drive access token silently.");
    }

    return accessToken;
  },

  async disconnect(): Promise<void> {
    const settings = await backupSettingsService.get();

    if (!settings.googleAccountEmail) {
      return;
    }

    const revoked = await PaisaGoogleDrive.disconnect(
      settings.googleAccountEmail
    );

    if (!revoked) {
      throw new Error("Google account access could not be revoked.");
    }

    await backupSettingsService.setGoogleAccountEmail(null);
  },

  async getConnectedEmail(): Promise<string | null> {
    const settings = await backupSettingsService.get();
    return settings.googleAccountEmail;
  }
};
