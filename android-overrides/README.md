# Applying SHAMBO Android Launcher Support (v1.0+)

These files unlock:
- **Default Home launcher role** (`HOME` + `DEFAULT` intent filters & `RoleManager.ROLE_HOME` prompt)
- **Double-tap Home to lock / turn off screen** (`ShamboLockService` using `GLOBAL_ACTION_LOCK_SCREEN`, Android 9+)
- **Phone max refresh rate (120Hz)** on supported displays (e.g. Samsung SM-A346E)
- **Real system info** (RAM, storage, battery health/temp, refresh rate, Android version, uptime)
- **Real installed apps scanning, original icons, icon packs & launching** (`QUERY_ALL_PACKAGES` + `PackageManager`)
- **Open Wi-Fi / Network settings** directly from Control Deck
- **Microphone & notification permissions** (`RECORD_AUDIO`, `POST_NOTIFICATIONS`)

### Windows PowerShell (from `C:\Users\User\Downloads\shambo`)
```powershell
git pull
npm run build
npx cap sync android
Copy-Item -Force .\android-overrides\AndroidManifest.xml .\android\app\src\main\AndroidManifest.xml
New-Item -ItemType Directory -Force .\android\app\src\main\java\com\aghielaan22\shambo | Out-Null
Copy-Item -Force .\android-overrides\MainActivity.java .\android\app\src\main\java\com\aghielaan22\shambo\MainActivity.java
Copy-Item -Force .\android-overrides\ShamboLockService.java .\android\app\src\main\java\com\aghielaan22\shambo\ShamboLockService.java
New-Item -ItemType Directory -Force .\android\app\src\main\res\xml | Out-Null
Copy-Item -Force .\android-overrides\shambo_accessibility_config.xml .\android\app\src\main\res\xml\shambo_accessibility_config.xml
```

Then rebuild and press **Play** in Android Studio (`C:\Users\User\Downloads\shambo\android`).
On your phone:
1. Open **SHAMBO → Omarchy Menu → Set as default home app**.
2. For double-tap screen off: open **Settings → Accessibility → Installed apps → SHAMBO Screen Lock** and turn it **On** (or double-tap Home once after updating and SHAMBO will open Accessibility Settings for you).
3. Tap the **Mic** icon once and allow **While using the app** when prompted.
