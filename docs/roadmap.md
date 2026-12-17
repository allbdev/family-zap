# Roadmap

Each step exercises one more part of expo-ai. Tick a step when it works **on a real device**, and
write down which one.

## 0. Setup ✅

- [x] Expo SDK 59 beta app, Expo Router, TypeScript strict, ESLint with the no-network rule
- [x] `expo-ai`, `expo-dev-client`, `expo-build-properties` (`minSdk` 26)
- [x] Home screen showing model availability and provider
- [ ] Dev build running on an iPhone with Apple Intelligence
- [ ] Dev build running on an Android phone with Gemini Nano
- [ ] Web build in desktop Chrome with the Prompt API

## 1. Triage a pasted message

Paste text → one result card.

- [ ] `categorizeAsync`: `bom-dia`, `corrente`, `sera-fake`, `receita`, `aviso-importante`,
      `foto-do-neto`, `outro`
- [ ] `summarizeAsync({ length: 'short' })`: a one-line summary
- [ ] Cancel button (`AbortSignal`) and `timeoutMs`
- [ ] Every availability state and error code from [expo-ai.md](./expo-ai.md) has a UI

## 2. Structured verdict

- [ ] One `generateAsync` with a schema: `{ type, summary, needsReply, reply }`, replacing the
      two calls in step 1 (compare speed and quality, record it in `DECISIONS.md`)
- [ ] Streaming preview with `onUpdate` for the free-text reply
- [ ] Copy the suggested reply ("Amém 🙏", "Que lindo!") to the clipboard

## 3. Tools with approval

- [ ] `saveRecipe` tool: writes the recipe to a local file (`expo-file-system`), only after
      `beforeTool` shows an approval sheet
- [ ] Saved recipes list, read from local files
- [ ] Android: approval sheet closes on `ERR_APP_BACKGROUND`

## 4. Images (stretch)

- [ ] iOS: paste a screenshot of the chat, read it with `Tools.ocr` from `expo-ai/apple`
- [ ] iOS 27: describe the "photo of the grandchild" with model vision

## 5. Share it

- [ ] Web demo that falls back cleanly when the browser has no Prompt API
- [ ] Short screen recording with invented messages
