# My Life OS (Mobile)

A private, single-user **Android & iOS** mobile app built with **Expo (React Native)**, **Expo Router**, **TypeScript**, **NativeWind**, and **`react-native-svg`**.

Runs **100% locally on your phone** out of the box (AsyncStorage + private document storage + `expo-secure-store`) with **one-tap Export Data (JSON)** backup. Optional Firebase Spark sync and Google Drive photo backup can be turned on anytime via `.env`.

## Core Features

- **Overview Dashboard:** `/10` Life Balance score, MoM delta, interactive 6-axis SVG radar chart, **Samsung / Android Screen Time** card (`UsageStatsManager`), 2-column life areas grid, top 3 quarterly focus goals, and latest weekly check-in notes.
- **Home Screen Widget (Android / Samsung One UI):** Minimal dark obsidian 3×2 widget displaying your Life Balance score, delta, and today's screen time — tap anywhere to open the app.
- **60-Second Weekly Check-in:** Six sliders + one win and one friction/blocker that immediately update Overview, the home screen widget, and the current Monthly Report Card.
- **Versioned Personal SWOT:** Switch and compare quarterly snapshots (`Q4 2026` vs. `Q3 2026`), edit the color-coded 2×2 grid inline, and turn insights into goals in one tap.
- **Monthly Report Card:** Browse months, view letter grade, momentum summary, check-in streak, Biggest Jump & Needs Attention cards, area comparison bars, and editable monthly reflections.
- **Photo Moments:** Save compressed photos (`~1440px` JPEG) privately on-device under `<documents>/photo-moments/<YYYY-MM>/`, with optional Google Drive backup (`drive.file` scope).
- **Privacy & Data Ownership:** Biometric unlock (Fingerprint / Face ID) + `expo-secure-store` 4-digit PIN fallback (default PIN: `1234`), optional Sunday & month-end notifications, and one-tap **Export Data (JSON)** via the mobile share sheet.

## Install on Your Samsung / Android Phone

Every push to `main` builds a downloadable **`my-life-os.apk`** automatically via GitHub Actions:

1. Open the **Actions** tab → latest **Build Android APK** run.
2. Under **Artifacts**, download **`my-life-os-android-apk`**, unzip, and tap `my-life-os.apk` to install.
3. On first open, unlock with default PIN **`1234`** (change it anytime in **Settings**).
4. Tap **Enable Usage Access** on the Screen Time card to grant Android Usage data access.
5. Long-press your home screen → **Widgets** → add **My Life OS**.

## Local Development

```bash
npm install
npx tsc --noEmit
npx expo run:android   # or: npx expo run:ios
```

*(Optional)* Copy `.env.example` to `.env` if you want to enable Firebase cloud sync or Google Drive photo backup.
