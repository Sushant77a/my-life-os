# My Life OS

A private, single-user mobile operating system for tracking personal progress across 6 life areas, running quarterly SWOT self-audits, managing focused quarterly goals, and generating an automatic Monthly Report Card.

## Highlights

- **Overview Dashboard:** Overall `/10` Life Balance score, month-over-month delta, interactive 6-axis SVG radar chart (current warm amber polygon vs. previous month dashed outline), 2-column life areas grid, top 3 quarterly focus goals, and latest weekly check-in notes.
- **60-Second Weekly Check-in:** Six smooth sliders + one win and one friction/blocker. Saving immediately updates the Overview radar, Life Area deltas, and current Monthly Report Card.
- **Versioned Personal SWOT:** Switch and compare quarterly snapshots (`Q4 2026` vs. `Q3 2026`), edit the color-coded 2×2 SWOT grid inline, and turn paired insights (`S+O`, `W+O`, `S+T`, `W+T`) into quarterly goals in one tap.
- **Monthly Report Card:** Browse historical months, inspect encouraging letter grade, momentum summary, check-in streak (`4 / 4 weeks`), Biggest Jump & Needs Attention cards, SWOT movement, area-by-area comparison bars, and editable monthly reflections.
- **Single-User Privacy Lock:** Biometric unlock (Face ID / Touch ID / Fingerprint) with a `expo-secure-store`-backed 4-digit PIN fallback, plus single-owner UID enforcement in both the client and `firestore.rules`.
- **Photo Moments (Local-First + Google Drive):** Save monthly or spontaneous photos compressed on-device (`~1440px` JPEG) for instant offline viewing, and optionally back them up into `My Drive / My Life OS / Photos/<YYYY-MM>` using the narrow `drive.file` OAuth scope.
- **Full Data Ownership:** One-tap **Export Data (JSON)** backup via `expo-file-system` + `expo-sharing` (and browser download on web).

## Quick Start (Offline Demo Mode)

The app boots immediately with realistic seed data so you can explore every screen before adding Firebase keys.

```bash
npm install
npx expo start
```

- **Default Vault PIN (before setting your own in Settings):** `1234`
- Tap the **Private** badge in the top header anytime to immediately lock the vault.

## Connecting Firebase Spark (Free Tier)

1. Create a Firebase project (free Spark plan) and enable **Authentication (Email/Password)** and **Cloud Firestore**.
2. Create your single personal user account in Firebase Authentication and copy its **User UID**.
3. Copy `.env.example` to `.env` and fill in your Firebase Web SDK keys + `EXPO_PUBLIC_OWNER_UID`:
   ```bash
   cp .env.example .env
   ```
4. Replace `<OWNER_UID>` in `firestore.rules` with your exact Firebase Auth UID and deploy the rules:
   ```bash
   firebase deploy --only firestore:rules
   ```
5. Restart Expo (`npx expo start -c`). Only your configured UID will be permitted to sign in or read/write `/users/<OWNER_UID>/**`.

## Connecting Google Drive for Photo Moments

1. In Google Cloud Console, enable the **Google Drive API**.
2. Configure the **OAuth consent screen** (External → Testing, add your own email as a Test user) and add the `https://www.googleapis.com/auth/drive.file` scope (lets the app access only the files it creates).
3. Create OAuth 2.0 Client IDs for your target platforms (`com.mylifeos.app` for iOS/Android) and paste them into `.env`:
   - `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID`
   - `EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID`
   - `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`
4. Rebuild your dev build (`npx expo run:ios` / `npx expo run:android` or EAS Build) so `app.config.ts` registers the reversed iOS client ID redirect scheme.
5. Open **Settings → Google Drive Photo Backup** (or the **Photo Moments** gallery) and tap **Connect**.

## Verification Commands

```bash
npx tsc --noEmit
npx expo export --platform web
```
