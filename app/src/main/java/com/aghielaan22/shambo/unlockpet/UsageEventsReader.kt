package com.aghielaan22.shambo.unlockpet

import android.app.AppOpsManager
import android.app.usage.UsageEvents
import android.app.usage.UsageStatsManager
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Process
import android.provider.Settings
import androidx.annotation.RequiresApi

/**
 * Reads unlock and screen on/off events from [UsageStatsManager].
 * Uses Usage Access only — no Accessibility Service and no internet permission.
 */
internal class UsageEventsReader(context: Context) {
    private val appContext = context.applicationContext
    private val usageStatsManager = appContext.getSystemService(UsageStatsManager::class.java)

    fun hasUsageAccess(): Boolean {
        val appOps = appContext.getSystemService(AppOpsManager::class.java) ?: return false
        val mode = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            appOps.unsafeCheckOpNoThrow(
                AppOpsManager.OPSTR_GET_USAGE_STATS,
                Process.myUid(),
                appContext.packageName
            )
        } else {
            @Suppress("DEPRECATION")
            appOps.checkOpNoThrow(
                AppOpsManager.OPSTR_GET_USAGE_STATS,
                Process.myUid(),
                appContext.packageName
            )
        }
        return mode == AppOpsManager.MODE_ALLOWED
    }

    fun usageAccessSettingsIntent(): Intent {
        val specific = Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS).apply {
            data = Uri.fromParts("package", appContext.packageName, null)
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        return if (specific.resolveActivity(appContext.packageManager) != null) {
            specific
        } else {
            Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
        }
    }

    /**
     * Queries only KEYGUARD_HIDDEN, SCREEN_INTERACTIVE, and SCREEN_NON_INTERACTIVE events
     * between [startMs] and [endMs]. Requires API 28+.
     */
    @RequiresApi(Build.VERSION_CODES.P)
    fun readEvents(startMs: Long, endMs: Long): List<PhoneEvent> {
        val manager = usageStatsManager ?: return emptyList()
        if (!hasUsageAccess() || endMs <= startMs) return emptyList()

        val queried = try {
            manager.queryEvents(startMs, endMs)
        } catch (_: SecurityException) {
            return emptyList()
        } ?: return emptyList()

        val result = mutableListOf<PhoneEvent>()
        val event = UsageEvents.Event()
        while (queried.hasNextEvent()) {
            queried.getNextEvent(event)
            val mappedType = when (event.eventType) {
                UsageEvents.Event.KEYGUARD_HIDDEN -> PhoneEventType.KEYGUARD_HIDDEN
                UsageEvents.Event.SCREEN_INTERACTIVE -> PhoneEventType.SCREEN_INTERACTIVE
                UsageEvents.Event.SCREEN_NON_INTERACTIVE -> PhoneEventType.SCREEN_NON_INTERACTIVE
                else -> null
            } ?: continue
            result.add(PhoneEvent(timestampMs = event.timeStamp, type = mappedType))
        }
        return result
    }
}
