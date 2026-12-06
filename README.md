<div align="center">

<img width="104" src="app/src/main/res/drawable-xxxhdpi/shambo_mark_preview.png" alt="SHAMBO icon">

# SHAMBO

**An Android launcher with a command palette and everyday tools.**

![Version](https://img.shields.io/badge/version-v0.0.1--alpha-6b79ff)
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
| **Appearance and widgets** | Customize the clock, glass, fonts, wallpaper, and Home layout. Add Android widgets and stack cards by workspace. LAbel and ZArchiver cards integrate with those apps when installed. |

## Get started

1. On GitHub, open the repository's **Releases** page and choose the **v0.0.1-alpha** prerelease. Download the APK for your device.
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

Use `./gradlew` with the same tasks on macOS or Linux. See the [publishing guide](PUBLISHING.md) for signed APKs and the alpha checklist.

## Permissions and data

Big Brother opens the system camera or image picker. It reads text, suggests tags, and scans codes on the device. Saved captures and the Money ledger use app storage. Notification access is optional and is used by Briefing and the LAbel playback card. When you confirm a Handoff action, SHAMBO passes the relevant details to the chosen Android app.

## Roadmap

- **Next:** Repeatable release smoke tests for Home and Back, upgrades, widget setup, and camera permissions.
- **Then:** Backup and restore for folders, favorites, appearance, workspaces, and the Money ledger, with an explicit choice about including capture images.
- **After that:** Favorite and reorder Features shortcuts, improve TalkBack and large-text layouts, and measure Home startup and scrolling on lower-end phones.

Report issues through the repository's **Issues** tab. Include the SHAMBO version, Android version, device, and steps to reproduce. Use sample data when sharing logs or screenshots.
