# PaisaKeeper – Development & Build Setup

**Your Money. Your Control.**

Copyright © 2026 Praveenkanth G. All rights reserved.

This guide explains how to install, develop, test and build PaisaKeeper for Android.

## 1. Requirements

Install the following:

- Node.js 22.13 or later
- npm
- Git
- Android phone or Android Studio emulator
- Expo account for EAS cloud builds

Check installed versions:

```bash
node -v
npm -v
git --version
```

## 2. Project Installation

Clone the repository:

```bash
git clone <your-repository-url>
cd PaisaKeeper
npm install
```

## 3. Run in Development Mode

Start the Expo development server:

```bash
npx expo start
```

Scan the QR code using Expo Go if the installed Expo Go version supports the project's SDK and required native modules.

Clear Metro cache when necessary:

```bash
npx expo start --clear
```

## 4. Android Emulator Testing

Install Android Studio and configure an Android Virtual Device (AVD).

Start the emulator, then run:

```bash
npx expo start --android
```

For a locally compiled native Android build:

```bash
npx expo run:android
```

The second command requires Android Studio, Android SDK and a configured Android development environment.

## 5. Physical Android Device Testing

1. Connect your Android phone to the development environment.
2. Enable USB debugging if using a USB connection.
3. Start the development server:

```bash
npx expo start
```

4. Open the app using a compatible Expo Go installation or development build.
5. Test navigation, transactions, SQLite persistence, reminders and notifications.

For notification testing, use a physical Android device where possible.

## 6. Code Validation

Run TypeScript validation:

```bash
npx tsc --noEmit
```

Run Expo compatibility checks:

```bash
npx expo-doctor
```

Both checks should pass before creating a release build.

## 7. EAS Build Setup

EAS CLI can be used through npx without a global installation.

Log in to your Expo account:

```bash
npx eas-cli login
```

Configure EAS for the project:

```bash
npx eas-cli build:configure
```

For development builds, install the development client:

```bash
npx expo install expo-dev-client
```

The `eas.json` file defines development, preview and production build profiles.

## 8. Android APK Build

APK files can be installed directly on Android devices.

Build a preview APK:

```bash
npx eas-cli build --platform android --profile preview
```

After the build completes:

1. Open the build URL provided by EAS.
2. Download the APK.
3. Transfer it to your Android phone if necessary.
4. Install the APK.
5. Allow installation from the relevant source if Android asks.

For development-client APK builds:

```bash
npx eas-cli build --platform android --profile development
```

## 9. Android AAB Build

AAB is the Android App Bundle format used for Google Play Store distribution.

Build the production bundle:

```bash
npx eas-cli build --platform android --profile production
```

After completion:

1. Open the EAS build page.
2. Download the generated AAB.
3. Create or open your Google Play Console application.
4. Upload the AAB to an appropriate testing or production track.
5. Complete the required Play Console declarations and review.

An AAB is not intended for direct installation like a normal APK.

## 10. Database & Data Safety Testing

PaisaKeeper uses local SQLite storage.

Database name:

`paisakeeper.db`

Test the following before release:

- Create an income transaction.
- Create an expense transaction.
- Create a transfer between accounts.
- Verify account balances.
- Edit and delete transactions.
- Create and update budgets.
- Create savings goals and contributions.
- Check reports and insights.
- Restart the app and verify saved data.
- Test reminders and notification delivery.
- Switch between Light, Dark and System themes.

Important: Clearing application data or uninstalling the application may delete locally stored financial information.

Do not use real financial records for development testing.

## 11. Release Checklist

Before publishing:

- [ ] TypeScript check passes.
- [ ] Expo Doctor passes.
- [ ] Test on a physical Android device.
- [ ] Verify SQLite persistence.
- [ ] Verify income, expense and transfer calculations.
- [ ] Verify budget and savings calculations.
- [ ] Test notification permissions and reminders.
- [ ] Verify light and dark themes.
- [ ] Check app icon and splash screen.
- [ ] Verify application version.
- [ ] Test the production build.
- [ ] Prepare privacy policy and Play Store listing.
- [ ] Keep signing credentials and Expo account secure.

## 12. Common Commands

| Command | Purpose |
|---|---|
| `npm install` | Install dependencies |
| `npx expo start` | Start development server |
| `npx expo start --clear` | Clear Metro cache and start |
| `npx expo start --android` | Run on Android |
| `npx expo run:android` | Build and run native Android project |
| `npx tsc --noEmit` | TypeScript validation |
| `npx expo-doctor` | Expo compatibility checks |
| `npx eas-cli login` | Sign in to Expo |
| `npx eas-cli build --platform android --profile preview` | Build APK |
| `npx eas-cli build --platform android --profile production` | Build AAB |

## Copyright

Copyright © 2026 Praveenkanth G. All rights reserved.

PaisaKeeper is a proprietary project. No permission is granted to redistribute, modify or commercially use this software without the copyright owner's permission.