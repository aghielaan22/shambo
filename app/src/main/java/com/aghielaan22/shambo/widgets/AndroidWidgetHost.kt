package com.aghielaan22.shambo.widgets

import android.app.Activity
import android.appwidget.AppWidgetHost
import android.appwidget.AppWidgetHostView
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProviderInfo
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.os.Build
import android.os.Bundle
import android.os.UserManager
import android.util.SizeF
import androidx.core.graphics.drawable.toBitmap
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlin.math.roundToInt

internal data class WidgetProvider(
    val info: AppWidgetProviderInfo, val profile: Long, val appName: String, val label: String
) {
    val component: ComponentName get() = info.provider
    val key get() = "${component.flattenToString()}@$profile"
}

internal class AndroidWidgetHost(private val context: Context, onChanged: () -> Unit) {
    private val manager = AppWidgetManager.getInstance(context)
    private val users = checkNotNull(context.getSystemService(UserManager::class.java))
    private val host = object : AppWidgetHost(context, HOST_ID) {
        override fun onProvidersChanged() = onChanged()
        override fun onAppWidgetRemoved(appWidgetId: Int) = onChanged()
        fun releaseViews() = clearViews()
    }

    fun startListening() = host.startListening()
    fun stopListening() = host.stopListening()
    fun releaseViews() = host.releaseViews()
    fun allocate() = host.allocateAppWidgetId()
    fun delete(id: Int) = host.deleteAppWidgetId(id)
    fun ownedIds(): IntArray = host.appWidgetIds

    fun info(widget: HomeWidget.Android): AppWidgetProviderInfo? =
        manager.getAppWidgetInfo(widget.id)?.takeIf {
            it.provider.flattenToString() == widget.provider && users.getSerialNumberForUser(it.profile) == widget.profile
        }

    suspend fun providers(): List<WidgetProvider> = withContext(Dispatchers.IO) {
        val packages = context.packageManager
        users.userProfiles.flatMap { profile ->
            val serial = users.getSerialNumberForUser(profile)
            manager.getInstalledProvidersForProfile(profile)
                .filter {
                    it.widgetCategory and AppWidgetProviderInfo.WIDGET_CATEGORY_HOME_SCREEN != 0 &&
                        (Build.VERSION.SDK_INT < 28 || it.widgetFeatures and AppWidgetProviderInfo.WIDGET_FEATURE_HIDE_FROM_PICKER == 0)
                }
                .map { info ->
                    val name = info.provider.packageName
                    val app = runCatching { packages.getApplicationLabel(packages.getApplicationInfo(name, 0)).toString() }
                        .getOrDefault(name)
                    WidgetProvider(info, serial, app, info.loadLabel(packages).orEmpty().ifBlank { app })
                }
        }.distinctBy { it.key }.sortedWith(compareBy(String.CASE_INSENSITIVE_ORDER) { it.appName })
    }

    suspend fun preview(provider: WidgetProvider): Bitmap? = withContext(Dispatchers.IO) {
        runCatching {
            val drawable = provider.info.loadPreviewImage(context, 0) ?: provider.info.loadIcon(context, 0)
            val width = drawable?.intrinsicWidth?.coerceAtLeast(1) ?: return@runCatching null
            val height = drawable.intrinsicHeight.coerceAtLeast(1)
            val scale = minOf(180f / width, 112f / height)
            drawable.toBitmap((width * scale).roundToInt().coerceAtLeast(1), (height * scale).roundToInt().coerceAtLeast(1))
        }.getOrNull()
    }

    fun bind(id: Int, provider: WidgetProvider): Boolean {
        val profile = users.getUserForSerialNumber(provider.profile) ?: return false
        return manager.bindAppWidgetIdIfAllowed(id, profile, provider.component, options())
    }

    fun bindingIntent(id: Int, provider: WidgetProvider): Intent = Intent(AppWidgetManager.ACTION_APPWIDGET_BIND).apply {
        putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, id)
        putExtra(AppWidgetManager.EXTRA_APPWIDGET_PROVIDER, provider.component)
        putExtra(AppWidgetManager.EXTRA_APPWIDGET_PROVIDER_PROFILE, users.getUserForSerialNumber(provider.profile))
        putExtra(AppWidgetManager.EXTRA_APPWIDGET_OPTIONS, options())
    }

    fun configure(activity: Activity, id: Int) {
        host.startAppWidgetConfigureActivityForResult(activity, id, 0, CONFIGURE_REQUEST, null)
    }

    fun view(context: Context, widget: HomeWidget.Android, info: AppWidgetProviderInfo): AppWidgetHostView =
        host.createView(context, widget.id, info)

    private fun options() = Bundle().apply {
        putInt(AppWidgetManager.OPTION_APPWIDGET_HOST_CATEGORY, AppWidgetProviderInfo.WIDGET_CATEGORY_HOME_SCREEN)
    }

    companion object {
        private const val HOST_ID = 8341
        const val CONFIGURE_REQUEST = 8342
    }
}

internal fun AppWidgetProviderInfo.needsSetup(): Boolean = configure != null &&
    (Build.VERSION.SDK_INT < 31 || !canConfigure() ||
        widgetFeatures and AppWidgetProviderInfo.WIDGET_FEATURE_CONFIGURATION_OPTIONAL == 0)

internal fun AppWidgetProviderInfo.canConfigure(): Boolean = configure != null &&
    Build.VERSION.SDK_INT >= 28 && widgetFeatures and AppWidgetProviderInfo.WIDGET_FEATURE_RECONFIGURABLE != 0

internal fun AppWidgetProviderInfo.axes(density: Float, width: Int, height: Int): Pair<WidgetAxis, WidgetAxis> {
    fun dp(value: Int) = (value / density).roundToInt()
    val maxWidth = if (Build.VERSION.SDK_INT >= 31) dp(maxResizeWidth) else 0
    val maxHeight = if (Build.VERSION.SDK_INT >= 31) dp(maxResizeHeight) else 0
    return widgetAxis(dp(minWidth), dp(minResizeWidth), maxWidth, width, resizeMode and AppWidgetProviderInfo.RESIZE_HORIZONTAL != 0) to
        widgetAxis(dp(minHeight), dp(minResizeHeight), maxHeight, height, resizeMode and AppWidgetProviderInfo.RESIZE_VERTICAL != 0)
}

internal fun AppWidgetHostView.setWidgetSize(width: Int, height: Int) {
    if (Build.VERSION.SDK_INT >= 31) updateAppWidgetSize(Bundle(), listOf(SizeF(width.toFloat(), height.toFloat())))
    else updateLegacySize(width, height)
}

@Suppress("DEPRECATION")
private fun AppWidgetHostView.updateLegacySize(width: Int, height: Int) = updateAppWidgetSize(Bundle(), width, height, width, height)
