package com.aghielaan22.shambo.ui.theme

import androidx.compose.material3.darkColorScheme
import androidx.compose.ui.graphics.Color
import com.aghielaan22.shambo.launcher.ThemeProfile

internal data class TerminalPalette(
    val background: Color,
    val panel: Color,
    val primary: Color,
    val secondary: Color,
    val text: Color,
    val muted: Color,
    val line: Color
) {
    fun colorScheme() = darkColorScheme(
        primary = primary,
        onPrimary = background,
        primaryContainer = panel,
        onPrimaryContainer = text,
        secondary = secondary,
        onSecondary = background,
        secondaryContainer = line,
        onSecondaryContainer = text,
        background = background,
        onBackground = text,
        surface = panel,
        onSurface = text,
        surfaceVariant = panel,
        onSurfaceVariant = muted,
        surfaceTint = primary,
        outline = muted,
        outlineVariant = line
    )
}

internal fun ThemeProfile.palette(): TerminalPalette = when (this) {
    ThemeProfile.GREEN -> TerminalPalette(
        Color(0xFF080B08), Color(0xFF101710), Color(0xFFAAFA82), Color(0xFFC3DEB2),
        Color(0xFFE8F4E2), Color(0xFF92A68C), Color(0xFF354A32)
    )
    ThemeProfile.AMBER -> TerminalPalette(
        Color(0xFF100B05), Color(0xFF1B1208), Color(0xFFFFB84D), Color(0xFFFFD99A),
        Color(0xFFFFF0D5), Color(0xFFB58B52), Color(0xFF69451D)
    )
    ThemeProfile.CYAN -> TerminalPalette(
        Color(0xFF050B12), Color(0xFF0A1522), Color(0xFF39DFFF), Color(0xFF9AEAFF),
        Color(0xFFE0F8FF), Color(0xFF70AFC4), Color(0xFF17516C)
    )
    ThemeProfile.PURPLE -> TerminalPalette(
        Color(0xFF0C0612), Color(0xFF180D22), Color(0xFFD68AFF), Color(0xFFEBC1FF),
        Color(0xFFF7E8FF), Color(0xFFAD80C0), Color(0xFF56316C)
    )
}
