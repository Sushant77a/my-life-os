# My Life OS

A private, single-user mobile operating system for tracking personal progress across 6 life areas, running quarterly SWOT self-audits, managing focused quarterly goals, and generating an automatic Monthly Report Card.

## Highlights

- **Overview Dashboard:** Overall `/10` Life Balance score, month-over-month delta, interactive 6-axis SVG radar chart (current warm amber polygon vs. previous month dashed outline), 2-column life areas grid, top 3 quarterly focus goals, and latest weekly check-in notes.
- **60-Second Weekly Check-in:** Six smooth sliders + one win and one friction/blocker. Saving immediately updates the Overview radar, Life Area deltas, and current Monthly Report Card.
- **Versioned Personal SWOT:** Switch and compare quarterly snapshots (`Q4 2026` vs. `Q3 2026`), edit the color-coded 2×2 SWOT grid inline, and turn paired insights (`S+O`, `W+O`, `S+T`, `W+T`) into quarterly goals in one tap.
- **Monthly Report Card:** Browse historical months, inspect encouraging letter grade, momentum summary, check-in streak (`4 / 4 weeks`), Biggest Jump & Needs Attention cards, SWOT movement, area-by-area comparison bars, and editable monthly reflections.
- **Single-User Privacy Lock:** Biometric unlock (Face ID / Touch ID / Fingerprint) with a `expo-secure-store`-backed 4-digit PIN fallback, plus single-owner UID enforcement in both the client and `firestore.rules`.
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

## Verification Commands

```bash
npx tsc --noEmit
npx expo export --platform web
```
