package com.aghielaan22.shambo.deck

import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
import android.os.Build
import android.provider.Settings

internal enum class DeckSetting(val label: String, private val fallback: String) {
    INTERNET("Internet", Settings.ACTION_WIRELESS_SETTINGS),
    BLUETOOTH("Bluetooth", Settings.ACTION_BLUETOOTH_SETTINGS),
    VOLUME("Volume", Settings.ACTION_SOUND_SETTINGS),
    DISPLAY("Display", Settings.ACTION_DISPLAY_SETTINGS),
    BATTERY_SAVER("Battery Saver", Settings.ACTION_BATTERY_SAVER_SETTINGS),
    SETTINGS("Android Settings", Settings.ACTION_SETTINGS);

    fun open(context: Context): Boolean {
        val panel = if (Build.VERSION.SDK_INT >= 29) {
            when (this) {
                INTERNET -> Settings.Panel.ACTION_INTERNET_CONNECTIVITY
                VOLUME -> Settings.Panel.ACTION_VOLUME
                else -> null
            }
        } else null
        val actions = listOfNotNull(panel, fallback)
        return actions.any { action ->
            try {
                context.startActivity(Intent(action))
                true
            } catch (_: ActivityNotFoundException) {
                false
            } catch (_: SecurityException) {
                false
            }
        }
    }
}
