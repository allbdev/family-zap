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
| D9 | 2026-12-17 | Triage in two modes: three task-helper calls, or one structured call            | ✅ Accepted |
| D10 | 2026-12-17 | Recipes saved as JSON files in the app's documents folder, through an approved tool | ✅ Accepted |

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

## D9: Two triage modes

The app exists to test expo-ai, so it offers both ways of getting the same answer: "Passo a passo"
(`categorizeAsync`, `summarizeAsync` with streaming, and a small structured call for the reply) and
"Uma chamada" (one `generateAsync` with a schema). Every result shows the output format (`constrained`
or `validated`) and the time per call, so the modes can be compared on real devices. Category ids
are explained to the model in the instructions (`CATEGORY_GUIDE`) because small on-device models
choose better when every label is described.

## D10: Recipes as local JSON files

The `saveRecipe` tool writes one JSON file per recipe to `<documents>/recipes/` with
`expo-file-system`. No database: a handful of recipes doesn't need one, and files are easy to inspect.
The tool runs only after the user approves the exact recipe in `beforeTool`, and
`maximumToolCalls: 1` keeps a retrying model from saving duplicates. `expo-clipboard` was added to
copy the suggested reply.

## D11: Both triage modes stay; single-call is the faster one

First device run (Gemini Nano, Galaxy S25 Ultra, 2026-12-17, the six invented samples): both modes
picked the right category for all six. "Uma chamada" took about 1.4–2.3 s; "Passo a passo" about
2.7–4 s and gave longer summaries, which sometimes restate a fake claim as fact (the "Fake?"
sample). Both stay, because comparing them is the point of the app; "Passo a passo" remains the
default for now.

## D12: Recipe fallback when the model skips the tool

Gemini Nano returned text without calling `saveRecipe`. When no tool call happens, the recipe is
extracted with one structured `generateAsync` (`{ hasRecipe, recipe }`), shown in the same approval
sheet, and saved only if the user approves; declining raises `ERR_TOOL_DENIED` as the tool path
does. The self-test reports which path produced the recipe (`via tool` or `via schema`).

## D13: Replies come only from the model, guided by rules, never by examples

The app exists to test the model, so no reply is canned: no example phrases in the prompts (Gemini
Nano copied an example scam warning into every reply), no fixed fallback text, and no "needs a
reply?" decision. Every message gets a reply written by the model from guidelines (react to a
concrete detail, match the tone, warn about scams, don't forward chains). This replaces the fixed
scam warning added before it. If the model returns an empty reply, the card says so.
