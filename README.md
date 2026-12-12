<div align="center">

<img width="104" src="app/src/main/res/drawable-xxxhdpi/shambo_mark_preview.png" alt="SHAMBO icon">

# SHAMBO

**An Android launcher with a command palette and everyday tools.**

![Version](https://img.shields.io/badge/version-v0.0.1--beta-6b79ff)
![Android](https://img.shields.io/badge/Android-8%2B-3ddc84)
![UI](https://img.shields.io/badge/UI-Jetpack%20Compose-4285f4)

[Get started](#get-started) · [Release notes](RELEASE_NOTES.md) · [Publishing guide](PUBLISHING.md)

</div>

SHAMBO starts with a simple idea. Your Home screen should put the things you reach for every day within easy reach. Open a favorite folder, type a command, capture a receipt, or pick up where you left off in a workspace.

## What you can do

| Feature | What it does |
| --- | --- |
| **Home and Apps** | Keep folders at the top of Home, launch favorites from the dock, and browse apps in a list, grid, or text index. Hold an app for folder, dock, and supported Android shortcut actions. |
| **Features** | Open SHAMBO's built-in tools from the tab beside Apps. |
| **Big Brother** | Take or import photos, read text and tags on-device, scan QR codes or barcodes from an image, and find saved captures. Use Handoff to draft calendar events, open directions, make reminders, or review a receipt for Money. |
| **Money** | Track income and spending in RM, set monthly and category budgets, or split a bill down to the sen. |
| **Workspaces** | Keep notes, links, captures, and pinned actions together. Recipes can switch workspaces, set your next action, and start a timer. |
| **Briefing and focus** | Review due reminders, run a focus timer, and optionally see updates from selected apps. |
| **Control Deck** | Open Android controls, view live system information, and switch workspaces. |
| **Appearance and widgets** | Customize the clock, glass, fonts, wallpaper, and Home layout. Add Android widgets and stack cards by workspace. LAbel and ZArchiver cards integrate with those apps when installed. The LAbel card has four layouts (Card, Poster, Vinyl, Mini), takes its colors from the album art, supports seeking, and can be restyled with **Customize** while editing Home. |

## Get started

1. On GitHub, open the repository's **Releases** page and choose the **v0.0.1-beta** prerelease. Download **SHAMBO-v0.0.1-beta.apk** from Assets.
2. Open the APK on Android. Approve installation from the app you used to open it if Android prompts you.
3. Open SHAMBO and choose **Features → Launcher settings → Set as default Home** when you're ready to make it your launcher.

The APK runs on Android 8.0 (API 26) and newer. Android requires the same signing certificate for an in-place update. Use an emulator or spare device for a clean test if your existing installation has a different signing certificate.

### A few commands to try

| Type in Search or Console | Opens |
| --- | --- |
| `features` | The Features tab |
| `big brother` | Photo capture |
| `big brother scan` | QR and barcode scanner |
| `big brother find meeting notes` | Capture library with search |
| `split` | Bill splitter |
| `workspace` | Workspace list |
| `focus 25` | A 25-minute focus timer |
| `deck` | Control Deck |

## Build in Android Studio

Open the folder that contains `settings.gradle.kts`. Use a Studio version that supports AGP 9.5 and install Android SDK Platform 37 through **Tools → SDK Manager**. The project uses the Gradle 9.6.0 wrapper and requests a JDK 25 Gradle daemon. Sync, then choose `debug` in **Build Variants** and run on a device or emulator.

From PowerShell:

```powershell
.\gradlew.bat :app:assembleDebug :app:testDebugUnitTest
```

Use `./gradlew` with the same tasks on macOS or Linux. See the [publishing guide](PUBLISHING.md) for signed APKs and the daily-use beta checklist.

## Permissions and data

Big Brother opens the system camera or image picker. It reads text, suggests tags, and scans codes on the device. Saved captures and the Money ledger use app storage. Notification access is optional and is used by Briefing and the LAbel playback card. When you confirm a Handoff action, SHAMBO passes the relevant details to the chosen Android app. Backup and restore (**Features → Launcher settings**) writes folders, dock, appearance, workspaces, Money, and widget cards to a zip file you choose, with an option to include capture photos. The file stays where you save it.

## Startup performance

SHAMBO ships a Baseline Profile so Android can precompile the code Home uses when it starts. To refresh it, connect a phone running Android 13 or newer with USB debugging on and run `.\gradlew.bat :app:generateReleaseBaselineProfile`. The profile lands in `app/src/release/generated/baselineProfiles/`. To compare cold start with and without it, run `.\gradlew.bat :baselineprofile:connectedBenchmarkAndroidTest`. Benchmark builds install as `com.aghielaan22.shambo.benchmark`, so they never replace your installed SHAMBO.

## Roadmap

- **Current:** Daily-use beta checks for Home navigation, upgrades, backup restore, and widget setup.
- **Then:** Favorite and reorder Features shortcuts, improve TalkBack and large-text layouts, and measure Home scrolling on lower-end phones.

Report issues through the repository's **Issues** tab. Include the SHAMBO version, Android version, device, and steps to reproduce. Use sample data when sharing logs or screenshots.
