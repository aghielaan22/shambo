package com.aghielaan22.shambo.appearance

import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.luminance
import com.aghielaan22.shambo.apps.AppCatalog
import com.aghielaan22.shambo.console.TerminalCommandEngine
import com.aghielaan22.shambo.console.TerminalCommandResult
import com.aghielaan22.shambo.launcher.ThemeProfile
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class AppearanceTest {
    @Test
    fun normalizesAccentInputAndRejectsAlphaAndNonHexColors() {
        assertEquals("#12ABCD", validAccent(" #12abCd "))
        assertEquals("#112233", validAccent("112233"))
        listOf("#123", "#80776655", "rgb(1,2,3)", "#nothex").forEach { assertNull(validAccent(it)) }
    }

    @Test
    fun keepsReadableAccentColorsAndBrightensVeryDarkAccents() {
        val bright = Appearance(accent = "#E6C8FF").colors()
        assertEquals(Color(0xFFE6C8FF), bright.primary)
        val dark = Appearance(accent = "#010203").colors()
        val contrast = (dark.primary.luminance() + .05f) / (dark.panel.luminance() + .05f)
        assertTrue(contrast >= 4.5f)
    }

    @Test
    fun movingAHiddenSectionPreservesItsVisibilityAndOtherSettings() {
        val original = Appearance(hidden = setOf(HomeSection.PINS), dockOnTop = true)
        val updated = original.move(HomeSection.PINS, -1)

        assertEquals(listOf(HomeSection.FOLDERS, HomeSection.CLOCK, HomeSection.WIDGETS, HomeSection.READINGS,
            HomeSection.PINS, HomeSection.RESUME, HomeSection.COMMANDS), updated.order)
        assertEquals(original.hidden, updated.hidden)
        assertTrue(updated.dockOnTop)
        assertEquals(updated, updated.move(HomeSection.FOLDERS, -1))
    }

    @Test
    fun presetsSetGeometryTypeClockAndOpticsTogether() {
        val prism = AppearancePreset.PRISM.settings()
        val terminal = AppearancePreset.TERMINAL.settings()
        assertTrue(prism.glass.enabled)
        assertFalse(terminal.glass.enabled)
        assertTrue(prism.glass.cornerDp > terminal.glass.cornerDp)
        assertEquals(ClockStyle.SEGMENTS, terminal.clock.style)
        assertEquals(Typeface.MONO, terminal.font)
        assertEquals(DockStyle.FULL, terminal.dock)
        assertEquals(HomeSection.entries, terminal.order)
    }

    @Test
    fun commandPaletteAndConsoleResolveAppearanceAndKeepThemeCommands() {
        val engine = TerminalCommandEngine
        val apps = AppCatalog.Ready(emptyList())
        val theme = ThemeProfile.GREEN
        assertEquals(TerminalCommandResult.OpenAppearance, engine.execute("appearance", apps, theme, emptyList()))
        assertTrue(engine.canRun("appearance"))
        assertFalse(engine.canRun("appearance extra"))
        assertEquals(listOf("appearance"), engine.suggestions("appear", apps))
        assertEquals(TerminalCommandResult.ChangeTheme(ThemeProfile.CYAN),
            engine.execute("theme cyan", apps, theme, emptyList()))
    }
}
