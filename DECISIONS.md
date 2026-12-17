# Decisions: Family Zap

Product and technical decisions, with the reason for each. Add an entry when you make a new one.

| #  | Date       | Decision                                                                        | Status      |
| -- | ---------- | ------------------------------------------------------------------------------- | ----------- |
| D1 | 2026-12-17 | The app is **100% local**: no backend, no network calls, no telemetry           | ✅ Accepted |
| D2 | 2026-12-17 | **Expo SDK 59 beta** (`create-expo-app --template default@next`)                | ✅ Accepted |
| D3 | 2026-12-17 | **Development builds**, made locally; no Expo Go                                | ✅ Accepted |
| D4 | 2026-12-17 | Android `minSdk` 26 via `expo-build-properties`; Kotlin left at the SDK default | ✅ Accepted |
| D5 | 2026-12-17 | Plans, goals and notes live in a gitignored `.private/`                         | ✅ Accepted |
| D6 | 2026-12-17 | pnpm; ESLint 9 with `eslint-config-expo`; `pnpm verify` as the pre-push gate    | ✅ Accepted |
| D7 | 2026-12-17 | Web export is `static`                                                          | ✅ Accepted |
| D8 | 2026-12-17 | Commit and push straight to `main`                                              | ✅ Accepted |

## D1: 100% local

The project exists to try on-device inference, and a family group chat is the clearest case of data
you don't want to send to an API. So the running app makes no network calls at all: ESLint bans
`fetch`, `XMLHttpRequest` and `WebSocket`, and no analytics or crash SDK goes in. When the on-device
model is unavailable, the app says so; it never falls back to a hosted model.

## D2: SDK 59 beta

`expo-ai` is out of alpha in SDK 59, which went to beta on 2026-12-16, with the stable release
planned for early January 2027. Starting on the beta means upgrading later
(`npx expo install expo@^59 --fix`) instead of rewriting.

## D3: Development builds

expo-ai is a native module that Expo Go doesn't include. `expo-dev-client` is installed, and
`pnpm ios` / `pnpm android` run `expo run:*` to build on this Mac, not in EAS's cloud.

## D4: Android build properties

expo-ai's ML Kit dependency needs `minSdk` 26 and Kotlin 2.2.21+. SDK 59's `expo-build-properties`
refuses any `kotlinVersion` under 2.3.21, so the default already meets expo-ai's floor and pinning it
would only go stale.

## D5: `.private/`

As in `market-ops-console`: plans, goals and drafts stay on this machine. `GOAL.md` (the original
idea and content angles) lives in `.private/GOAL.md`.

## D6: Tooling

Same as the other Expo app in `~/Dev`: pnpm, `eslint-config-expo`, `tsc --noEmit`. ESLint stays on 9
because `eslint-plugin-react` (pulled in by `eslint-config-expo` 59) crashes on ESLint 10.

## D7: Static web export

The template defaults to `output: "server"`, which needs a server at runtime. A static export can be
served from any static host and keeps D1 true on the web too.

## D8: Straight to `main`

A one-person MVP for trying out an API, like `market-ops-console`. Feature branches and pull
requests would add ceremony with no reviewer to read them. On a project with a team, `main` would be
protected. The pre-push hook (`pnpm verify`) is the safety net.
