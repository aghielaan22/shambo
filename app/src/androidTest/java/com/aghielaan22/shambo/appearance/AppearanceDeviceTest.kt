package com.aghielaan22.shambo.appearance

import android.os.Build
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
import androidx.test.ext.junit.runners.AndroidJUnit4
import com.aghielaan22.shambo.MainActivity
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class AppearanceDeviceTest {
    @get:Rule val compose = createAndroidComposeRule<MainActivity>()

    @Test
    fun clockTogglePersistsAndCanBeRestored() {
        val store = AppearanceStore(compose.activity)
        val before = store.read().clock.showSeconds
        compose.onNodeWithText("Appearance").performClick()
        compose.onNodeWithText("Clock").performClick()

        val control = compose.onNodeWithText("Show seconds").performScrollTo()
        control.performClick()
        compose.waitForIdle()
        assertEquals(!before, store.read().clock.showSeconds)

        control.performClick()
        compose.onNodeWithText("Done").performClick()
        compose.onNodeWithText("Appearance").assertIsDisplayed()
        assertEquals(before, store.read().clock.showSeconds)
    }

    @Test
    fun opticalShaderCompilesAndOlderDevicesUseCompatibleMode() {
        val anticipated = if (Build.VERSION.SDK_INT >= 33) LensMode.OPTICAL else LensMode.COMPATIBLE
        assertEquals(anticipated, deviceLensMode(hardwareAccelerated = true))
        assertEquals(LensMode.COMPATIBLE, deviceLensMode(hardwareAccelerated = false))
    }

    @Test
    fun remembersCustomSettingsAndNormalizesOlderPreferences() {
        val settings = AppearancePreset.NOCTURNE.settings()
            .copy(accent = "#12ABCD", font = Typeface.CUSTOM, hidden = setOf(HomeSection.READINGS),
                glass = GlassSettings(refraction = .76f, optical = true), dockOnTop = true)
            .move(HomeSection.FOLDERS, 1)
        assertEquals(settings, AppearanceCodec.decode(AppearanceCodec.encode(settings)))

        val decoded = AppearanceCodec.decode(
            """{"glass":{"opacity":4,"refraction":-2,"blur":"NaN"},"dockOnTop":false,"hidden":["FOLDERS"],"order":["PINS","PINS","UNKNOWN","CLOCK","FOLDERS"]}"""
        )
        assertFalse(decoded.glass.optical)
        assertEquals(1f, decoded.glass.opacity, 0f)
        assertEquals(0f, decoded.glass.refraction, 0f)
        assertEquals(GlassSettings().blur, decoded.glass.blur, 0f)
        assertEquals(listOf(HomeSection.FOLDERS, HomeSection.PINS, HomeSection.CLOCK, HomeSection.WIDGETS),
            decoded.order.take(4))
        assertEquals(setOf(HomeSection.FOLDERS), decoded.hidden)
        assertEquals(false, decoded.dockOnTop)
        assertEquals(HomeSection.entries.toSet(), decoded.order.toSet())
    }
}
