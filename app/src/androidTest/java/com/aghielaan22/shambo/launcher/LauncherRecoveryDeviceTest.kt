package com.aghielaan22.shambo.launcher

import android.content.Context
import android.content.ContextWrapper
import android.content.SharedPreferences
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import com.aghielaan22.shambo.appearance.Appearance
import com.aghielaan22.shambo.appearance.AppearanceStore
import java.util.UUID
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class LauncherRecoveryDeviceTest {
    @Test
    fun wrongPreferenceTypesLeaveHomeUsableWithoutErasingSettings() {
        val base = InstrumentationRegistry.getInstrumentation().targetContext
        val prefix = "home_recovery_${UUID.randomUUID()}_"
        val context = object : ContextWrapper(base) {
            override fun getSharedPreferences(name: String, mode: Int): SharedPreferences =
                base.getSharedPreferences(prefix + name, mode)
        }

        try {
            val appearancePrefs = context.getSharedPreferences("shambo_preferences", Context.MODE_PRIVATE)
            val dockPrefs = context.getSharedPreferences("home_dock", Context.MODE_PRIVATE)
            val appearance = AppearanceStore(context)
            val dock = DockFavoritesStore(context)

            assertTrue(appearancePrefs.edit()
                .putInt("theme_index", ThemeProfile.AMBER.preferenceValue)
                .putBoolean("appearance_v1", true).commit())
            assertTrue(dockPrefs.edit().putInt("favorites", 9).commit())

            assertEquals(Appearance(palette = ThemeProfile.AMBER), appearance.read())
            assertEquals(emptyList<String>(), dock.read())
            assertEquals(true, appearancePrefs.all["appearance_v1"])
            assertEquals(9, dockPrefs.all["favorites"])

            val modern = Appearance(palette = ThemeProfile.PURPLE)
            appearance.write(modern)
            assertTrue(appearancePrefs.edit().putString("theme_index", "invalid").commit())
            assertEquals(modern, appearance.read())
        } finally {
            base.deleteSharedPreferences(prefix + "shambo_preferences")
            base.deleteSharedPreferences(prefix + "home_dock")
        }
    }
}
