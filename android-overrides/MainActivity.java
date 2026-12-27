package com.aghielaan22.shambo;

import android.Manifest;
import android.app.ActivityManager;
import android.app.role.RoleManager;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.os.BatteryManager;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.os.StatFs;
import android.os.SystemClock;
import android.provider.Settings;
import android.util.DisplayMetrics;
import android.view.Display;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.WebChromeClient;
import android.webkit.WebView;
import androidx.activity.OnBackPressedCallback;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;
import androidx.core.view.WindowCompat;
import com.getcapacitor.BridgeActivity;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import org.json.JSONArray;
import org.json.JSONObject;

public class MainActivity extends BridgeActivity {
    private static final int REQUEST_CODE_ROLE_HOME = 4107;
    private static final int REQUEST_CODE_RECORD_AUDIO = 4108;
    private PermissionRequest pendingWebPermission;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        applyHighestRefreshRate();

        if (getBridge() != null && getBridge().getWebView() != null) {
            WebView webView = getBridge().getWebView();
            webView.addJavascriptInterface(new ShamboNativeBridge(), "ShamboAndroid");
            webView.setWebChromeClient(new WebChromeClient() {
                @Override
                public void onPermissionRequest(final PermissionRequest request) {
                    runOnUiThread(() -> {
                        boolean wantsAudio = false;
                        for (String res : request.getResources()) {
                            if (PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(res)) {
                                wantsAudio = true;
                            }
                        }
                        if (wantsAudio) {
                            if (hasMicPermissionInternal()) {
                                request.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE});
                            } else {
                                pendingWebPermission = request;
                                ActivityCompat.requestPermissions(
                                    MainActivity.this,
                                    new String[]{Manifest.permission.RECORD_AUDIO},
                                    REQUEST_CODE_RECORD_AUDIO
                                );
                            }
                        } else {
                            request.deny();
                        }
                    });
                }
            });
        }

        // Prevent Back from exiting SHAMBO when acting as the default home launcher
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (getBridge() != null && getBridge().getWebView().canGoBack()) {
                    getBridge().getWebView().goBack();
                }
            }
        });
    }

    @Override
    public void onResume() {
        super.onResume();
        applyHighestRefreshRate();
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == REQUEST_CODE_RECORD_AUDIO && pendingWebPermission != null) {
            boolean granted = grantResults.length > 0 && grantResults[0] == PackageManager.PERMISSION_GRANTED;
            if (granted) {
                pendingWebPermission.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE});
            } else {
                pendingWebPermission.deny();
            }
            pendingWebPermission = null;
        }
    }

    /** Request the phone's highest supported display refresh rate (e.g. 120Hz on Samsung SM-A346E). */
    private void applyHighestRefreshRate() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.M) return;
        try {
            Window window = getWindow();
            Display display = getDisplaySafe();
            if (window == null || display == null) return;
            Display.Mode current = display.getMode();
            Display.Mode[] modes = display.getSupportedModes();
            Display.Mode best = current;
            for (Display.Mode m : modes) {
                if (m.getPhysicalWidth() == current.getPhysicalWidth()
                        && m.getPhysicalHeight() == current.getPhysicalHeight()
                        && m.getRefreshRate() > best.getRefreshRate()) {
                    best = m;
                }
            }
            WindowManager.LayoutParams lp = window.getAttributes();
            lp.preferredDisplayModeId = best.getModeId();
            lp.preferredRefreshRate = best.getRefreshRate();
            window.setAttributes(lp);
        } catch (Exception ignored) {
            // Keep default mode if display API unavailable
        }
    }

    @SuppressWarnings("deprecation")
    private Display getDisplaySafe() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            Display d = getDisplay();
            if (d != null) return d;
        }
        WindowManager wm = (WindowManager) getSystemService(Context.WINDOW_SERVICE);
        return wm != null ? wm.getDefaultDisplay() : null;
    }

    private boolean hasMicPermissionInternal() {
        return ContextCompat.checkSelfPermission(this, Manifest.permission.RECORD_AUDIO)
                == PackageManager.PERMISSION_GRANTED;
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
                // Ignore
            }
        }
    }

    private String readNetworkType() {
        try {
            ConnectivityManager cm = (ConnectivityManager) getSystemService(Context.CONNECTIVITY_SERVICE);
            if (cm == null) return "Unknown";
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                Network active = cm.getActiveNetwork();
                if (active == null) return "Offline";
                NetworkCapabilities caps = cm.getNetworkCapabilities(active);
                if (caps == null) return "Offline";
                if (caps.hasTransport(NetworkCapabilities.TRANSPORT_WIFI)) return "Wi-Fi";
                if (caps.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR)) return "Mobile data";
                if (caps.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET)) return "Ethernet";
                if (caps.hasTransport(NetworkCapabilities.TRANSPORT_VPN)) return "VPN";
                return "Online";
            }
        } catch (Exception ignored) {
            // Fall through
        }
        return "Online";
    }

    private final class ShamboNativeBridge {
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

        @JavascriptInterface
        public boolean hasMicPermission() {
            return hasMicPermissionInternal();
        }

        @JavascriptInterface
        public void requestMicPermission() {
            runOnUiThread(() -> {
                if (!hasMicPermissionInternal()) {
                    ActivityCompat.requestPermissions(
                        MainActivity.this,
                        new String[]{Manifest.permission.RECORD_AUDIO},
                        REQUEST_CODE_RECORD_AUDIO
                    );
                }
            });
        }

        @JavascriptInterface
        public String getDeviceInfoJson() {
            JSONObject obj = new JSONObject();
            try {
                obj.put("manufacturer", Build.MANUFACTURER);
                obj.put("brand", Build.BRAND);
                obj.put("model", Build.MODEL);
                obj.put("device", Build.DEVICE);
                obj.put("androidVersion", Build.VERSION.RELEASE);
                obj.put("sdkInt", Build.VERSION.SDK_INT);
                obj.put("securityPatch", Build.VERSION.SDK_INT >= Build.VERSION_CODES.M ? Build.VERSION.SECURITY_PATCH : "");
                obj.put("cores", Runtime.getRuntime().availableProcessors());
                obj.put("abi", Build.SUPPORTED_ABIS.length > 0 ? Build.SUPPORTED_ABIS[0] : "");
                obj.put("uptimeMs", SystemClock.elapsedRealtime());
                obj.put("networkType", readNetworkType());
                obj.put("isDefaultLauncher", checkIsDefaultLauncher());
                obj.put("micGranted", hasMicPermissionInternal());

                // Screen & refresh rate
                Display display = getDisplaySafe();
                DisplayMetrics dm = getResources().getDisplayMetrics();
                obj.put("screenWidth", dm.widthPixels);
                obj.put("screenHeight", dm.heightPixels);
                obj.put("densityDpi", dm.densityDpi);
                if (display != null) {
                    obj.put("refreshRate", Math.round(display.getRefreshRate()));
                    float maxHz = display.getRefreshRate();
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                        for (Display.Mode m : display.getSupportedModes()) {
                            if (m.getRefreshRate() > maxHz) maxHz = m.getRefreshRate();
                        }
                    }
                    obj.put("maxRefreshRate", Math.round(maxHz));
                }

                // Real RAM
                ActivityManager am = (ActivityManager) getSystemService(Context.ACTIVITY_SERVICE);
                if (am != null) {
                    ActivityManager.MemoryInfo mi = new ActivityManager.MemoryInfo();
                    am.getMemoryInfo(mi);
                    obj.put("ramTotalBytes", mi.totalMem);
                    obj.put("ramAvailBytes", mi.availMem);
                    obj.put("ramLow", mi.lowMemory);
                }

                // Real internal storage
                StatFs stat = new StatFs(Environment.getDataDirectory().getPath());
                obj.put("storageTotalBytes", stat.getTotalBytes());
                obj.put("storageAvailBytes", stat.getAvailableBytes());

                // Real battery stats
                Intent bat = registerReceiver(null, new IntentFilter(Intent.ACTION_BATTERY_CHANGED));
                if (bat != null) {
                    int level = bat.getIntExtra(BatteryManager.EXTRA_LEVEL, -1);
                    int scale = bat.getIntExtra(BatteryManager.EXTRA_SCALE, 100);
                    int status = bat.getIntExtra(BatteryManager.EXTRA_STATUS, -1);
                    int plugged = bat.getIntExtra(BatteryManager.EXTRA_PLUGGED, 0);
                    int tempTenths = bat.getIntExtra(BatteryManager.EXTRA_TEMPERATURE, 0);
                    int health = bat.getIntExtra(BatteryManager.EXTRA_HEALTH, BatteryManager.BATTERY_HEALTH_UNKNOWN);
                    int pct = level >= 0 && scale > 0 ? Math.round((level * 100f) / scale) : -1;
                    boolean charging = status == BatteryManager.BATTERY_STATUS_CHARGING
                            || status == BatteryManager.BATTERY_STATUS_FULL;
                    obj.put("batteryPct", pct);
                    obj.put("batteryCharging", charging);
                    obj.put("batteryTempC", tempTenths / 10.0);
                    obj.put("batteryPlugged", plugged == BatteryManager.BATTERY_PLUGGED_AC ? "AC"
                            : plugged == BatteryManager.BATTERY_PLUGGED_USB ? "USB"
                            : plugged == BatteryManager.BATTERY_PLUGGED_WIRELESS ? "Wireless" : "Battery");
                    obj.put("batteryHealth", health == BatteryManager.BATTERY_HEALTH_GOOD ? "Good"
                            : health == BatteryManager.BATTERY_HEALTH_OVERHEAT ? "Overheat"
                            : health == BatteryManager.BATTERY_HEALTH_DEAD ? "Dead"
                            : health == BatteryManager.BATTERY_HEALTH_OVER_VOLTAGE ? "Over voltage" : "Unknown");
                }
            } catch (Exception ignored) {
                // Return partial info safely
            }
            return obj.toString();
        }

        @JavascriptInterface
        public String getInstalledAppsJson() {
            JSONArray arr = new JSONArray();
            try {
                PackageManager pm = getPackageManager();
                Intent mainIntent = new Intent(Intent.ACTION_MAIN, null);
                mainIntent.addCategory(Intent.CATEGORY_LAUNCHER);
                List<ResolveInfo> resolved = pm.queryIntentActivities(mainIntent, 0);
                String selfPkg = getPackageName();
                Set<String> seen = new HashSet<>();
                List<JSONObject> list = new ArrayList<>();

                for (ResolveInfo ri : resolved) {
                    if (ri.activityInfo == null) continue;
                    String pkg = ri.activityInfo.packageName;
                    if (pkg == null || pkg.equals(selfPkg) || seen.contains(pkg)) continue;
                    seen.add(pkg);
                    CharSequence labelCs = ri.loadLabel(pm);
                    String label = labelCs != null ? labelCs.toString().trim() : pkg;
                    if (label.isEmpty()) label = pkg;
                    JSONObject item = new JSONObject();
                    item.put("label", label);
                    item.put("packageName", pkg);
                    item.put("component", pkg + "/" + ri.activityInfo.name);
                    list.add(item);
                }

                Collections.sort(list, Comparator.comparing(o -> o.optString("label", "").toLowerCase()));
                for (JSONObject item : list) arr.put(item);
            } catch (Exception ignored) {
                // Return empty array on failure
            }
            return arr.toString();
        }

        @JavascriptInterface
        public boolean launchApp(String packageName) {
            if (packageName == null || packageName.trim().isEmpty()) return false;
            try {
                Intent launch = getPackageManager().getLaunchIntentForPackage(packageName.trim());
                if (launch == null) return false;
                launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                startActivity(launch);
                return true;
            } catch (Exception e) {
                return false;
            }
        }
    }
}
