package com.aghielaan22.shambo.apps

import android.content.ActivityNotFoundException
import android.content.ComponentName
import android.content.Context
import android.content.pm.LauncherApps
import android.content.pm.ShortcutInfo
import android.os.Process
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

internal data class PublishedShortcut(val packageName: String, val id: String, val label: String)

internal sealed interface ShortcutList {
    data object Loading : ShortcutList
    data object HomeRequired : ShortcutList
    data object Unavailable : ShortcutList
    data class Available(val shortcuts: List<PublishedShortcut>) : ShortcutList
}

internal class AppShortcuts(context: Context) {
    private val launcher = context.getSystemService(LauncherApps::class.java)
    private val profile = Process.myUserHandle()

    suspend fun load(app: LauncherApp): ShortcutList = withContext(Dispatchers.IO) {
        val service = launcher ?: return@withContext ShortcutList.Unavailable
        try {
            if (!service.hasShortcutHostPermission()) return@withContext ShortcutList.HomeRequired
            val query = LauncherApps.ShortcutQuery()
                .setPackage(app.packageName)
                .setQueryFlags(
                    LauncherApps.ShortcutQuery.FLAG_MATCH_DYNAMIC or LauncherApps.ShortcutQuery.FLAG_MATCH_MANIFEST
                )
            val activity = ComponentName(app.packageName, app.activityName)
            val shortcuts = service.getShortcuts(query, profile).orEmpty()
                .filter { it.isEnabled && (it.activity == null || it.activity == activity) }
                .sortedBy(ShortcutInfo::getRank)
                .map { PublishedShortcut(app.packageName, it.id, it.shortLabel?.toString().orEmpty().ifBlank { app.label }) }
            ShortcutList.Available(shortcuts)
        } catch (_: SecurityException) {
            ShortcutList.HomeRequired
        } catch (_: RuntimeException) {
            ShortcutList.Unavailable
        }
    }

    fun open(shortcut: PublishedShortcut): AppLaunchResult {
        val service = launcher ?: return AppLaunchResult.UNAVAILABLE
        return try {
            service.startShortcut(shortcut.packageName, shortcut.id, null, null, profile)
            AppLaunchResult.OPENED
        } catch (_: ActivityNotFoundException) {
            AppLaunchResult.UNAVAILABLE
        } catch (_: IllegalArgumentException) {
            AppLaunchResult.UNAVAILABLE
        } catch (_: SecurityException) {
            AppLaunchResult.BLOCKED
        } catch (_: RuntimeException) {
            AppLaunchResult.FAILED
        }
    }
}
