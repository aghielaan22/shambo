# Applying SHAMBO Default Home Launcher Support

Capacitor generates a standard app `AndroidManifest.xml` without `HOME` / `DEFAULT` categories, which is why Android hides SHAMBO from **Settings → Apps → Choose default apps → Home app**.

After running `npx cap add android` and `npx cap sync android`, copy these two files into your generated `android/` project:

### Windows PowerShell (from the `SHAMBO` folder)
```powershell
Copy-Item -Force .\android-overrides\AndroidManifest.xml .\android\app\src\main\AndroidManifest.xml
Copy-Item -Force .\android-overrides\MainActivity.java .\android\app\src\main\java\com\aghielaan22\shambo\MainActivity.java
```

### Then rebuild & set as default
1. Open **`SHAMBO\android`** in Android Studio (`npx cap open android`).
2. Press **Play** to install on your phone.
3. On your phone, either:
   - Open **SHAMBO → Omarchy Menu → Set as default home app** (or **Settings → Android launcher packaging → Set as default home**), **or**
   - Go to **Settings → Apps → Choose default apps → Home app → SHAMBO**.

> **Note:** On Android 10+ (including Samsung One UI), `MainActivity.java` invokes the official `RoleManager.ROLE_HOME` system prompt and safely falls back to **Home app settings** if needed.
