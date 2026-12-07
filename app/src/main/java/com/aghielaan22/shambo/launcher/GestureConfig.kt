package com.aghielaan22.shambo.launcher

import android.content.Context
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.core.content.edit

internal enum class GestureAction(val label: String) {
    NONE("Do nothing"),
    LOCK_SCREEN("Lock screen"),
    SEARCH("Open search"),
    APPS("Open apps"),
    DECK("Open Deck"),
    CONSOLE("Open console"),
    NOTIFICATIONS("Notifications");

    fun next(): GestureAction = entries[(ordinal + 1) % entries.size]

    companion object {
        fun fromName(name: String?, fallback: GestureAction): GestureAction =
            entries.firstOrNull { it.name == name } ?: fallback
    }
}

internal data class GestureConfig(
    val doubleTapHome: GestureAction = GestureAction.LOCK_SCREEN,
    val swipeDownHeader: GestureAction = GestureAction.DECK,
    val swipeUpDock: GestureAction = GestureAction.APPS
)

/** Process-wide gesture settings. Reading [config] inside Compose observes changes. */
internal object Gestures {
    private const val FILE = "shambo_gestures"
    private const val DOUBLE_TAP = "double_tap_home"
    private const val SWIPE_DOWN = "swipe_down_header"
    private const val SWIPE_UP = "swipe_up_dock"

    var config by mutableStateOf(GestureConfig())
        private set

    private var loaded = false

    fun load(context: Context) {
        if (loaded) return
        loaded = true
        val prefs = context.applicationContext.getSharedPreferences(FILE, Context.MODE_PRIVATE)
        val defaults = GestureConfig()
        config = GestureConfig(
            doubleTapHome = GestureAction.fromName(prefs.getString(DOUBLE_TAP, null), defaults.doubleTapHome),
            swipeDownHeader = GestureAction.fromName(prefs.getString(SWIPE_DOWN, null), defaults.swipeDownHeader),
            swipeUpDock = GestureAction.fromName(prefs.getString(SWIPE_UP, null), defaults.swipeUpDock)
        )
    }

    fun update(context: Context, next: GestureConfig) {
        loaded = true
        config = next
        context.applicationContext.getSharedPreferences(FILE, Context.MODE_PRIVATE).edit {
            putString(DOUBLE_TAP, next.doubleTapHome.name)
            putString(SWIPE_DOWN, next.swipeDownHeader.name)
            putString(SWIPE_UP, next.swipeUpDock.name)
        }
    }
}
