package com.aghielaan22.shambo;

import android.Manifest;
import android.app.ActivityManager;
import android.app.role.RoleManager;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.content.res.Resources;
import android.content.res.XmlResourceParser;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.drawable.Drawable;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.net.Uri;
import android.os.BatteryManager;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.os.StatFs;
import android.os.SystemClock;
import android.provider.Settings;
import android.util.Base64;
import android.util.DisplayMetrics;
import android.util.LruCache;
import android.view.Display;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.WebView;
import androidx.activity.OnBackPressedCallback;
import androidx.core.app.ActivityCompat;
import androidx.core.app.NotificationManagerCompat;
import androidx.core.content.ContextCompat;
import androidx.core.view.WindowCompat;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebChromeClient;
import java.io.ByteArrayOutputStream;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.json.JSONArray;
import org.json.JSONObject;
import org.xmlpull.v1.XmlPullParser;

public class MainActivity extends BridgeActivity {
    private static final int BRIDGE_VERSION = 4;
    private static final int REQUEST_CODE_ROLE_HOME = 4107;
    private static final int REQUEST_CODE_RECORD_AUDIO = 4108;
    private static final int REQUEST_CODE_POST_NOTIFICATIONS = 4109;

    private PermissionRequest pendingWebPermission;
    private String pendingSharedText;
    private final LruCache<String, String> iconCache = new LruCache<>(180);
    private final Map<String, Map<String, String>> iconPackMaps = new HashMap<>();

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        applyHighestRefreshRate();
        captureSharedIntent(getIntent());

        if (getBridge() != null && getBridge().getWebView() != null) {
            WebView webView = getBridge().getWebView();
            webView.addJavascriptInterface(new ShamboNativeBridge(), "ShamboAndroid");

            // IMPORTANT: Extend BridgeWebChromeClient (NOT raw WebChromeClient) so Capacitor's
            // file chooser (<input type="file"> for wallpapers, Lumen photos, and backups) keeps working.
            webView.setWebChromeClient(new BridgeWebChromeClient(getBridge()) {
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
                            super.onPermissionRequest(request);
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
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        captureSharedIntent(intent);
    }

    @Override
    public void onResume() {
        super.onResume();
        applyHighestRefreshRate();
    }

    private void captureSharedIntent(Intent intent) {
        if (intent == null) return;
        String action = intent.getAction();
        String type = intent.getType();
        if (Intent.ACTION_SEND.equals(action) && type != null && type.startsWith("text/")) {
            String subject = intent.getStringExtra(Intent.EXTRA_SUBJECT);
            String text = intent.getStringExtra(Intent.EXTRA_TEXT);
            StringBuilder sb = new StringBuilder();
            if (subject != null && !subject.trim().isEmpty()) {
                sb.append(subject.trim());
            }
            if (text != null && !text.trim().isEmpty()) {
                if (sb.length() > 0) sb.append("\n");
                sb.append(text.trim());
            }
            if (sb.length() > 0) {
                pendingSharedText = sb.toString();
            }
        }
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

    private boolean hasNotificationPermissionInternal() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            boolean runtime = ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS)
                    == PackageManager.PERMISSION_GRANTED;
            return runtime && NotificationManagerCompat.from(this).areNotificationsEnabled();
        }
        return NotificationManagerCompat.from(this).areNotificationsEnabled();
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

    private void launchNotificationSettings() {
        try {
            Intent intent = new Intent();
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                intent.setAction(Settings.ACTION_APP_NOTIFICATION_SETTINGS);
                intent.putExtra(Settings.EXTRA_APP_PACKAGE, getPackageName());
            } else {
                intent.setAction(Settings.ACTION_APPLICATION_DETAILS_SETTINGS);
                intent.setData(Uri.fromParts("package", getPackageName(), null));
            }
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            startActivity(intent);
        } catch (Exception ignored) {
            // Ignore
        }
    }

    private void launchNetworkSettings() {
        String[] actions = new String[]{
            Settings.ACTION_WIFI_SETTINGS,
            Settings.ACTION_WIRELESS_SETTINGS,
            Settings.ACTION_NETWORK_OPERATOR_SETTINGS,
            Settings.ACTION_SETTINGS
        };
        for (String action : actions) {
            try {
                Intent intent = new Intent(action);
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                startActivity(intent);
                return;
            } catch (Exception ignored) {
                // Try next fallback
            }
        }
    }

    private void launchAccessibilitySettings() {
        try {
            Intent intent = new Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS);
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

    private boolean isLockServiceEnabledInternal() {
        if (ShamboLockService.getInstance() != null) return true;
        try {
            String enabled = Settings.Secure.getString(
                getContentResolver(),
                Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES
            );
            if (enabled == null || enabled.isEmpty()) return false;
            return enabled.contains(getPackageName() + "/" + ShamboLockService.class.getName())
                || enabled.contains(getPackageName() + "/.ShamboLockService");
        } catch (Exception ignored) {
            return false;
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

    private String drawableToDataUrl(Drawable drawable, int sizePx) {
        if (drawable == null) return "";
        try {
            Bitmap bitmap = Bitmap.createBitmap(sizePx, sizePx, Bitmap.Config.ARGB_8888);
            Canvas canvas = new Canvas(bitmap);
            drawable.setBounds(0, 0, sizePx, sizePx);
            drawable.draw(canvas);
            ByteArrayOutputStream baos = new ByteArrayOutputStream();
            bitmap.compress(Bitmap.CompressFormat.PNG, 90, baos);
            String encoded = Base64.encodeToString(baos.toByteArray(), Base64.NO_WRAP);
            bitmap.recycle();
            return "data:image/png;base64," + encoded;
        } catch (Exception e) {
            return "";
        }
    }

    private Map<String, String> loadIconPackMap(String packPkg) {
        Map<String, String> cached = iconPackMaps.get(packPkg);
        if (cached != null) return cached;
        Map<String, String> map = new HashMap<>();
        try {
            PackageManager pm = getPackageManager();
            Resources res = pm.getResourcesForApplication(packPkg);
            int xmlId = res.getIdentifier("appfilter", "xml", packPkg);
            XmlPullParser parser = null;
            if (xmlId != 0) {
                XmlResourceParser xrp = res.getXml(xmlId);
                parser = xrp;
            }
            if (parser != null) {
                int eventType = parser.getEventType();
                while (eventType != XmlPullParser.END_DOCUMENT) {
                    if (eventType == XmlPullParser.START_TAG && "item".equals(parser.getName())) {
                        String component = parser.getAttributeValue(null, "component");
                        String drawableName = parser.getAttributeValue(null, "drawable");
                        if (component != null && drawableName != null && component.startsWith("ComponentInfo{")) {
                            String inner = component.substring("ComponentInfo{".length());
                            int slash = inner.indexOf('/');
                            if (slash > 0) {
                                String pkg = inner.substring(0, slash);
                                if (!map.containsKey(pkg)) {
                                    map.put(pkg, drawableName);
                                }
                            }
                            map.put(inner.replace("}", ""), drawableName);
                        }
                    }
                    eventType = parser.next();
                }
            }
        } catch (Exception ignored) {
            // Return partial/empty map safely
        }
        iconPackMaps.put(packPkg, map);
        return map;
    }

    private final class ShamboNativeBridge {
        @JavascriptInterface
        public boolean isAvailable() {
            return true;
        }

        @JavascriptInterface
        public int getBridgeVersion() {
            return BRIDGE_VERSION;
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
        public boolean hasNotificationPermission() {
            return hasNotificationPermissionInternal();
        }

        @JavascriptInterface
        public void requestNotificationPermission() {
            runOnUiThread(() -> {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU
                        && ContextCompat.checkSelfPermission(MainActivity.this, Manifest.permission.POST_NOTIFICATIONS)
                        != PackageManager.PERMISSION_GRANTED) {
                    ActivityCompat.requestPermissions(
                        MainActivity.this,
                        new String[]{Manifest.permission.POST_NOTIFICATIONS},
                        REQUEST_CODE_POST_NOTIFICATIONS
                    );
                } else {
                    launchNotificationSettings();
                }
            });
        }

        @JavascriptInterface
        public void openNotificationSettings() {
            runOnUiThread(MainActivity.this::launchNotificationSettings);
        }

        @JavascriptInterface
        public void openNetworkSettings() {
            runOnUiThread(MainActivity.this::launchNetworkSettings);
        }

        @JavascriptInterface
        public boolean isLockServiceEnabled() {
            return isLockServiceEnabledInternal();
        }

        @JavascriptInterface
        public void openAccessibilitySettings() {
            runOnUiThread(MainActivity.this::launchAccessibilitySettings);
        }

        @JavascriptInterface
        public String lockScreen() {
            ShamboLockService svc = ShamboLockService.getInstance();
            if (svc != null && svc.lockScreenNow()) {
                return "locked";
            }
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.P) {
                return "unsupported";
            }
            return "needs_permission";
        }

        @JavascriptInterface
        public boolean shareText(String title, String text, String url) {
            try {
                StringBuilder body = new StringBuilder();
                if (text != null && !text.trim().isEmpty()) body.append(text.trim());
                if (url != null && !url.trim().isEmpty()) {
                    if (body.length() > 0) body.append("\n");
                    body.append(url.trim());
                }
                Intent send = new Intent(Intent.ACTION_SEND);
                send.setType("text/plain");
                if (title != null && !title.trim().isEmpty()) {
                    send.putExtra(Intent.EXTRA_SUBJECT, title.trim());
                }
                send.putExtra(Intent.EXTRA_TEXT, body.toString());
                Intent chooser = Intent.createChooser(send, title != null && !title.isEmpty() ? title : "Share");
                chooser.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                startActivity(chooser);
                return true;
            } catch (Exception e) {
                return false;
            }
        }

        @JavascriptInterface
        public String consumePendingSharedText() {
            String out = pendingSharedText;
            pendingSharedText = null;
            return out != null ? out : "";
        }

        @JavascriptInterface
        public boolean openExternalUrl(String url) {
            if (url == null || url.trim().isEmpty()) return false;
            try {
                Intent view = new Intent(Intent.ACTION_VIEW, Uri.parse(url.trim()));
                view.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                startActivity(view);
                return true;
            } catch (Exception e) {
                return false;
            }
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
                obj.put("notifGranted", hasNotificationPermissionInternal());
                obj.put("bridgeVersion", BRIDGE_VERSION);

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

                ActivityManager am = (ActivityManager) getSystemService(Context.ACTIVITY_SERVICE);
                if (am != null) {
                    ActivityManager.MemoryInfo mi = new ActivityManager.MemoryInfo();
                    am.getMemoryInfo(mi);
                    obj.put("ramTotalBytes", mi.totalMem);
                    obj.put("ramAvailBytes", mi.availMem);
                    obj.put("ramLow", mi.lowMemory);
                }

                StatFs stat = new StatFs(Environment.getDataDirectory().getPath());
                obj.put("storageTotalBytes", stat.getTotalBytes());
                obj.put("storageAvailBytes", stat.getAvailableBytes());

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
        public String getAppIcon(String packageName) {
            if (packageName == null || packageName.trim().isEmpty()) return "";
            String key = "sys:" + packageName.trim();
            String cached = iconCache.get(key);
            if (cached != null) return cached;
            try {
                Drawable d = getPackageManager().getApplicationIcon(packageName.trim());
                String dataUrl = drawableToDataUrl(d, 96);
                if (!dataUrl.isEmpty()) iconCache.put(key, dataUrl);
                return dataUrl;
            } catch (Exception e) {
                return "";
            }
        }

        @JavascriptInterface
        public String getIconPacksJson() {
            JSONArray arr = new JSONArray();
            String[] actions = new String[]{
                "org.adw.launcher.THEMES",
                "com.novalauncher.THEME",
                "com.anddoes.launcher.THEME",
                "com.teslacoilsw.launcher.THEME",
                "com.gau.go.launcherex.theme",
                "app.lawnchair.icons.THEMED_ICON"
            };
            try {
                PackageManager pm = getPackageManager();
                Set<String> seen = new HashSet<>();
                List<JSONObject> list = new ArrayList<>();
                for (String action : actions) {
                    Intent intent = new Intent(action);
                    List<ResolveInfo> resolved = pm.queryIntentActivities(intent, 0);
                    for (ResolveInfo ri : resolved) {
                        if (ri.activityInfo == null) continue;
                        String pkg = ri.activityInfo.packageName;
                        if (pkg == null || seen.contains(pkg)) continue;
                        seen.add(pkg);
                        CharSequence labelCs = ri.loadLabel(pm);
                        String label = labelCs != null ? labelCs.toString().trim() : pkg;
                        JSONObject item = new JSONObject();
                        item.put("packageName", pkg);
                        item.put("label", label.isEmpty() ? pkg : label);
                        list.add(item);
                    }
                }
                Collections.sort(list, Comparator.comparing(o -> o.optString("label", "").toLowerCase()));
                for (JSONObject item : list) arr.put(item);
            } catch (Exception ignored) {
                // Return empty safely
            }
            return arr.toString();
        }

        @JavascriptInterface
        public String getAppIconFromPack(String packPackageName, String appPackageName) {
            if (packPackageName == null || packPackageName.trim().isEmpty()) {
                return getAppIcon(appPackageName);
            }
            if (appPackageName == null || appPackageName.trim().isEmpty()) return "";
            String packPkg = packPackageName.trim();
            String appPkg = appPackageName.trim();
            String key = "pack:" + packPkg + ":" + appPkg;
            String cached = iconCache.get(key);
            if (cached != null) return cached;

            try {
                Map<String, String> map = loadIconPackMap(packPkg);
                String drawableName = map.get(appPkg);
                if (drawableName != null && !drawableName.isEmpty()) {
                    Resources res = getPackageManager().getResourcesForApplication(packPkg);
                    int resId = res.getIdentifier(drawableName, "drawable", packPkg);
                    if (resId == 0) resId = res.getIdentifier(drawableName, "mipmap", packPkg);
                    if (resId != 0) {
                        Drawable d = res.getDrawable(resId, null);
                        String dataUrl = drawableToDataUrl(d, 96);
                        if (!dataUrl.isEmpty()) {
                            iconCache.put(key, dataUrl);
                            return dataUrl;
                        }
                    }
                }
            } catch (Exception ignored) {
                // Fall back to original icon
            }
            return getAppIcon(appPkg);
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
