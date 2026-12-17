# Family Zap (Zap da Família)

Paste a message from the family group chat and the app tells you what it is (good morning picture,
chain letter, "is this fake?", recipe, important warning, photo of the grandchild), sums it up in
one line and suggests a reply. It runs **entirely on the device** with
[expo-ai](https://docs.expo.dev/versions/v59.0.0/sdk/ai.md): Apple Foundation Models on iOS,
Gemini Nano on Android, the Chrome Prompt API on the web. The message never leaves the phone.

It is a test bed for expo-ai's capabilities. Status: message triage (two modes), suggested
replies and the approved "save recipe" tool are built; not yet tried on a real device. Details and
next steps: [docs/roadmap.md](./docs/roadmap.md).

## Stack

Expo SDK 59 (beta) · React Native 0.89 · React 19 · Expo Router · TypeScript (strict) · expo-ai ·
pnpm. Decisions and why: [DECISIONS.md](./DECISIONS.md).

## Requirements

- Node 22+ and pnpm 10
- **A development build**: expo-ai does not run in Expo Go
- iOS: Xcode 26.4+, and an iPhone with Apple Intelligence turned on (iOS 26+)
- Android: Android Studio, and a phone that supports Gemini Nano through AICore
- Web: desktop Chrome 148+ with the Prompt API

## Run it

```bash
pnpm install      # also installs the pre-push hook
pnpm ios          # build and run on a connected iPhone or the simulator
pnpm android      # build and run on a connected Android phone or the emulator
pnpm web          # open in the browser
pnpm start        # dev server only, once a dev build is installed
```

Simulators and emulators build and launch, but usually report the model as unavailable. Test
generation on a real device.

### Install an APK on an Android phone

```bash
npx expo prebuild -p android              # generates android/ (gitignored)
cd android && ./gradlew assembleRelease   # → android/app/build/outputs/apk/release/app-release.apk
adb install -r app/build/outputs/apk/release/app-release.apk   # or copy the file to the phone
```

The release APK is signed with the debug key: fine for your own phone, not for the Play Store.

## Checks

```bash
pnpm verify       # typecheck + lint (also runs before every push)
npx expo-doctor   # dependency and config check
```

## Docs

- [AGENTS.md](./AGENTS.md): project rules (also loaded by Claude Code through `CLAUDE.md`)
- [docs/expo-ai.md](./docs/expo-ai.md): the expo-ai API, platform support and limits
- [docs/roadmap.md](./docs/roadmap.md): what to build next
- [DECISIONS.md](./DECISIONS.md): decision log

Plans and private notes live in `.private/`, which is gitignored.

## License

MIT. See [LICENSE](./LICENSE).
