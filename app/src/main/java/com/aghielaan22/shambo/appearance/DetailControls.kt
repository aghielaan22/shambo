package com.aghielaan22.shambo.appearance

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import com.aghielaan22.shambo.ui.theme.TerminalPalette
import kotlin.math.roundToInt

@Composable
internal fun GlassControls(g: GlassSettings, palette: TerminalPalette, mode: LensMode, onChange: (GlassSettings) -> Unit) {
    StudioGroup("Glass surface", palette) {
        StudioToggle("Show glass", g.enabled) { onChange(g.copy(enabled = it)) }
        if (mode == LensMode.OPTICAL || g.optical) {
            StudioToggle("Optical glass", g.optical) { onChange(g.copy(optical = it)) }
        }
        val activeMode = if (g.optical) mode else LensMode.COMPATIBLE
        Text(activeMode.label, color = palette.secondary)
        if (g.optical && mode == LensMode.COMPATIBLE) {
            Text("Optical effects are unavailable on this device.", style = MaterialTheme.typography.bodySmall)
        }
        StudioAmount("Opacity", g.opacity, g.enabled) { onChange(g.copy(opacity = it)) }
        StudioAmount("Frost blur", g.blur, g.enabled) { onChange(g.copy(blur = it)) }
        StudioAmount("Color tint", g.tint, g.enabled) { onChange(g.copy(tint = it)) }
        StudioAmount("Corner radius", g.corners, display = "${g.cornerDp.roundToInt()} dp") { onChange(g.copy(corners = it)) }
        StudioAmount("Shadow", g.shadow) { onChange(g.copy(shadow = it)) }
    }
    val optics = g.enabled && g.optical && mode == LensMode.OPTICAL
    StudioGroup("Refraction", palette) {
        StudioAmount("Refraction strength", g.refraction, optics) { onChange(g.copy(refraction = it)) }
        StudioAmount("Lens edge depth", g.lensDepth, optics) { onChange(g.copy(lensDepth = it)) }
        StudioAmount("Color dispersion", g.dispersion, optics) { onChange(g.copy(dispersion = it)) }
    }
    StudioGroup("Reflections", palette) {
        StudioAmount("Reflection strength", g.reflection, g.enabled) { onChange(g.copy(reflection = it)) }
        StudioAmount("Reflection width", g.reflectionWidth, g.enabled) { onChange(g.copy(reflectionWidth = it)) }
        StudioAmount("Light angle", g.lightDirection, g.enabled, "${(g.lightDirection * 360).roundToInt()}°") {
            onChange(g.copy(lightDirection = it))
        }
        StudioAmount("Rim strength", g.rim, g.enabled) { onChange(g.copy(rim = it)) }
        StudioAmount("Rim thickness", g.rimWidth, g.enabled) { onChange(g.copy(rimWidth = it)) }
    }
}

@Composable
internal fun ClockControls(
    c: ClockSettings, palette: TerminalPalette, fontReady: Boolean, onChange: (ClockSettings) -> Unit
) {
    StudioGroup("Clock face", palette) {
        StudioChoice("Face", c.style, ClockStyle.entries) { onChange(c.copy(style = it)) }
        StudioChoice("Alignment", c.position, ClockPosition.entries) { onChange(c.copy(position = it)) }
        if (c.style != ClockStyle.DIAL && c.style != ClockStyle.SEGMENTS) {
            StudioChoice("Clock font", c.face, availableFonts(fontReady)) { onChange(c.copy(face = it)) }
        }
        StudioAmount("Clock size", c.size) { onChange(c.copy(size = it)) }
        StudioAmount("Clock weight", c.weight) { onChange(c.copy(weight = it)) }
        StudioAmount("Clock glow", c.glow) { onChange(c.copy(glow = it)) }
    }
    StudioGroup("Time and date", palette) {
        StudioChoice("Time format", c.format, TimeFormat.entries) { onChange(c.copy(format = it)) }
        StudioToggle("Show date", c.showDate) { onChange(c.copy(showDate = it)) }
        StudioToggle("Show seconds", c.showSeconds) { onChange(c.copy(showSeconds = it)) }
    }
}

@Composable
internal fun TypographyControls(
    a: Appearance, palette: TerminalPalette, fontReady: Boolean, fontBusy: Boolean, fontMessage: String?,
    onImport: () -> Unit, onChange: (Appearance) -> Unit
) {
    StudioGroup("Launcher type", palette) {
        Text("Open Big Brother", style = MaterialTheme.typography.headlineMedium)
        Text("Photo, Scan, and Library", style = MaterialTheme.typography.bodyLarge)
        StudioChoice("Launcher font", a.font, availableFonts(fontReady)) { onChange(a.copy(font = it)) }
        OutlinedButton(enabled = !fontBusy, onClick = onImport) {
            Text(if (fontBusy) "Reading font…" else "Import TTF or OTF")
        }
        fontMessage?.let { Text(it, color = palette.secondary) }
        StudioAmount("Text size", a.textScale, display = "${(a.textMultiplier * 100).roundToInt()}%") {
            onChange(a.copy(textScale = it))
        }
        StudioAmount("Text weight", a.textWeight) { onChange(a.copy(textWeight = it)) }
        StudioAmount("Letter spacing", a.tracking) { onChange(a.copy(tracking = it)) }
    }
}

private fun availableFonts(imported: Boolean) = Typeface.entries.filter { it != Typeface.CUSTOM || imported }

@Composable
internal fun LayoutControls(a: Appearance, palette: TerminalPalette, onChange: (Appearance) -> Unit) {
    StudioGroup("Launcher layout", palette) {
        StudioAmount("Spacing", a.spacing) { onChange(a.copy(spacing = it)) }
        StudioChoice("Dock style", a.dock, DockStyle.entries) { onChange(a.copy(dock = it)) }
        StudioToggle("Place dock at top", a.dockOnTop) { onChange(a.copy(dockOnTop = it)) }
        StudioToggle("Show SHAMBO wordmark", a.showBrand) { onChange(a.copy(showBrand = it)) }
        StudioChoice("App index style", a.appIndex, AppIndexStyle.entries) { onChange(a.copy(appIndex = it)) }
        StudioToggle("Show app package names", a.showPackages) { onChange(a.copy(showPackages = it)) }
    }
    StudioGroup("Home sections", palette) {
        a.order.forEachIndexed { index, section ->
            Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(2.dp)) {
                Row(Modifier.weight(1f)) {
                    StudioToggle(section.label, section !in a.hidden) { show ->
                        onChange(a.copy(hidden = if (show) a.hidden - section else a.hidden + section))
                    }
                }
                TextButton(enabled = index > 0, onClick = { onChange(a.move(section, -1)) },
                    modifier = Modifier.semantics { contentDescription = "Move ${section.label} up" }) { Text("↑") }
                TextButton(enabled = index < a.order.lastIndex, onClick = { onChange(a.move(section, 1)) },
                    modifier = Modifier.semantics { contentDescription = "Move ${section.label} down" }) { Text("↓") }
            }
        }
    }
}
