
import { NativeModule, requireNativeModule } from "expo";

export type GoogleDriveConnection = {
  email: string;
  grantedScopes: string[];
};

declare class PaisaGoogleDriveModule extends NativeModule {
  connect(webClientId: string): Promise<GoogleDriveConnection>;
  getAccessToken(): Promise<string>;
  getAccessTokenSilently(): Promise<string>;
  disconnect(email: string): Promise<boolean>;
}

export default requireNativeModule<PaisaGoogleDriveModule>("PaisaGoogleDrive");
