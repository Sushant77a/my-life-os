This is **My Life OS**, a private, single-user Expo/React Native mobile application. Prioritize mobile-first patterns, offline-first reliability, performance, and cross-platform compatibility.

## Git Workflow & Commit Hygiene

- **Keep commits small and cohesive:** Commit a small number of related files per commit (ideally 2–6 files belonging to the same logical unit of work—e.g. theme + types, a single feature screen, or a service module).
- **Avoid monolithic commits:** Never bundle unrelated features, refactors, config changes, and docs into a single large commit. Split work into clean, reviewable checkpoints as each sub-task completes.
- **Conventional commit messages:** Use concise prefixes (`feat:`, `fix:`, `chore:`, `refactor:`, `docs:`, `style:`) that describe the specific unit of work.
- **Never commit secrets:** Keep `.env` untracked; only commit `.env.example` with placeholder keys.

## Project Overview & Design System

- **Stack:** Expo (React Native), Expo Router (`src/app/`), TypeScript (strict), NativeWind (Tailwind CSS), `react-native-svg`, Firebase Auth + Cloud Firestore (with offline persistence), `expo-local-authentication`, `expo-secure-store`, `expo-notifications`, `expo-file-system`, `expo-sharing`.
- **Aesthetic:** Calm, private, dark-mode editorial minimalism (`#0F1115` obsidian canvas, `#181B22` elevated cards, `#262A34` 1px hairline borders, `#F3F4F6` primary ink, `#9CA3AF` muted text, `#F5A623` warm amber focus accent). Always use tabular numerals (`fontVariant: ['tabular-nums']`) for scores and metrics.
- **Privacy & Ownership:** Single-owner UID (`EXPO_PUBLIC_OWNER_UID`) enforced in both client auth guard and `firestore.rules`, protected behind biometric/4-digit PIN vault lock.
- **Directory Layout:**
  - `src/app/` — Expo Router layouts, tab screens (`(tabs)/`), and modals
  - `src/components/` — Reusable UI primitives, SVG radar chart, vault lock, and modals
  - `src/lib/` — Firebase client, Firestore offline repository, analytics, notifications, export, and security helpers
  - `src/store/` — App state context and seed demo data
  - `src/theme/` — Color palette and typography tokens
  - `src/types/` — Shared domain TypeScript interfaces

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

Use `bunx` instead of `npx` if the project uses bun (`bun.lock` present).

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server
npx expo lint               # lint
npx tsc --noEmit            # typecheck
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run typecheck (`npx tsc --noEmit`) before declaring any task done.

## Navigation & Routing

- Use **Expo Router** for all navigation. Routes live in `src/app/` — every file there is a screen, `_layout.tsx` files define navigators. Keep non-route code (components, hooks, utils) outside `src/app/`.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Docs: https://docs.expo.dev/router/introduction.md

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `bunx eas-cli <command>` in Bun projects, or `npx eas-cli@latest <command>` otherwise; substitute that for bare `eas` in docs examples.
Docs: https://docs.expo.dev/eas/index.md

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md
