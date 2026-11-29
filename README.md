# PaisaKeeper

**Your Money. Your Control.**

PaisaKeeper is an offline-first personal finance tracker built with React Native, Expo and TypeScript. It helps users manage income, expenses, accounts, budgets and savings goals through a simple mobile experience.

**Copyright © 2026 Praveenkanth G. All rights reserved.**

## Features

### Dashboard
- Financial overview
- Income and expense summaries
- Account balance overview

### Transactions
- Add income transactions
- Add expense transactions
- Transfer money between accounts
- View and manage transactions
- Input validation

### Account Management
- Multiple financial accounts
- Account balance tracking
- Transaction-based balance updates

### Budgets
- Create and manage budgets
- Track spending against budget limits

### Savings Goals
- Create savings goals
- Track target amounts and contributions
- Monitor savings progress

### Reports & Insights
- Financial reports
- Income and expense analysis
- Spending insights

### Reminders & Notifications
- Bill reminder management
- Notification Centre
- Local notification functionality

### Personalization
- Light theme
- Dark theme
- System theme

### Local Data Storage
- SQLite database
- Offline-first architecture
- No account registration required for local usage
- Financial data stored on the device

## Tech Stack

| Technology | Purpose |
|---|---|
| React Native | Mobile application |
| Expo SDK 58 | Development platform |
| TypeScript | Type safety |
| Expo Router | File-based navigation |
| Expo SQLite | Local database |
| Zustand | State management |
| React Native Reanimated | Animations |
| Lucide React Native | Icons |
| Zod | Data validation |
| date-fns | Date utilities |
| Expo Notifications | Notifications |

## Requirements

- Node.js 22.13+
- npm
- Git
- Android device or Android Studio emulator

For cloud-based Android builds, an Expo account and EAS CLI are also required.

## Installation

Clone the repository:

```bash
git clone <your-repository-url>
cd PaisaKeeper
npm install
```

## Development

Start the development server:

```bash
npx expo start
```

Run on Android:

```bash
npx expo start --android
```

Clear Metro cache:

```bash
npx expo start --clear
```

## Validation

Run TypeScript checks:

```bash
npx tsc --noEmit
```

Run Expo Doctor:

```bash
npx expo-doctor
```

## Android Builds

PaisaKeeper supports Android APK and AAB builds through Expo Application Services (EAS).

### APK

APK is used for direct installation and testing on Android devices.

```bash
npx eas-cli build --platform android --profile preview
```

### AAB

AAB is used for Google Play Store distribution.

```bash
npx eas-cli build --platform android --profile production
```

Refer to [SETUP.md](SETUP.md) for complete development, testing and build instructions.

## Database

PaisaKeeper uses Expo SQLite for local data persistence.

| Setting | Value |
|---|---|
| Database name | `paisakeeper.db` |
| Storage | Local device |
| Architecture | Offline-first |
| Cloud synchronization | Not implemented |

Financial amounts are stored as integer paise to avoid floating-point precision errors.

### Data Privacy

- Financial data is stored locally on the device.
- Cloud synchronization is not available.
- Automatic cloud backup is not available.
- Clearing app data or uninstalling the application may result in permanent local data loss.

Users should maintain their own backups of important financial information.

## App Configuration

| Setting | Value |
|---|---|
| App name | PaisaKeeper |
| Slug | `paisakeeper` |
| Version | 1.0.0 |
| Android package | `com.paisakeeper.finance` |
| iOS Bundle ID | `com.paisakeeper.finance` |
| Currency | INR |
| Timezone | Asia/Kolkata |

## Project Documentation

- [Development & Build Setup](SETUP.md)

## Current Limitations

- Cloud synchronization is not available.
- Automatic cloud backup is not available.
- CSV, PDF and JSON data export is not available.
- Data is stored locally and may be lost if application data is cleared or the app is uninstalled.

## Roadmap

- [x] Core SQLite database
- [x] Account management
- [x] Income, expense and transfer transactions
- [x] Dashboard and financial summaries
- [x] Budget management
- [x] Savings goals
- [x] Reports and insights
- [x] Theme support
- [x] Bill reminder management
- [x] Notification Centre
- [ ] Data export
- [ ] Optional cloud backup
- [ ] Cloud synchronization

## License & Copyright

Copyright © 2026 Praveenkanth G. All rights reserved.

PaisaKeeper is proprietary software. All rights are reserved by the copyright owner.

No permission is granted to copy, modify, distribute, sublicense or commercially use this software without prior written permission from the copyright owner.