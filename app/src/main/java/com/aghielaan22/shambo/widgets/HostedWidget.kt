package com.aghielaan22.shambo.widgets

import android.appwidget.AppWidgetProviderInfo
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Slider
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
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import com.aghielaan22.shambo.ui.theme.TerminalPalette
import kotlin.math.roundToInt

@Composable
internal fun HostedWidget(
    widget: HomeWidget.Android,
    widgets: HomeWidgetController,
    editing: Boolean,
    palette: TerminalPalette,
    onConfigure: (HomeWidget.Android) -> Unit
) {
    if (!widgets.hostReady) {
        Text(widget.label, style = MaterialTheme.typography.titleMedium)
        return
    }
    val info = remember(widgets, widget.id, widgets.providerRevision) { widgets.providerInfo(widget) }
    if (info == null) {
        Text(widget.label, style = MaterialTheme.typography.titleMedium)
        Text("Widget unavailable. Reinstall the app or remove this widget and add it again.", color = palette.secondary)
        return
    }

    val density = LocalDensity.current.density
    val config = LocalConfiguration.current
    BoxWithConstraints(Modifier.fillMaxWidth()) {
        val usableWidth = maxWidth.value.roundToInt()
        val usableHeight = maxOf(config.screenHeightDp - 110, (info.minHeight / density).roundToInt(), 240)
        val (widthAxis, heightAxis) = remember(info, density, usableWidth, usableHeight) {
            info.axes(density, usableWidth, usableHeight)
        }
        val width = widthAxis.size(widget.widthDp)
        val height = heightAxis.size(widget.heightDp)
        Column(Modifier.fillMaxWidth(), horizontalAlignment = Alignment.CenterHorizontally) {
            if (editing) {
                Text(widget.label, style = MaterialTheme.typography.titleMedium)
                WidgetSizeControls(widget, info, widthAxis, heightAxis, width, height, widgets, onConfigure)
            }
            val size = Modifier.width(width.dp).height(height.dp)
            var unavailable by remember(info) { mutableStateOf(false) }
            if (unavailable) {
                Text("This widget could not be displayed.", color = palette.secondary)
            } else {
                AndroidView(
                    factory = { context ->
                        runCatching { widgets.host.view(context, widget, info) }
                            .getOrElse {
                                unavailable = true
                                android.widget.FrameLayout(context)
                            }
                    },
                    modifier = size,
                    update = { view ->
                        if (view is android.appwidget.AppWidgetHostView) {
                            val requested = width to height
                            if (view.tag != requested) {
                                runCatching { view.setWidgetSize(width, height) }
                                    .onSuccess { view.tag = requested }
                            }
                        }
                    }
                )
            }
        }
    }
}

@Composable
private fun WidgetSizeControls(
    widget: HomeWidget.Android, info: AppWidgetProviderInfo, widthAxis: WidgetAxis, heightAxis: WidgetAxis,
    width: Int, height: Int, widgets: HomeWidgetController, onConfigure: (HomeWidget.Android) -> Unit
) {
    var resize by rememberSaveable { mutableStateOf(false) }
    Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
        if (widthAxis.resizable || heightAxis.resizable) {
            TextButton(onClick = { resize = true }) { Text("Resize") }
        }
        if (info.canConfigure()) {
            TextButton(onClick = { onConfigure(widget) }) { Text("Widget settings") }
        }
    }
    if (resize) {
        ResizeWidgetDialog(widthAxis, heightAxis, width, height, onClose = { resize = false }) { w, h ->
            widgets.resize(widget, w, h)
            resize = false
        }
    }
}

@Composable
private fun ResizeWidgetDialog(
    width: WidgetAxis, height: WidgetAxis, currentWidth: Int, currentHeight: Int,
    onClose: () -> Unit, onApply: (Int, Int) -> Unit
) {
    var w by rememberSaveable { mutableStateOf(currentWidth.toFloat()) }
    var h by rememberSaveable { mutableStateOf(currentHeight.toFloat()) }
    AlertDialog(
        onDismissRequest = onClose,
        title = { Text("Resize widget") },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                if (width.resizable) SizeSlider("Width", width, w) { w = it }
                if (height.resizable) SizeSlider("Height", height, h) { h = it }
                TextButton(onClick = { w = width.initial.toFloat(); h = height.initial.toFloat() }) { Text("Reset size") }
            }
        },
        confirmButton = { TextButton(onClick = { onApply(w.roundToInt(), h.roundToInt()) }) { Text("Apply") } },
        dismissButton = { TextButton(onClick = onClose) { Text("Cancel") } }
    )
}

@Composable
private fun SizeSlider(label: String, axis: WidgetAxis, value: Float, onChange: (Float) -> Unit) {
    Text("$label · ${value.roundToInt()} dp")
    Slider(
        value = value.coerceIn(axis.minimum.toFloat(), axis.maximum.toFloat()),
        onValueChange = onChange,
        valueRange = axis.minimum.toFloat()..axis.maximum.toFloat(),
        modifier = Modifier.semantics { contentDescription = label }
    )
}
