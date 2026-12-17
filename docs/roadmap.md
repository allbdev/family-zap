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

## 1. Triage a pasted message (built, untested on device)

Paste text → one result card.

- [x] `categorizeAsync`: `bom-dia`, `corrente`, `sera-fake`, `receita`, `aviso-importante`,
      `foto-do-neto`, `outro`
- [x] `summarizeAsync({ length: 'short' })`: a one-line summary
- [x] Cancel button (`AbortSignal`) and `timeoutMs`
- [x] Every availability state and error code from [expo-ai.md](./expo-ai.md) has a UI
- [x] "Download model" button (`prepareAsync`) on Android and web

## 2. Structured verdict (built, untested on device)

- [x] One `generateAsync` with a schema: `{ category, summary, needsReply, reply }`, offered as
      the "Uma chamada" mode next to "Passo a passo" (D9). Each result shows format and time per call
- [ ] Compare the two modes on a real device and record the result in `DECISIONS.md`
- [x] Streaming preview with `onUpdate` (the summary, in step-by-step mode)
- [x] Copy the suggested reply ("Amém 🙏", "Que lindo!") to the clipboard

## 3. Tools with approval (built, untested on device)

- [x] `saveRecipe` tool: writes the recipe to a local file (`expo-file-system`), only after
      `beforeTool` shows an approval sheet
- [x] Saved recipes list and detail, read from local files, with delete
- [x] Approval sheet closes when the task aborts (cancel, or `ERR_APP_BACKGROUND` on Android)

## 4. Images (stretch)

- [ ] iOS: paste a screenshot of the chat, read it with `Tools.ocr` from `expo-ai/apple`
- [ ] iOS 27: describe the "photo of the grandchild" with model vision

## 5. Share it

- [ ] Web demo that falls back cleanly when the browser has no Prompt API
- [ ] Short screen recording with invented messages
