import { AppearancePreset, AutomationRule, EssayEntry, SyncedDevice } from '../types';

export function createDefaultAutomations(): AutomationRule[] {
  return [
    {
      id: 'auto-morning',
      name: 'Morning Clarity',
      description: 'Warm matte paper desk for calm planning before noon.',
      enabled: false,
      startHour: 6,
      endHour: 11,
      preset: AppearancePreset.QUIET_PAPER,
      quietDigest: false,
    },
    {
      id: 'auto-focus',
      name: 'Deep Study',
      description: 'Monochrome blueprint grid with quiet notification digest.',
      enabled: false,
      startHour: 11,
      endHour: 17,
      preset: AppearancePreset.BLUEPRINT,
      quietDigest: true,
      focusMinutes: 25,
    },
    {
      id: 'auto-gym',
      name: 'Evening Iron',
      description: 'Crisp high-contrast night rice ready for GymMane sessions.',
      enabled: false,
      startHour: 17,
      endHour: 21,
      preset: AppearancePreset.NIGHT_RICE,
      quietDigest: true,
    },
    {
      id: 'auto-night',
      name: 'Wind Down',
      description: 'Low-glare phosphor terminal for late-night reading.',
      enabled: false,
      startHour: 21,
      endHour: 6,
      preset: AppearancePreset.PHOSPHOR,
      quietDigest: true,
    },
  ];
}

export function isHourInWindow(hour: number, start: number, end: number): boolean {
  if (start === end) return false;
  if (start < end) return hour >= start && hour < end;
  return hour >= start || hour < end;
}

export function findActiveAutomation(rules: AutomationRule[], date = new Date()): AutomationRule | null {
  const hour = date.getHours();
  return rules.find((r) => r.enabled && isHourInWindow(hour, r.startHour, r.endHour)) ?? null;
}

export function createDefaultDevices(): SyncedDevice[] {
  return [
    {
      id: 'dev-omarchy-laptop',
      name: 'Omarchy Laptop',
      platform: 'Omarchy Linux',
      lastSyncedAt: Date.now() - 42 * 60_000,
      connected: true,
      flags: {
        theme: true,
        widgets: true,
        workspaces: true,
        gym: false,
        lumenMeta: false,
        automations: true,
      },
    },
    {
      id: 'dev-android-pocket',
      name: 'Pocket Phone',
      platform: 'Android',
      lastSyncedAt: Date.now() - 4 * 3600_000,
      connected: true,
      flags: {
        theme: true,
        widgets: true,
        workspaces: true,
        gym: true,
        lumenMeta: true,
        automations: true,
      },
    },
  ];
}

export function createDefaultEssays(): EssayEntry[] {
  const now = Date.now();
  return [
    {
      id: 'ess-impasto',
      title: 'Van Gogh painted the air between stars',
      source: 'Art Notes',
      topic: 'art',
      excerpt: 'Thick directional brushstrokes turn invisible wind and night light into something you can almost touch.',
      body: 'Most painters treat the sky as a quiet flat backdrop. Van Gogh broke that rule with layered ridges of cobalt, ultramarine, and cadmium yellow that swirl like currents in a river. Every short stroke records the exact pressure and angle of his hand—so standing before the canvas feels less like looking at a night scene and more like feeling the breeze move across the field.',
      readMinutes: 2,
      savedAt: now - 3600_000,
    },
    {
      id: 'ess-silence-music',
      title: 'The note you decide to leave out',
      source: 'Sound Study',
      topic: 'music',
      excerpt: 'Great arrangements breathe because rest gives every chord room to echo in the listener’s head.',
      body: 'When Miles Davis pared back the harmonies in Kind of Blue, he proved restraint can carry more tension than speed. A single held trumpet tone over two quiet bars forces you to lean forward. The same rule shapes playlists, rooms, and interfaces: space is not empty—it is the acoustic chamber that makes what remains feel unmistakable.',
      readMinutes: 2,
      savedAt: now - 7200_000,
    },
    {
      id: 'ess-local',
      title: 'Own your archive locally',
      source: 'Tech & Craft',
      topic: 'tech',
      excerpt: 'Encrypted files, offline databases, and readable JSON quietly outlast trendy cloud apps.',
      body: 'When your workouts, photos, notes, and receipts live locally on your device—and export cleanly as open CSV, JSON, or passphrase-sealed AES-256 bundles—you keep full custody of years of personal history. Even when you enable cloud sync across your own devices, treating local files as the source of truth keeps everything fast, private, and durable.',
      readMinutes: 3,
      savedAt: now - 14_400_000,
    },
    {
      id: 'ess-basquiat',
      title: 'Basquiat and the poetry of crossing out',
      source: 'Art Notes',
      topic: 'art',
      excerpt: 'Leaving a scratched-out line visible turns revision into rhythm and invites the eye to read twice.',
      body: 'Jean-Michel Basquiat famously said he crossed out words so you would see them more clearly. On matte dark canvas, his raw oil-pastel crowns, anatomical sketches, and bursts of ochre and vermilion read like jazz transcribed visually—urgent, layered, unpolished, and unapologetically alive.',
      readMinutes: 2,
      savedAt: now - 28_800_000,
    },
    {
      id: 'ess-tape-loops',
      title: 'Why gentle imperfection warms digital audio',
      source: 'Sound Study',
      topic: 'music',
      excerpt: 'Slight pitch drift, room air, and analog hiss turn sterile loops into living atmosphere.',
      body: 'From Brian Eno’s ambient tape loops at airports to worn vinyl crackle behind modern beats, our ears bond to subtle unpredictability. A perfectly quantized track grabs attention for a second; a track that drifts by a few milliseconds invites you to stay inside it for an hour.',
      readMinutes: 2,
      savedAt: now - 43_200_000,
    },
    {
      id: 'ess-calm',
      title: 'A home screen should read like a page',
      source: 'Tech & Craft',
      topic: 'tech',
      excerpt: 'Trade glowing badges for calm tiles that tell you what matters without asking for a tap.',
      body: 'Every bright dot on an icon grid competes for a split second of attention. When your launcher presents clear typography, quiet surfaces, and one intentional task per tile, picking up your phone stops feeling like stepping into a hallway of billboards.',
      readMinutes: 2,
      savedAt: now - 86_400_000,
    },
    {
      id: 'ess-monet',
      title: 'Painting the same pond forty times',
      source: 'Art Notes',
      topic: 'art',
      excerpt: 'Monet never painted water lilies twice—he painted light moving across a single quiet habit.',
      body: 'At Giverny, Claude Monet returned to the same bridge and reflections across mornings, fog, and late dusk. Repetition stopped feeling repetitive the moment he stopped painting objects and started paying attention to change. A daily practice works the same way: small shifts in light only show up when you stay put long enough to notice.',
      readMinutes: 2,
      savedAt: now - 129_600_000,
    },
    {
      id: 'ess-tiling',
      title: 'One window per thought',
      source: 'Tech & Craft',
      topic: 'tech',
      excerpt: 'Why keyboard-first workspaces and clean edges reduce mental friction.',
      body: 'A tiling workspace succeeds because every square pixel has a job. Grouping apps into explicit workspaces and pages lets you close one chapter of your day cleanly before opening the next—whether that is training, deep study, listening, or logging receipts.',
      readMinutes: 2,
      savedAt: now - 172_800_000,
    },
    {
      id: 'ess-listening',
      title: 'Deep listening as a daily reset',
      source: 'Sound Study',
      topic: 'music',
      excerpt: 'Ten minutes with one full track—no skips, no scrolling—sharpens focus better than a feed.',
      body: 'Treat an album side like a short walk. Put the phone face down, pick a piece of music recorded with real air around the instruments, and follow just one detail from start to finish—the bassline, the brushwork on the snare, or the decay of the piano pedal.',
      readMinutes: 2,
      savedAt: now - 259_200_000,
    },
  ];
}

export function getCapacitorConfigJson(): string {
  return JSON.stringify(
    {
      appId: 'com.aghielaan22.shambo',
      appName: 'SHAMBO',
      webDir: 'dist',
      server: {
        androidScheme: 'https',
      },
      android: {
        allowMixedContent: false,
        captureInput: true,
        webContentsDebuggingEnabled: false,
      },
      plugins: {
        SplashScreen: {
          launchAutoHide: true,
          backgroundColor: '#1A1B26',
        },
        StatusBar: {
          style: 'DARK',
          backgroundColor: '#1A1B26',
        },
      },
    },
    null,
    2
  );
}

export function getAndroidHomeManifestSnippet(): string {
  return `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">

    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />
    <uses-permission android:name="android.permission.QUERY_ALL_PACKAGES" />
    <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />
    <uses-permission android:name="android.permission.RECORD_AUDIO" />
    <uses-permission android:name="android.permission.MODIFY_AUDIO_SETTINGS" />

    <application
        android:allowBackup="true"
        android:hardwareAccelerated="true"
        android:icon="@mipmap/ic_launcher"
        android:label="@string/app_name"
        android:roundIcon="@mipmap/ic_launcher_round"
        android:supportsRtl="true"
        android:theme="@style/AppTheme">

        <activity
            android:name=".MainActivity"
            android:configChanges="orientation|keyboardHidden|keyboard|screenSize|locale|smallestScreenSize|screenLayout|uiMode|navigation"
            android:label="@string/title_activity_main"
            android:theme="@style/AppTheme.NoActionBarLaunch"
            android:launchMode="singleTask"
            android:clearTaskOnLaunch="true"
            android:stateNotNeeded="true"
            android:exported="true"
            android:windowSoftInputMode="adjustResize">

            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>

            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.HOME" />
                <category android:name="android.intent.category.DEFAULT" />
            </intent-filter>

            <intent-filter>
                <action android:name="android.intent.action.SEND" />
                <category android:name="android.intent.category.DEFAULT" />
                <data android:mimeType="text/plain" />
            </intent-filter>

        </activity>

        <provider
            android:name="androidx.core.content.FileProvider"
            android:authorities="\${applicationId}.fileprovider"
            android:exported="false"
            android:grantUriPermissions="true">
            <meta-data
                android:name="android.support.FILE_PROVIDER_PATHS"
                android:resource="@xml/file_paths" />
        </provider>

    </application>
</manifest>`;
}

export function getAndroidMainActivitySnippet(): string {
  return `package com.aghielaan22.shambo;

import android.app.role.RoleManager;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.os.Build;
import android.os.Bundle;
import android.provider.Settings;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import androidx.activity.OnBackPressedCallback;
import androidx.core.view.WindowCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    private static final int REQUEST_CODE_ROLE_HOME = 4107;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);

        if (getBridge() != null && getBridge().getWebView() != null) {
            WebView webView = getBridge().getWebView();
            webView.addJavascriptInterface(new ShamboHomeBridge(), "ShamboAndroid");
        }

        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (getBridge() != null && getBridge().getWebView().canGoBack()) {
                    getBridge().getWebView().goBack();
                }
            }
        });
    }

    private boolean checkIsDefaultLauncher() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            RoleManager roleManager = getSystemService(RoleManager.class);
            if (roleManager != null && roleManager.isRoleAvailable(RoleManager.ROLE_HOME)) {
                return roleManager.isRoleHeld(RoleManager.ROLE_HOME);
            }
        }
        Intent intent = new Intent(Intent.ACTION_MAIN);
        intent.addCategory(Intent.CATEGORY_HOME);
        ResolveInfo info = getPackageManager().resolveActivity(intent, PackageManager.MATCH_DEFAULT_ONLY);
        return info != null && info.activityInfo != null && getPackageName().equals(info.activityInfo.packageName);
    }

    private void launchHomeSettings() {
        try {
            Intent intent = new Intent(Settings.ACTION_HOME_SETTINGS);
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            startActivity(intent);
        } catch (Exception ignored) {
            try {
                Intent fallback = new Intent(Settings.ACTION_SETTINGS);
                fallback.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                startActivity(fallback);
            } catch (Exception ignoredAgain) {
                // No settings handler available
            }
        }
    }

    private final class ShamboHomeBridge {
        @JavascriptInterface
        public boolean isAvailable() {
            return true;
        }

        @JavascriptInterface
        public boolean isDefaultLauncher() {
            return checkIsDefaultLauncher();
        }

        @JavascriptInterface
        public String requestDefaultLauncher() {
            if (checkIsDefaultLauncher()) {
                return "already_default";
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                RoleManager roleManager = getSystemService(RoleManager.class);
                if (roleManager != null && roleManager.isRoleAvailable(RoleManager.ROLE_HOME)) {
                    runOnUiThread(() -> {
                        try {
                            Intent roleIntent = roleManager.createRequestRoleIntent(RoleManager.ROLE_HOME);
                            startActivityForResult(roleIntent, REQUEST_CODE_ROLE_HOME);
                        } catch (Exception e) {
                            launchHomeSettings();
                        }
                    });
                    return "prompted";
                }
            }
            runOnUiThread(MainActivity.this::launchHomeSettings);
            return "settings";
        }

        @JavascriptInterface
        public void openHomeSettings() {
            runOnUiThread(MainActivity.this::launchHomeSettings);
        }
    }
}
`;
}

export function getAndroidBuildScript(): string {
  return `#!/usr/bin/env bash
set -euo pipefail

# SHAMBO v1.0.0 (versionCode 8) -> Android Home Launcher APK quickstart
npm install
npm run build

# Install Capacitor once (safe if already added)
npm install @capacitor/core @capacitor/android
npm install -D @capacitor/cli

# Copy capacitor.config.json next to package.json before running:
if [ ! -d "android" ]; then
  npx cap add android
fi

npx cap sync android

# Apply Default Home Launcher overrides automatically if present
if [ -f "android-overrides/AndroidManifest.xml" ]; then
  cp android-overrides/AndroidManifest.xml android/app/src/main/AndroidManifest.xml
fi
if [ -f "android-overrides/MainActivity.java" ]; then
  mkdir -p android/app/src/main/java/com/aghielaan22/shambo
  cp android-overrides/MainActivity.java android/app/src/main/java/com/aghielaan22/shambo/MainActivity.java
fi

echo "Next steps:"
echo "  1. Set versionCode = 8 and versionName = \"1.0.0\" in android/app/build.gradle(.kts)"
echo "  2. Run: npx cap open android  (then press Play or Build -> Signed Bundle / APK)"
echo "  3. In SHAMBO on your phone, tap Set as default home (or Settings -> Default apps -> Home app)"
`;
}

export function downloadTextFile(content: string, filename: string, mime = 'text/plain'): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
