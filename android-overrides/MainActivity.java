package com.aghielaan22.shambo;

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

        // Edge-to-edge layout behind system status/navigation bars
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);

        // Expose a minimal bridge so SHAMBO UI can open Android's Default Home chooser
        if (getBridge() != null && getBridge().getWebView() != null) {
            WebView webView = getBridge().getWebView();
            webView.addJavascriptInterface(new ShamboHomeBridge(), "ShamboAndroid");
        }

        // Prevent Back from exiting SHAMBO when used as the home screen launcher
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (getBridge() != null && getBridge().getWebView().canGoBack()) {
                    getBridge().getWebView().goBack();
                }
                // Intentionally ignore when at home root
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
