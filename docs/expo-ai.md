# expo-ai: what it does and where it breaks

Notes on `expo-ai` ~0.4.0 (Expo SDK 59 beta), taken from the
[SDK 59 docs](https://docs.expo.dev/versions/v59.0.0/sdk/ai.md) and the installed type
definitions on 2026-12-17. This is a beta: check the docs again before relying on a detail here.

## What it is

One API over the language model that already ships with the device:

| Platform    | Model                                      | Needs                                                            |
| ----------- | ------------------------------------------ | ---------------------------------------------------------------- |
| iOS / macOS | Apple Foundation Models                    | iOS/macOS 26+, Apple Intelligence hardware, enabled, model ready |
| Android     | Gemini Nano via ML Kit Prompt API (AICore) | `minSdk` 26, a device that supports it, model downloaded         |
| Web         | Chrome Prompt API (`LanguageModel`)        | Desktop Chrome 148+; mobile browsers report `unavailable`        |

Prompts, images and results never leave the device. On Android, support depends on the device and
its AICore setup, not the Android version: always check at runtime.

## Functions

| Function                                              | Use in Family Zap                                          |
| ----------------------------------------------------- | ---------------------------------------------------------- |
| `getAvailabilityAsync()`                              | Status screen; never starts a download                     |
| `prepareAsync({ allowDownload, onProgress, signal })` | "Download model" button (Android, web). Apple manages it in Settings |
| `categorizeAsync(text, { categories })`               | Message type: good morning, chain, fake?, recipe, warning, grandchild photo |
| `summarizeAsync(text, { length })`                    | One-line summary (`short`, `medium`, `long`; default `medium`) |
| `generateAsync(prompt, { schema })`                   | `{ type, summary, needsReply, reply }`                     |
| `generateAsync(prompt, { onUpdate })`                 | Streaming; each update is the **full** text so far         |
| `generateAsync(prompt, { tools, beforeTool })`        | "Save recipe" tool, run only after the user approves       |
| `createSessionAsync()`                                | Multi-turn session with history (one-shot calls have none) |
| `expo-ai/apple` `Tools.ocr`, `Tools.barcode`          | iOS 26+: read text from a screenshot of the chat           |

Every one-shot call returns `{ value, provider, model, format, usage }` and releases its session
when it finishes.

## Limits that shape the design

- **Development build only.** Not in Expo Go, not in Snack. Apple builds need Xcode 26.4+
  (image understanding needs Xcode 27+).
- **Schema subset.** Strings, string enums, numbers and integers with bounds, booleans, arrays,
  closed objects, optional fields. **No `null`, unions, patterns, refs or recursion.** Use
  `schema.optional(...)` or an explicit enum value for "none".
- **Android and web validate and repair** instead of constraining output natively (and so does web
  when a schema has numeric bounds). This can fail after `maximumRetries` (default 1, max 3).
- **Android runs in the foreground only.** Leaving the app rejects the task with
  `ERR_APP_BACKGROUND`, even while waiting for tool approval. The app decides whether to retry.
- **Gemini Nano skips tools.** On a Galaxy S25 Ultra it answered in text instead of calling
  `saveRecipe`, with no error. Don't rely on a tool call happening: have a fallback (D12).
- **iOS simulator:** availability can say `available` while every call fails with
  `ERR_GENERATION_FAILED` (`SensitiveContentAnalysisML error 15`) when the Mac's Apple
  Intelligence assets are missing. Test generation on a device or a fully set-up Mac.
- **Tools:** up to `maximumToolCalls` (default 4, max 16) per request. `beforeTool` returning
  `false` rejects the whole task with `ERR_TOOL_DENIED`. A failing handler ends the task, with no
  retry. Tool names: 1–64 letters, digits or underscores.
- **Images:** up to 8 local `file://` URIs. Apple OCR/barcode tools are iOS/macOS only. Vision
  (the model seeing pixels) needs iOS 27. Android reports `images` as `unknown`.
- **Web:** `maximumOutputTokens` is not supported and rejects. Preparation must come from a user
  gesture (a button press).
- **Language requirements on Android** (`inputLanguages`, `outputLanguage`) return `unavailable`
  with `language-support-unknown`. Don't pass them; ask for Portuguese in the instructions.
- `availability: available` does not guarantee the next generation succeeds.

## Errors

Catch `LanguageModelError` and switch on `error.code`. The ones this app must handle:
`ERR_MODEL_NOT_READY`, `ERR_ABORTED`, `ERR_TIMEOUT`, `ERR_TOOL_DENIED`, `ERR_APP_BACKGROUND`,
`ERR_UNSUPPORTED_FEATURE`, `ERR_UPDATE_FAILED` (an `onUpdate` callback threw). The full list is
the `LanguageModelErrorCode` type in `node_modules/expo-ai/build/LanguageModelError.d.ts`.

## Build configuration in this repo

`app.json` sets `expo-build-properties` → `android.minSdkVersion: 26`. The expo-ai docs also ask
for Kotlin 2.2.21+; SDK 59 already defaults higher (it rejects anything under 2.3.21), so it is not
pinned. See D4 in [DECISIONS.md](../DECISIONS.md).
