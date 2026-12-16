# My Words — Android vocabulary notebook

A lightweight, offline-first vocabulary notebook built with Expo / React Native. Save selected text from other Android apps through the Android text-selection menu (`PROCESS_TEXT`) or the Share menu (`SEND`). Only the received text is stored; definitions, translations and example sentences can be added later inside the app.

## Current features

- Android text-selection integration (`PROCESS_TEXT`, `text/plain`).
- Android Share integration (`SEND`, `text/plain`).
- Offline SQLite storage.
- Duplicate detection (case-insensitive).
- Search, add manually, edit word details and delete words.
- English UI with a light ivory / sage palette.

## Requirements

- Node.js 22+
- Android Studio / Android SDK for local APK builds, or an Expo EAS account for cloud builds.
- Java 17 for local Android builds.

## Install dependencies

```bash
npm install
npx expo install --fix
```

The project is configured for Expo SDK 58. If package patch versions change, let `expo install --fix` align Expo packages with the installed SDK.

## Generate Android project

```bash
npx expo prebuild --clean --platform android
```

The config plugin `plugins/with-text-capture.js` adds `TextCaptureActivity` and generates its Kotlin source during prebuild.

## Build a debug APK locally

On Windows PowerShell, run `./build-apk.ps1` from the project folder. The script installs dependencies, aligns Expo package versions, generates Android native files, and builds the APK.


```bash
cd android
./gradlew assembleDebug
```

Windows PowerShell:

```powershell
cd android
.\gradlew.bat assembleDebug
```

APK output:

`android/app/build/outputs/apk/debug/app-debug.apk`

## Build an installable APK with EAS

1. Install EAS CLI: `npm install -g eas-cli`
2. Sign in: `eas login`
3. Initialize the EAS project: `eas init` and replace the placeholder project ID in `app.json` with the generated ID (or remove the `extra.eas.projectId` block before initialization).
4. Build: `eas build --platform android --profile preview`
5. Download the APK from the build URL printed by EAS.

## How to use text capture

1. Select a word in an Android app that exposes selectable text.
2. Choose **My Words** from the text-selection actions, or choose **Share → My Words**.
3. My Words opens and saves the received text. If it already exists, the app shows a duplicate notice.
4. Open the word in My Words to add its definition, translation and an example sentence.

Some apps render subtitles or text as images/custom views. Such text cannot be selected through Android's standard text-selection mechanism; use the source app's Share or copy feature if available.

## Notes

- Data is stored locally in the app's SQLite database and is not uploaded.
- AI-generated definitions/examples are not included in this first build; they require an API provider and a secure backend or user-managed API key. Manual editing is available now.
- Test the share and text-selection targets on a physical Android device after building. Android app menus differ by source application and OS version.
