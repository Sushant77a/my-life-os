# My Life OS *(Preview)*

> **Preview Version:** My Life OS is currently in early preview. Features, storage formats, and setup steps may change as development continues.

My Life OS is a private, single-user **mobile-only (Android & iOS)** app for tracking progress across 6 life areas, running quarterly SWOT self-audits, managing focused quarterly goals, and reviewing an automatic Monthly Report Card.

It runs **100% locally on your device** out of the box (AsyncStorage + private document storage + `expo-secure-store`) with **one-tap JSON export**. Optional Firebase Spark sync and Google Drive photo backup are available if you want them.

## What’s Included in This Preview

- **Overview Dashboard:** `/10` Life Balance score, month-over-month delta, interactive 6-axis SVG radar chart, 2-column life areas grid, top 3 quarterly focus goals, and latest weekly check-in notes.
- **Screen Time (Android / Samsung):** Minimal card showing today’s screen time, delta vs. yesterday, 7-day average, and a 7-day bar strip via Android’s `UsageStatsManager`.
- **Home Screen Widget (Android / Samsung One UI):** Dark obsidian 3×2 widget showing your Life Balance score, delta, and today’s screen time. Tap anywhere to open the app.
- **60-Second Weekly Check-in:** Six sliders plus one win and one friction/blocker that immediately update Overview, the home screen widget, and the current Monthly Report Card.
- **Versioned Personal SWOT:** Switch and compare quarterly snapshots (`Q4 2026` vs. `Q3 2026`), edit the 2×2 grid inline, and send paired insights straight to Goals in one tap.
- **Monthly Report Card:** Browse months with a letter grade, momentum summary, check-in streak, Biggest Jump & Needs Attention highlights, area-by-area bars, and editable reflections.
- **Photo Moments:** Save compressed photos (`~1440px` JPEG) privately on-device under `<documents>/photo-moments/<YYYY-MM>/`, with optional Google Drive backup (`drive.file` scope).
- **Privacy & Data Ownership:** Biometric unlock (Fingerprint / Face ID) with an `expo-secure-store` 4-digit PIN fallback, optional Sunday & month-end notifications, and one-tap **Export Data (JSON)** via the mobile share sheet.

## Install the Preview APK (Android / Samsung)

Every push to `main` builds a downloadable **`my-life-os.apk`** via GitHub Actions:

1. Open the [**Actions**](https://github.com/Sushant77a/my-life-os/actions) tab and select the latest successful **Build Android APK** run.
2. Scroll to **Artifacts** and download **`my-life-os-android-apk`**.
3. Unzip the archive and tap **`my-life-os.apk`** on your phone to install *(allow “Install unknown apps” if prompted)*.
4. Unlock with the default preview PIN **`1234`**, then set your own PIN in **Settings → Privacy & Vault Lock**.
5. *(Optional)* Tap **Enable Usage Access** on the Screen Time card to turn on real Samsung screen time.
6. *(Optional)* Long-press your home screen → **Widgets** → add **My Life OS**.

## Run Locally

```bash
git clone https://github.com/Sushant77a/my-life-os.git
cd my-life-os
npm install
npx tsc --noEmit
npx expo run:android   # or: npx expo run:ios
```

> **Note:** Because this app includes custom native modules (**Screen Time** and the **Home Screen Widget**), use a development build / APK rather than Expo Go.

## Optional Cloud Sync & Photo Backup

Copy `.env.example` to `.env` if you want to enable optional services:

- **Firebase Spark (Free Tier):** Single-owner Auth + Cloud Firestore sync. Replace `<OWNER_UID>` in `firestore.rules` with your Firebase Auth UID.
- **Google Drive (`drive.file` scope):** Backs up Photo Moments to `My Drive / My Life OS / Photos/<YYYY-MM>`.

Leaving `.env` blank keeps everything 100% local on your device.

## Preview Notes

- Seeded sample data is loaded on first launch so you can explore every screen right away.
- Use **Settings → Export Data (JSON)** to back up your data before installing breaking preview updates.
- Screen Time and the Home Screen Widget are currently **Android-only**.
