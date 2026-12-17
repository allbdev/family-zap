# AGENTS.md: Family Zap rules

Family Zap ("Zap da Família") is a small Expo app for trying out **expo-ai**, the on-device
language model API that arrived in Expo SDK 59. You paste a message from the family group chat;
the app says what kind of message it is, summarizes it and suggests a reply, all on the device.

Read first: [README.md](./README.md) (what and how to run), [docs/expo-ai.md](./docs/expo-ai.md)
(the API and its limits, checked against the SDK 59 docs), [docs/roadmap.md](./docs/roadmap.md)
(what to build next), [DECISIONS.md](./DECISIONS.md) (why things are the way they are; add an entry
when you make a new decision).

These rules apply to every change, whoever writes it.

## 1. 100% local: nothing leaves the device

This is the point of the project. A family message is the kind of data you don't send to any API.

- **No network calls from app code.** No `fetch`, `XMLHttpRequest` or `WebSocket` (ESLint blocks
  them), no backend, no cloud LLM, no remote config.
- **No analytics, crash reporting or telemetry SDKs** (Sentry, Firebase, PostHog, and so on). No
  remote fonts or images: everything ships in `assets/`.
- **All inference goes through `expo-ai`.** Never add a fallback to a hosted model when the
  on-device one is unavailable: show the unavailable state instead.
- **expo-ai tools only touch local storage** (`expo-file-system`, inside the app's own directory),
  and a tool that writes anything goes through `beforeTool` approval first.
- Dev tooling (installing packages, EAS submit) may use the network. The running app may not.
- Example messages in code, tests or docs are invented. Never commit a real message from a real
  family chat.

## 2. Expo has changed: do not trust your training data

Expo ships breaking changes every SDK release, and this project runs the **SDK 59 beta**
(`expo@next`). Before writing code that touches an Expo, EAS or React Native API:

1. Read the major version of `expo` in `package.json`.
2. Read the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`. For expo-ai:
   https://docs.expo.dev/versions/v59.0.0/sdk/ai.md (summary in [docs/expo-ai.md](./docs/expo-ai.md)).
3. For anything else, start at https://docs.expo.dev/llms.txt and follow its links. Never answer
   from memory. When the installed types (`node_modules/expo-ai/build/*.d.ts`) disagree with the
   docs, the types win: they are what compiles.

## 3. Handling the model

- **Every availability state has a UI.** `available`, `downloadable`, `downloading`, `not-ready`
  and `unavailable` (with its `reason`) all show something useful. A model being unavailable is a
  normal state, not a crash.
- **Handle `LanguageModelError` by `code`**, never by parsing the message. At minimum:
  `ERR_MODEL_NOT_READY`, `ERR_ABORTED`, `ERR_TIMEOUT`, `ERR_TOOL_DENIED`, `ERR_APP_BACKGROUND`
  (Android rejects the task when the app leaves the foreground), `ERR_UNSUPPORTED_FEATURE`.
- **Every generation can be cancelled** (pass an `AbortSignal`) and has a `timeoutMs`.
- **Structured output uses `schema.*` helpers.** The supported subset has no `null`, unions,
  patterns or references: model "nothing" as `schema.optional` or an enum value such as `'none'`.
- **Model output is untrusted text.** Render it as text, validate it before acting on it, and
  never let it trigger an action without the user's approval.
- **Streaming (`onUpdate`) gives full snapshots.** Replace the shown text, don't append.
- Keep prompts and instructions in `src/ai/`, next to the code that uses them, not inline in screens.

## 4. Code must be readable by someone who has never seen it

- Names say what things are: `messageCategory`, not `cat`.
- Every module starts with a short comment saying what it is for.
- Exported functions, hooks and components get a TSDoc comment (what, inputs and outputs, anything
  surprising). Comments explain why, not what.
- `strict` TypeScript. No `any`, no `@ts-ignore`, no non-null `!` without a comment saying why.
- Small units, plain code over clever code.

## 5. Layout and conventions

| Path                           | What                                                              |
| ------------------------------ | ----------------------------------------------------------------- |
| `src/app/`                     | Expo Router routes only: every file is a screen, `_layout.tsx` is a navigator |
| `src/ai/`                      | Everything that talks to expo-ai: prompts, schemas, tools, hooks  |
| `src/components/`              | Reusable UI                                                       |
| `src/constants/`, `src/hooks/` | Theme and shared hooks                                            |
| `docs/`                        | Project docs (committed)                                          |
| `.private/`                    | Plans, goals, notes, drafts: **gitignored, never committed**      |

- UI copy is **Brazilian Portuguese**. Code, comments, docs and git history are **English**.
- Use **Expo Router** for navigation (`Link`, `router`, `useLocalSearchParams` from `expo-router`).
- `ios/` and `android/` are generated (Continuous Native Generation). Never edit them by hand:
  configure native behaviour in `app.json` and config plugins.
- Add packages with `npx expo install <package>`, never `pnpm add`, so versions match the SDK.
  Dev-only tools are the exception (`pnpm add -D`). Don't add a dependency without a one-sentence
  reason; record the bigger ones in `DECISIONS.md`.
- Accessibility is part of done: labelled controls, `accessibilityRole` on pressables, status
  changes announced (`accessibilityLiveRegion`), colour never the only signal.

## 6. Checks

| Check      | Command           |
| ---------- | ----------------- |
| Type check | `pnpm typecheck`  |
| Lint       | `pnpm lint`       |
| Both       | `pnpm verify`     |
| Config     | `npx expo-doctor` |

Run `pnpm verify` before declaring a task done. A pre-push hook (`.githooks/pre-push`, installed by
`pnpm install`) runs it too. Never skip it with `--no-verify`, and fix a failure at its cause.

expo-ai cannot run in Expo Go, in a simulator without Apple Intelligence, or in CI. If you could
not try a change on a real device, say so plainly: don't report it as working.

## 7. Git

- Conventional Commits: `<type>(<scope>): <summary>`, imperative, lowercase, ≤72 characters.
  Scopes: `ai`, `ui`, `app`, `docs`, `config`.
- **Commits and pushes go straight to `main`** (D8). This is a one-person MVP, so this repo
  overrides the usual feature-branch rule on purpose. Every commit must still pass `pnpm verify`.
- Commit and push only when asked. Stage specific paths, never `git add -A` / `git add .`.
- **Never commit plans, goals or private notes.** They go in `.private/` (gitignored), as in
  `market-ops-console`. That includes `GOAL.md`, `PLAN.md`, drafts and marketing notes. Before
  every commit, check `git status` shows nothing from `.private/` and no stray `*PLAN*.md` or
  `GOAL.md` at the root.
