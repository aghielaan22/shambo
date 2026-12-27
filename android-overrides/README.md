# Applying SHAMBO Android Launcher Support (v1.0+)

These two files unlock:
- **Default Home launcher role** (`HOME` + `DEFAULT` intent filters & `RoleManager.ROLE_HOME` prompt)
- **Phone max refresh rate (120Hz)** on supported displays (e.g. Samsung SM-A346E)
- **Real system info** (RAM, storage, battery health/temp, refresh rate, Android version, uptime)
- **Real installed apps scanning & launching** (`QUERY_ALL_PACKAGES` + `PackageManager`)
- **Microphone permission for voice input** (`RECORD_AUDIO` + WebView audio capture grant)

### Windows PowerShell (from `C:\Users\User\Downloads\shambo`)
```powershell
git pull
npm run build
npx cap sync android
Copy-Item -Force .\android-overrides\AndroidManifest.xml .\android\app\src\main\AndroidManifest.xml
New-Item -ItemType Directory -Force .\android\app\src\main\java\com\aghielaan22\shambo | Out-Null
Copy-Item -Force .\android-overrides\MainActivity.java .\android\app\src\main\java\com\aghielaan22\shambo\MainActivity.java
```

Then rebuild and press **Play** in Android Studio (`shambo\android`).
On your phone:
1. Open **SHAMBO → Omarchy Menu → Set as default home app** (or Settings → Apps → Choose default apps → Home app → SHAMBO).
2. Tap the **Mic** icon once and allow **While using the app** when Android prompts for microphone access.
