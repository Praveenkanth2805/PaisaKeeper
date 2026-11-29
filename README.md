
# PaisaKeeper

**Your Money. Your Control.**

PaisaKeeper is an offline-first personal finance tracker built with React Native, Expo and TypeScript. It helps users manage income, expenses, accounts and personal finances through a clean, responsive mobile experience.

## Features

### Implemented
- Dashboard with financial summaries
- Income, expense and transfer transactions
- Transaction management
- Multiple account management
- Account balance calculations
- Budget management
- Savings goals management
- Financial reports and insights
- Light, dark and system theme modes
- Local SQLite database
- Offline data storage
- Safe area-aware mobile layouts

### Planned
- Bill reminders
- Budget limit notifications
- Savings goal reminders
- Recurring transaction reminders
- Local notification scheduling
- Notification preferences
- Data export (CSV, PDF and JSON)
- Cloud backup and synchronization
- Improved financial insights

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

## Requirements

- Node.js 22.13+
- npm
- Android Studio or Expo Go
- Android development environment for native builds

## Installation

Clone the repository:

```bash
git clone <your-repository-url>
cd PaisaKeeper
```

Install dependencies:

```bash
npm install
```

Verify the project:

```bash
npx expo-doctor
npx tsc --noEmit
```

## Development

Start the Expo development server:

```bash
npx expo start
```

Run on Android:

```bash
npx expo start --android
```

Run on iOS:

```bash
npx expo start --ios
```

Run on web:

```bash
npx expo start --web
```

## Database

PaisaKeeper uses Expo SQLite for local data persistence.

- Database name: `paisakeeper.db`
- Database version: `1`
- Migration-based schema management
- Foreign key constraints enabled
- WAL journal mode enabled

### Current Tables

- `accounts` – Stores financial accounts and balances.
- `transactions` – Stores income, expenses and transfers.

All financial amounts are stored as integer paise to avoid floating-point precision errors.

### Data Storage

- Financial data is stored locally on the device.
- Cloud synchronization is not implemented.
- Clearing app data or uninstalling the app may result in local data loss.

## Notifications

`expo-notifications` is installed and configured as an Expo plugin.

Notification functionality is not implemented yet.

Planned notification features:

- Budget alerts
- Savings reminders
- Recurring transaction reminders
- Bill payment reminders

The initial notification implementation is planned to use local notifications without requiring a backend service.

## Project Configuration

| Setting | Value |
|---|---|
| App name | PaisaKeeper |
| Slug | paisakeeper |
| Scheme | paisakeeper |
| Android package | `com.paisakeeper.finance` |
| iOS Bundle ID | `com.paisakeeper.finance` |
| Version | 1.0.0 |

## Development Scripts

| Command | Description |
|---|---|
| `npm start` | Start Expo |
| `npm run android` | Start Android |
| `npm run ios` | Start iOS |
| `npm run web` | Start web |
| `npm run typecheck` | Run TypeScript checks |
| `npm run doctor` | Run Expo Doctor |

## Current Limitations

- Cloud sync is not available.
- Notification scheduling is not implemented.
- Automatic cloud backup is not available.
- Data is currently stored on the local device.

## Roadmap

- [x] Core SQLite database
- [x] Account management
- [x] Transaction management
- [x] Dashboard and financial summaries
- [x] Budget management
- [x] Savings goals
- [x] Reports and insights
- [x] Theme support
- [ ] Notification service
- [ ] Bill reminder management
- [ ] Budget and savings alerts
- [ ] Recurring transaction reminders
- [ ] Data export
- [ ] Cloud synchronization

## License

No license has been specified yet.
