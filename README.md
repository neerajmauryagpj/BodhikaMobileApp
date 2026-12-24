# BODHIKA Mobile

Expo + React Native + TypeScript starter for the BODHIKA school management app.

## Requirements

- Node.js `>=22.13.0` (required by the generated Expo SDK 58 / React Native 0.88 toolchain)
- npm
- Android Studio or Xcode for local native builds; iOS native builds require macOS

## Getting started

```powershell
npm install
Copy-Item .env.example .env
npm run start
```

`npm run type-check` runs the strict TypeScript check. `npm run android` and `npm run ios` launch the Expo development flow for those platforms.

## API configuration

Set `EXPO_PUBLIC_API_URL` to the approved HTTPS Laravel API base URL when an API contract and environment are available. Expo public environment variables are embedded in the application bundle; never put passwords, API secrets, signing keys, or database credentials in them.

The current Laravel repository does not yet expose a native bearer-token API. The starter therefore does not attempt login or display mock school data.

The splash, login, password-recovery, role-based dashboards, and parent/student portal screens are UI-only at this stage. Forms validate input locally but do not send credentials or recovery requests. Open `/dashboard-preview` to explore role dashboards and their profile, attendance, fees, payment history, timetable, homework, results, notices, and notifications screens. These previews contain no real or sample school data and are not authenticated access to an account. Connect them only after the Laravel API contract is approved and implemented.
