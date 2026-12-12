package com.aghielaan22.shambo.apps

import android.content.ActivityNotFoundException
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.pm.LauncherApps
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.drawable.AdaptiveIconDrawable
import android.graphics.drawable.Drawable
import android.os.Build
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
    private val packLock = Any()
    private var cachedPack: IconPack? = null
    private var cachedPackName: String? = null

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
        awaitClose {
            try {
                service.unregisterCallback(callback)
            } catch (error: RuntimeException) {
                Log.w(TAG, "App change monitoring could not be stopped", error)
            }
        }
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

    suspend fun loadIcon(app: LauncherApp, tint: Int): Bitmap? = withContext(Dispatchers.IO) {
        val settings = IconPreferences.settings
        val cacheKey = "${settings.cacheKey}|$tint|${app.component}"
        icons.get(cacheKey)?.let { return@withContext it }

        try {
            val component = ComponentName(app.packageName, app.activityName)
            val packed = if (settings.style == IconStyle.PACK) iconPack(settings.pack)?.drawableFor(app) else null
            val drawable = packed ?: packageManager.getActivityIcon(component)
            val bitmap = Bitmap.createBitmap(ICON_PX, ICON_PX, Bitmap.Config.ARGB_8888)
            val themed = settings.style == IconStyle.THEMED && drawThemed(drawable, tint, bitmap)
            if (!themed) {
                drawable.setBounds(0, 0, bitmap.width, bitmap.height)
                drawable.draw(Canvas(bitmap))
            }
            icons.put(cacheKey, bitmap)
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

    private fun iconPack(packageName: String): IconPack? {
        if (packageName.isBlank()) return null
        return synchronized(packLock) {
            if (cachedPackName != packageName || cachedPack == null) {
                cachedPack = IconPack.load(context, packageName)
                cachedPackName = packageName
            }
            cachedPack
        }
    }

    /** Draws the app's themed (monochrome) icon in the theme color. Returns false when it has none. */
    private fun drawThemed(icon: Drawable, tint: Int, bitmap: Bitmap): Boolean {
        if (Build.VERSION.SDK_INT < 33 || icon !is AdaptiveIconDrawable) return false
        val glyph = icon.monochrome?.mutate() ?: return false
        val size = bitmap.width
        val canvas = Canvas(bitmap)
        val plate = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = tint
            alpha = 46
        }
        canvas.drawRoundRect(0f, 0f, size.toFloat(), size.toFloat(), size * 0.3f, size * 0.3f, plate)
        glyph.setTint(tint)
        val bleed = size / 4
        glyph.setBounds(-bleed, -bleed, size + bleed, size + bleed)
        glyph.draw(canvas)
        return true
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
        const val ICON_PX = 144
    }
}
