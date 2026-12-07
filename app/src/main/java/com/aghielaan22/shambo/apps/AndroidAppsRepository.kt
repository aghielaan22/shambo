package com.aghielaan22.shambo.apps

import android.content.ActivityNotFoundException
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.pm.LauncherApps
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.Canvas
import android.os.Handler
import android.os.Looper
import android.os.UserHandle
import android.util.Log
import android.util.LruCache
import java.util.Locale
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.channels.awaitClose
import kotlinx.coroutines.ensureActive
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.callbackFlow
import kotlinx.coroutines.withContext

internal class AndroidAppsRepository(private val context: Context) {
    private val packageManager = context.packageManager
    private val icons = LruCache<String, Bitmap>(80)

    fun catalogChanges(): Flow<Unit> = callbackFlow {
        val service = context.getSystemService(LauncherApps::class.java)
        if (service == null) {
            close()
            return@callbackFlow
        }
        val callback = object : LauncherApps.Callback() {
            private fun changed() { trySend(Unit) }
            override fun onPackageAdded(packageName: String, user: UserHandle) = changed()
            override fun onPackageChanged(packageName: String, user: UserHandle) = changed()
            override fun onPackageRemoved(packageName: String, user: UserHandle) = changed()
            override fun onPackagesAvailable(packageNames: Array<out String>, user: UserHandle, replacing: Boolean) = changed()
            override fun onPackagesUnavailable(packageNames: Array<out String>, user: UserHandle, replacing: Boolean) = changed()
        }
        try {
            service.registerCallback(callback, Handler(Looper.getMainLooper()))
        } catch (error: RuntimeException) {
            Log.w(TAG, "App changes could not be monitored", error)
            close()
            return@callbackFlow
        }
        awaitClose { service.unregisterCallback(callback) }
    }

    suspend fun loadCatalog(): AppCatalog = withContext(Dispatchers.IO) {
        val intent = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER)
        try {
            val apps = packageManager.queryIntentActivities(intent, 0)
                .mapNotNull { resolved ->
                    ensureActive()
                    val activity = resolved.activityInfo ?: return@mapNotNull null
                    LauncherApp(
                        label = try {
                            resolved.loadLabel(packageManager).toString()
                        } catch (error: CancellationException) {
                            throw error
                        } catch (error: RuntimeException) {
                            Log.w(TAG, "Could not read label for ${activity.packageName}", error)
                            activity.packageName
                        },
                        packageName = activity.packageName,
                        activityName = activity.name
                    )
                }
                .distinctBy { it.component }
                .sortedBy { it.label.lowercase(Locale.getDefault()) }
            AppCatalog.Ready(apps)
        } catch (error: CancellationException) {
            throw error
        } catch (error: RuntimeException) {
            Log.w(TAG, "App catalog scan failed", error)
            AppCatalog.Failed
        }
    }

    suspend fun loadIcon(app: LauncherApp): Bitmap? = withContext(Dispatchers.IO) {
        icons.get(app.component)?.let { return@withContext it }

        try {
            val component = ComponentName(app.packageName, app.activityName)
            val drawable = packageManager.getActivityIcon(component)
            val bitmap = Bitmap.createBitmap(96, 96, Bitmap.Config.ARGB_8888)
            drawable.setBounds(0, 0, bitmap.width, bitmap.height)
            drawable.draw(Canvas(bitmap))
            icons.put(app.component, bitmap)
            bitmap
        } catch (error: CancellationException) {
            throw error
        } catch (_: PackageManager.NameNotFoundException) {
            null
        } catch (error: RuntimeException) {
            Log.w(TAG, "Icon load failed for ${app.component}", error)
            null
        }
    }

    fun launch(app: LauncherApp): AppLaunchResult {
        val intent = Intent(Intent.ACTION_MAIN)
            .addCategory(Intent.CATEGORY_LAUNCHER)
            .setComponent(ComponentName(app.packageName, app.activityName))
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)

        return try {
            context.startActivity(intent)
            AppLaunchResult.OPENED
        } catch (error: ActivityNotFoundException) {
            Log.w(TAG, "App unavailable: ${app.component}", error)
            AppLaunchResult.UNAVAILABLE
        } catch (error: SecurityException) {
            Log.w(TAG, "Android blocked opening ${app.component}", error)
            AppLaunchResult.BLOCKED
        } catch (error: RuntimeException) {
            Log.w(TAG, "Could not open ${app.component}", error)
            AppLaunchResult.FAILED
        }
    }

    private companion object {
        const val TAG = "ShamboApps"
    }
}
