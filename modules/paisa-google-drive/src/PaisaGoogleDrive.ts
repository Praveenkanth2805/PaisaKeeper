import { NativeModule, requireNativeModule } from 'expo'

declare class PaisaGoogleDriveModule extends NativeModule {}

export default requireNativeModule<PaisaGoogleDriveModule>('PaisaGoogleDrive')
