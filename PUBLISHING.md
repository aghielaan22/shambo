# Publish SHAMBO from Android Studio

## 1. Open and test the beta

Extract the new project into its own folder. In Android Studio, choose **File → Open**, select the folder containing `settings.gradle.kts`, and sync. Use your original signing key to test an in-place upgrade on a device that holds your current data. For a clean install or a differently signed APK, use an emulator or another device.

Run the unit tests and build the debug app from the Android Studio terminal in PowerShell:

```powershell
.\gradlew.bat :app:testDebugUnitTest :app:assembleDebug
```

With a compatible device or emulator connected, run the instrumented tests on a clean test device:

```powershell
.\gradlew.bat :app:connectedDebugAndroidTest
```

| Try on Android | Expected behavior |
| --- | --- |
| Upgrade over your old build with the same signing key | Folders, dock favorites, pins, workspaces, widget layout, and saved captures remain available. |
| Tap **Features → Big Brother**, then Photo, Scan and Library | Take or import a photo, confirm recognized text and receipt Handoff, and open Library. Cancel the camera or picker, then try an image with an unreadable code and one with a valid QR code. |
| Tap **Features → Split bill**, enter RM10.00 for 3 people, and press Back | The result is one share of RM3.34 and two of RM3.33. Back returns to Features. |
| Scroll down on Home, then tap Home or run `home` | The folder section is back near the top of the screen. |
| Move Folders in Appearance, restart, and open Home | Your new layout order and visibility persist. |
| Try default Home, app install/removal, and an interactive widget | Home navigation works, Apps refreshes, and the widget still receives taps. |
| Rotate while an external picker is open | Return a photo and confirm it is processed once, or cancel and try again. |
| Open Apps, type a query, hide the keyboard, then press Back twice | Back clears the search first and returns to Home on the next press. From a feature or Search, invoke the Android Home action to return to Home. |
| Switch between two workspaces, customize one dock, then restart | The customized dock and shared-pin setting follow the workspace. A workspace using the shared dock shows the original favorites. |
| Move a saved item from Search and open Today | The item opens from its new workspace. Today shows due reminders for the current workspace and Inbox, along with the focus timer when set. |
| Back up and restore on a clean test device | The shared dock, workspace dock, pinned actions and Today visibility return. Open saved items and add any Android-hosted widgets again. |
| Cancel Android widget binding or configuration, then add the widget again | The canceled widget does not appear on Home and can be added again. |
| Set Android font size to its largest setting and navigate with TalkBack | All launcher tabs stay reachable. Search announces app actions and the saved item move action. |
| Add LAbel from **Edit Home → Add widget** and give SHAMBO Notification access | Unlock external playback controls in LAbel if locked, then start a queue with at least two tracks. Return to Home and try Play/Pause, Previous, Next and seeking where available. Try each layout in **Customize**. |

## 2. Push the source to GitHub

On GitHub, create a repository named `shambo`. Choose public visibility if you want a public project page. Leave GitHub's README, license, and gitignore checkboxes unchecked to start with an empty remote. Copy its HTTPS URL.

Open the extracted project folder in the Android Studio terminal. For a fresh project, run:

```powershell
git init -b main
git add .
git status --short
git commit -m "Prepare SHAMBO v0.0.1-beta"
git remote add origin https://github.com/YOUR-USERNAME/shambo.git
git push -u origin main
```

Replace `YOUR-USERNAME` with your account name. Check `git status --short` before the commit to confirm that signing keys, `local.properties`, and build outputs are excluded. Sign in through Git Credential Manager if prompted. If you're working in an existing Git checkout, skip `git init` and check `git remote -v` before adding or using a remote. GitHub will render the root README automatically.

[GitHub's guide to uploading an existing project](https://docs.github.com/en/migrations/importing-source-code/using-the-command-line-to-import-source-code/adding-locally-hosted-code-to-github)

## 3. Generate a signed APK

In Android Studio, open **Build → Generate Signed Bundle / APK**, pick **APK**, and select the **app** module. Use your existing release key if you already have one. For a first public release, create a release keystore and store it outside the repository. Choose the `release` build variant.

Use Android Studio's build notification to locate the release APK. On a test phone, verify an in-place upgrade with your previous signing key and open Home again after reboot. Name the tested APK `SHAMBO-v0.0.1-beta.apk`.

[Android Studio signing and release builds](https://developer.android.com/studio/publish/app-signing)

## 4. Publish the prerelease

1. From your GitHub repository, open **Releases → Draft a new release**.
2. Create the tag `v0.0.1-beta` and target the exact pushed commit you used to build and test the signed APK. Use **SHAMBO v0.0.1-beta** as the release title.
3. Paste the body from [RELEASE_NOTES.md](RELEASE_NOTES.md), attach the signed APK, and select **This is a pre-release**.
4. Review the prerelease and publish. Open the published page and verify the APK downloads from Assets.

[GitHub's guide to releases](https://docs.github.com/en/repositories/releasing-projects-on-github/managing-releases-in-a-repository)

## 5. Put the project website online

The project landing page is in `docs/index.html`. On GitHub open **Settings → Pages**, select **Deploy from a branch**, choose **main** and **/docs**, then save. Once the site deploys, use the URL shown in Pages settings to check it. GitHub normally serves a project named `shambo` under `https://YOUR-USERNAME.github.io/shambo/`. Add the live site URL to the repository's **About** section.

[GitHub Pages publishing settings](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## 6. Daily-use beta checks

Run these checks as default Home on a real phone before promoting a build to stable.
Use gesture and three-button navigation where available, and include an older supported Android version in the beta.

| Scenario | Expected result |
| --- | --- |
| Open Home after reboot and after switching from several apps | Home opens, Back exits temporary screens in order, and your dock, folders and workspace are still present. |
| Install, update and uninstall an app while using SHAMBO | Apps catches up without clearing the last readable list. Manual Refresh remains available. |
| Leave Android widget setup, then return through Edit Home → Add widget | Cancel widget setup clears the unfinished request. Existing widgets stay on Home. |
| Install a release build over your previous signed build | Your settings and saved items carry over. Open a saved capture, switch workspaces and verify at least one hosted widget. |

Treat a repeatable Home crash, lost user data, or a Home action that gets stuck as a release blocker.
Record the device, Android version, SHAMBO version and steps for any failure.
