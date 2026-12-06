package com.aghielaan22.shambo.appearance

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.FilterChip
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.aghielaan22.shambo.launcher.ThemeProfile
import com.aghielaan22.shambo.ui.theme.TerminalPalette

@Composable
internal fun LookControls(
    a: Appearance, palette: TerminalPalette, onChange: (Appearance) -> Unit,
    onWallpaper: () -> Unit, wallpaperReady: Boolean, wallpaperBusy: Boolean, wallpaperMessage: String?
) {
    var nextPreset by rememberSaveable { mutableStateOf<AppearancePreset?>(null) }
    StudioGroup("Presets", palette) {
        AppearancePreset.entries.chunked(2).forEach { pair ->
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                pair.forEach { preset ->
                    FilterChip(
                        modifier = Modifier.weight(1f),
                        selected = a == preset.settings(), label = { Text(preset.label) },
                        onClick = { if (a != preset.settings()) nextPreset = preset }
                    )
                }
            }
        }
    }
    nextPreset?.let { preset ->
        AlertDialog(
            onDismissRequest = { nextPreset = null },
            title = { Text("Apply ${preset.label}?") },
            text = { Text("This will replace your current appearance settings.") },
            confirmButton = { Button(onClick = { onChange(preset.settings()); nextPreset = null }) { Text("Apply") } },
            dismissButton = { TextButton(onClick = { nextPreset = null }) { Text("Cancel") } }
        )
    }
    StudioGroup("Colors", palette) {
        StudioChoice("Palette", a.palette, ThemeProfile.entries, { it.keyword.replaceFirstChar(Char::uppercase) }) {
            onChange(a.copy(palette = it, accent = ""))
        }
        var hex by rememberSaveable(a.accent) { mutableStateOf(a.accent) }
        val parsed = validAccent(hex)
        OutlinedTextField(
            value = hex, onValueChange = { hex = it.take(8) }, label = { Text("Accent hex") },
            isError = hex.isNotBlank() && parsed == null, singleLine = true, modifier = Modifier.fillMaxWidth()
        )
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            OutlinedButton(enabled = parsed != null && parsed != a.accent,
                onClick = { parsed?.let { onChange(a.copy(accent = it)) } }) { Text("Apply accent") }
            TextButton(enabled = a.accent.isNotBlank(), onClick = { onChange(a.copy(accent = "")) }) { Text("Use palette accent") }
        }
    }
    StudioGroup("Backdrop", palette) {
        val choices = BackdropStyle.entries.filter { it != BackdropStyle.IMAGE || wallpaperReady }
        StudioChoice("Backdrop", a.backdrop, choices) { onChange(a.copy(backdrop = it)) }
        OutlinedButton(enabled = !wallpaperBusy, onClick = onWallpaper) {
            Text(if (wallpaperBusy) "Reading image…" else "Choose image")
        }
        wallpaperMessage?.let { Text(it, color = palette.secondary) }
        StudioAmount("Dim", a.backdropDim) { onChange(a.copy(backdropDim = it)) }
        StudioAmount("Zoom", a.backdropZoom) { onChange(a.copy(backdropZoom = it)) }
        StudioAmount("Grain", a.grain) { onChange(a.copy(grain = it)) }
        StudioAmount("Scanlines", a.scanlines) { onChange(a.copy(scanlines = it)) }
    }
}
