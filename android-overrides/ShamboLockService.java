package com.aghielaan22.shambo;

import android.accessibilityservice.AccessibilityService;
import android.os.Build;
import android.view.accessibility.AccessibilityEvent;

/**
 * Minimal AccessibilityService used strictly when the user double-taps the SHAMBO home screen
 * to turn off / lock the screen via GLOBAL_ACTION_LOCK_SCREEN (Android 9 / API 28+).
 * It does not read screen content or collect any user data.
 */
public class ShamboLockService extends AccessibilityService {
    private static volatile ShamboLockService instance;

    public static ShamboLockService getInstance() {
        return instance;
    }

    @Override
    protected void onServiceConnected() {
        super.onServiceConnected();
        instance = this;
    }

    @Override
    public void onAccessibilityEvent(AccessibilityEvent event) {
        // Intentionally unused: service only executes GLOBAL_ACTION_LOCK_SCREEN on request.
    }

    @Override
    public void onInterrupt() {
        // Nothing to interrupt.
    }

    @Override
    public void onDestroy() {
        if (instance == this) {
            instance = null;
        }
        super.onDestroy();
    }

    public boolean lockScreenNow() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            return performGlobalAction(GLOBAL_ACTION_LOCK_SCREEN);
        }
        return false;
    }
}
