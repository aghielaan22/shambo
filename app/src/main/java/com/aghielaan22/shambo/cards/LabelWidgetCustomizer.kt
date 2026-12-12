package com.aghielaan22.shambo.cards

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.FilterChip
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Slider
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.DialogProperties
import com.aghielaan22.shambo.ui.theme.TerminalPalette

/** Shown under a LAbel card while editing Home. Opens a live preview with every option. */
@Composable
internal fun LabelCustomizeButton(palette: TerminalPalette) {
    var open by rememberSaveable { mutableStateOf(false) }
    TextButton(onClick = { open = true }) { Text("Customize") }
    if (open) LabelCustomizer(palette) { open = false }
}

@Composable
private fun LabelCustomizer(palette: TerminalPalette, onDismiss: () -> Unit) {
    val context = LocalContext.current
    remember(context) { LabelWidgetPrefs.load(context) }
    val style = LabelWidgetPrefs.style
    val sample = rememberSampleTrack()
    fun change(next: LabelWidgetStyle) = LabelWidgetPrefs.update(context, next)

    AlertDialog(
        onDismissRequest = onDismiss,
        modifier = Modifier.fillMaxWidth(0.94f),
        properties = DialogProperties(usePlatformDefaultWidth = false),
        title = { Text("Customize LAbel widget") },
        text = {
            Column(Modifier.verticalScroll(rememberScrollState()), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                LabelWidgetView(sample, style, palette, onAction = {}, onSeek = {}, onOpen = {})
                ChoiceRow("Layout", LabelLayout.entries, style.layout, { it.label }) { change(style.copy(layout = it)) }
                ChoiceRow("Backdrop", LabelBackdrop.entries, style.backdrop, { it.label }) { change(style.copy(backdrop = it)) }
                ChoiceRow("Colors", LabelColors.entries, style.colors, { it.label }) { change(style.copy(colors = it)) }
                if (style.colors == LabelColors.CUSTOM) {
                    SliderRow("Color", style.customHue, 0f..360f, "${style.customHue.toInt()}°") {
                        change(style.copy(customHue = it))
                    }
                }
                if (style.layout != LabelLayout.VINYL) {
                    ChoiceRow("Artwork shape", LabelArtShape.entries, style.artShape, { it.label }) {
                        change(style.copy(artShape = it))
                    }
                }
                ChoiceRow("Controls", LabelControlsStyle.entries, style.controls, { it.label }) {
                    change(style.copy(controls = it))
                }
                if (style.backdrop != LabelBackdrop.GLASS) {
                    SliderRow("Corner radius", style.cornerDp.toFloat(), 0f..40f, "${style.cornerDp} dp") {
                        change(style.copy(cornerDp = it.toInt()))
                    }
                }
                if (style.backdrop == LabelBackdrop.ART) {
                    SliderRow("Backdrop blur", style.blur, 0f..1f, "${(style.blur * 100).toInt()}%") {
                        change(style.copy(blur = it))
                    }
                    SliderRow("Backdrop darkness", style.darkness, 0f..0.9f, "${(style.darkness * 100).toInt()}%") {
                        change(style.copy(darkness = it))
                    }
                }
                SliderRow("Text size", style.textScale, 0.8f..1.3f, "${(style.textScale * 100).toInt()}%") {
                    change(style.copy(textScale = it))
                }
                SwitchRow("Progress bar", style.showProgress) { change(style.copy(showProgress = it)) }
                if (style.showProgress) {
                    SwitchRow("Time labels", style.showTimes) { change(style.copy(showTimes = it)) }
                }
                SwitchRow("Album name", style.showAlbum) { change(style.copy(showAlbum = it)) }
                if (style.layout == LabelLayout.VINYL) {
                    SwitchRow("Spin the record", style.spinVinyl) { change(style.copy(spinVinyl = it)) }
                }
                TextButton(onClick = { change(LabelWidgetStyle()) }) { Text("Reset to defaults") }
            }
        },
        confirmButton = { TextButton(onClick = onDismiss) { Text("Done") } }
    )
}

@Composable
private fun <T> ChoiceRow(title: String, options: List<T>, selected: T, label: (T) -> String, onPick: (T) -> Unit) {
    Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
        Text(title, style = MaterialTheme.typography.labelLarge)
        FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
            options.forEach { option ->
                FilterChip(
                    selected = option == selected,
                    onClick = { onPick(option) },
                    label = { Text(label(option)) }
                )
            }
        }
    }
}

@Composable
private fun SliderRow(
    title: String, value: Float, range: ClosedFloatingPointRange<Float>, valueLabel: String, onChange: (Float) -> Unit
) {
    Column {
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
            Text(title, style = MaterialTheme.typography.labelLarge)
            Text(valueLabel, style = MaterialTheme.typography.labelLarge)
        }
        Slider(value = value, onValueChange = onChange, valueRange = range)
    }
}

@Composable
private fun SwitchRow(title: String, checked: Boolean, onChange: (Boolean) -> Unit) {
    Row(
        Modifier.fillMaxWidth(),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.SpaceBetween
    ) {
        Text(title)
        Switch(checked = checked, onCheckedChange = onChange)
    }
}
