package com.aghielaan22.shambo.cards

import android.content.Context
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.core.content.edit

/** Process-wide look of the LAbel widget. Reading [style] inside Compose observes changes. */
internal object LabelWidgetPrefs {
    private const val FILE = "shambo_label_widget"

    var style by mutableStateOf(LabelWidgetStyle())
        private set

    private var loaded = false

    fun load(context: Context) {
        if (loaded) return
        loaded = true
        val saved = context.applicationContext.getSharedPreferences(FILE, Context.MODE_PRIVATE).all
        style = LabelWidgetStyle.fromValues { saved[it] as? String }
    }

    fun update(context: Context, next: LabelWidgetStyle) {
        loaded = true
        val clean = next.sanitized()
        style = clean
        context.applicationContext.getSharedPreferences(FILE, Context.MODE_PRIVATE).edit {
            clean.toValues().forEach { (key, value) -> putString(key, value) }
        }
    }
}
