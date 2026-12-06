# Publish SHAMBO from Android Studio

## 1. Open and test the alpha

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
| Upgrade over your old build with the same signing key | Folders, saved captures, tags, receipt links, and unrelated pins still open. Recreate pins that referred to the retired capture commands. Folders appear at the top when visible. |
| Tap **Features → Big Brother**, then Photo, Scan and Library | Take or import a photo, confirm recognized text and receipt Handoff, and open Library. Cancel the camera or picker, then try an image with an unreadable code and one with a valid QR code. |
| Tap **Features → Split bill**, enter RM10.00 for 3 people, and press Back | The result is one share of RM3.34 and two of RM3.33. Back returns to Features. |
| Scroll down on Home, then tap Home or run `home` | The folder section is back near the top of the screen. |
| Move Folders in Appearance, restart, and open Home | Your new layout order and visibility persist. |
| Try default Home, app install/removal, and an interactive widget | Home navigation works, Apps refreshes, and the widget still receives taps. |
| Rotate while an external picker is open | Return a photo and confirm it is processed once, or cancel and try again. |

## 2. Push the source to GitHub

On GitHub, create a repository named `shambo`. Choose public visibility if you want a public project page. Leave GitHub's README, license, and gitignore checkboxes unchecked to start with an empty remote. Copy its HTTPS URL.

Open the extracted project folder in the Android Studio terminal. For a fresh project, run:

```powershell
git init -b main
git add .
git status --short
git commit -m "Prepare SHAMBO v0.0.1-alpha"
git remote add origin https://github.com/YOUR-USERNAME/shambo.git
git push -u origin main
```

Replace `YOUR-USERNAME` with your account name. Check `git status --short` before the commit to confirm that signing keys, `local.properties`, and build outputs are excluded. Sign in through Git Credential Manager if prompted. If you're working in an existing Git checkout, skip `git init` and check `git remote -v` before adding or using a remote. GitHub will render the root README automatically.

[GitHub's guide to uploading an existing project](https://docs.github.com/en/migrations/importing-source-code/using-the-command-line-to-import-source-code/adding-locally-hosted-code-to-github)

## 3. Generate a signed APK

In Android Studio, open **Build → Generate Signed Bundle / APK**, pick **APK**, and select the **app** module. Use your existing release key if you already have one. For a first public release, create a release keystore and store it outside the repository. Choose the `release` build variant.

Use Android Studio's build notification to locate the APK. Install and smoke-test the signed build, then name it `SHAMBO-v0.0.1-alpha.apk`.

[Android Studio signing and release builds](https://developer.android.com/studio/publish/app-signing)

## 4. Publish the prerelease

1. From your GitHub repository, open **Releases → Draft a new release**.
2. Create the tag `v0.0.1-alpha` and select the tested commit on `main`. Use **SHAMBO v0.0.1-alpha** as the release title.
3. Paste the body from [RELEASE_NOTES.md](RELEASE_NOTES.md), attach the signed APK, and select **This is a pre-release**.
4. Review and publish. Open the published page and check the APK link.

[GitHub's guide to releases](https://docs.github.com/en/repositories/releasing-projects-on-github/managing-releases-in-a-repository)

## 5. Put the project website online

The project landing page is in `docs/index.html`. On GitHub open **Settings → Pages**, select **Deploy from a branch**, choose **main** and **/docs**, then save. Once the site deploys, use the URL shown in Pages settings to check it. GitHub normally serves a project named `shambo` under `https://YOUR-USERNAME.github.io/shambo/`. Add the live site URL to the repository's **About** section.

[GitHub Pages publishing settings](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
