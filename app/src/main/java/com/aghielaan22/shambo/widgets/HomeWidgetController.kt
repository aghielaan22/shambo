package com.aghielaan22.shambo.widgets

import android.app.Activity
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProviderInfo
import android.content.Context
import android.content.Intent
import android.os.Handler
import android.os.Looper
import android.util.Log
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import java.util.UUID

internal class HomeWidgetController(context: Context) {
    private val store = WidgetLayoutStore(context)
    var layout by mutableStateOf(WidgetLayout())
        private set
    var error by mutableStateOf<String?>(null)
        private set
    var providerRevision by mutableIntStateOf(0)
        private set
    var hostReady by mutableStateOf(false)
        private set
    private var storageReady = false
    private val main = Handler(Looper.getMainLooper())
    private val widgetHost = lazy { AndroidWidgetHost(context) { main.post { providerRevision++ } } }
    val host by widgetHost

    init {
        read()
    }

    private fun read() {
        try {
            layout = store.read()
            storageReady = true
        } catch (_: Exception) {
            error = "Could not read your widget layout."
        }
    }

    fun restore(wasRecreated: Boolean) {
        if (!storageReady) return
        if (!wasRecreated && layout.pending != null) {
            val setup = layout.pending ?: return
            cancel(setup, "The previous widget setup was interrupted. Add the widget again.")
        }
        val kept = layout.retainedAndroidWidgetIds()
        runCatching { host.ownedIds().filterNot { it in kept }.forEach(::deleteHostId) }
            .onFailure { Log.w("ShamboWidgets", "Could not reconcile widget IDs", it) }
    }

    fun startListening(): Boolean {
        hostReady = try {
            host.startListening()
            providerRevision++
            if (error == WIDGET_LISTENER_ERROR) error = null
            true
        } catch (failure: RuntimeException) {
            Log.w("ShamboWidgets", "Could not start the Android widget host", failure)
            error = WIDGET_LISTENER_ERROR
            false
        }
        return hostReady
    }

    fun stopListening() { runCatching { host.stopListening() } }

    fun releaseViews() {
        if (widgetHost.isInitialized()) host.releaseViews()
    }

    fun clearError() { error = null }

    fun add(activity: Activity, provider: WidgetProvider, launchBinding: (Intent) -> Unit) {
        if (!storageReady || layout.pending != null) {
            error = if (storageReady) "Finish the current widget setup first." else "Could not read your widget layout."
            return
        }
        val id = runCatching { host.allocate() }.getOrElse {
            error = "Android could not reserve a widget."
            return
        }
        if (id <= 0) {
            error = "Android could not reserve a widget."
            return
        }
        val entry = HomeWidget.Android(id, provider.component.flattenToString(), provider.profile, provider.label)
        val setup = PendingWidget(entry, WidgetSetup.BIND)
        if (!persist(layout.copy(pending = setup))) {
            runCatching { host.delete(id) }
            return
        }
        try {
            if (host.bind(id, provider)) configureNew(activity, setup)
            else launchBinding(host.bindingIntent(id, provider))
        } catch (_: RuntimeException) {
            cancel(setup, "Android could not start widget setup.")
        }
    }

    fun onBindResult(activity: Activity, result: Int, intent: Intent?) {
        val setup = layout.pending?.takeIf { it.stage == WidgetSetup.BIND } ?: return
        if (!resultMatches(intent, setup.widget.id)) return
        if (result == Activity.RESULT_OK) configureNew(activity, setup) else cancel(setup)
    }

    private fun configureNew(activity: Activity, setup: PendingWidget) {
        val info = providerInfo(setup.widget)
        when {
            info == null -> cancel(setup, "This widget is unavailable. Try adding it again.")
            info.needsSetup() -> launchConfiguration(activity, setup.copy(stage = WidgetSetup.CONFIGURE))
            else -> complete(setup)
        }
    }

    fun reconfigure(activity: Activity, widget: HomeWidget.Android) {
        if (layout.pending != null || providerInfo(widget)?.canConfigure() != true) return
        launchConfiguration(activity, PendingWidget(widget, WidgetSetup.RECONFIGURE))
    }

    private fun launchConfiguration(activity: Activity, setup: PendingWidget) {
        if (!persist(layout.copy(pending = setup))) {
            if (setup.stage != WidgetSetup.RECONFIGURE) cancel(setup)
            return
        }
        try {
            host.configure(activity, setup.widget.id)
        } catch (_: RuntimeException) {
            cancel(setup, "Could not open this widget’s settings.")
        }
    }

    fun onConfigureResult(result: Int, intent: Intent?) {
        val setup = layout.pending?.takeUnless { it.stage == WidgetSetup.BIND } ?: return
        if (!resultMatches(intent, setup.widget.id)) return
        if (result != Activity.RESULT_OK) {
            cancel(setup)
        } else if (setup.stage == WidgetSetup.RECONFIGURE) {
            persist(layout.copy(pending = null))
        } else complete(setup)
    }

    fun providerInfo(widget: HomeWidget.Android): AppWidgetProviderInfo? =
        runCatching { host.info(widget) }.getOrNull()

    fun pin(widget: HomeWidget): Boolean = persist(layout.pin(widget))

    fun move(widget: HomeWidget, offset: Int, visible: List<HomeWidget>) {
        persist(layout.move(widget.key, offset, visible))
    }

    fun place(widget: HomeWidget, placement: WidgetPlacement) {
        persist(layout.place(widget.key, placement))
    }

    fun addAppCard(app: AppCardKind, workspaceId: String?): Boolean {
        val placement = workspaceId?.let(WidgetPlacement::Workspace) ?: WidgetPlacement.Home
        val card = HomeWidget.AppCard(UUID.randomUUID().toString(), app)
        val next = layout.addAppCard(card, placement)
        if (next == layout) return false
        return persist(if (workspaceId != null) next.stack(card.key, workspaceId) else next)
    }

    fun assignStack(widget: HomeWidget, workspaceId: String) { persist(layout.stack(widget.key, workspaceId)) }

    fun unstack(widget: HomeWidget) { persist(layout.withoutStackEntry(widget.key)) }

    fun moveInStack(widget: HomeWidget, workspaceId: String, offset: Int) {
        persist(layout.moveStackEntry(workspaceId, widget.key, offset))
    }

    fun resize(widget: HomeWidget.Android, widthDp: Int, heightDp: Int) {
        persist(layout.resize(widget, widthDp, heightDp))
    }

    fun resizeCard(widget: HomeWidget, size: CardSize) {
        persist(layout.resizeCard(widget.key, size))
    }

    fun remove(widget: HomeWidget) {
        if (persist(layout.remove(widget.key)) && widget is HomeWidget.Android) {
            runCatching { host.delete(widget.id) }
        }
    }

    private fun complete(setup: PendingWidget) {
        if (providerInfo(setup.widget) == null) {
            cancel(setup, "This widget became unavailable.")
        } else if (!persist(layout.finishSetup())) {
            cancel(setup, "Could not save the widget. Try adding it again.")
        }
    }

    fun cancelPendingSetup() {
        layout.pending?.let { cancel(it) }
    }

    private fun cancel(setup: PendingWidget, message: String? = null) {
        val id = setup.widget.id
        if (layout.pending?.widget?.id != id || !persist(layout.copy(pending = null))) return

        // Clear the saved request before releasing its ID. A failed write leaves the setup retryable.
        if (setup.stage != WidgetSetup.RECONFIGURE && id !in layout.retainedAndroidWidgetIds()) {
            deleteHostId(id)
        }
        error = message
    }

    private fun deleteHostId(id: Int) {
        runCatching { host.delete(id) }
            .onFailure { Log.w("ShamboWidgets", "Could not release widget ID", it) }
    }

    private fun persist(next: WidgetLayout): Boolean {
        if (!storageReady) {
            error = "Could not read your widget layout."
            return false
        }
        if (next == layout) return true
        return try {
            store.write(next)
            layout = next
            error = null
            true
        } catch (_: Exception) {
            error = "Could not save your widget layout."
            false
        }
    }

    private fun resultMatches(intent: Intent?, id: Int): Boolean =
        intent == null || intent.getIntExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, id) == id

    private companion object {
        const val WIDGET_LISTENER_ERROR = "Android could not refresh hosted widgets."
    }
}
