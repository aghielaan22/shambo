package com.aghielaan22.shambo.deck

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import com.aghielaan22.shambo.appearance.LocalAppearance
import com.aghielaan22.shambo.appearance.glassSurface
import com.aghielaan22.shambo.features.WorkspaceData
import com.aghielaan22.shambo.launcher.LauncherViewModel
import com.aghielaan22.shambo.system.rememberSystemReadings
import com.aghielaan22.shambo.ui.components.TerminalCard
import com.aghielaan22.shambo.ui.theme.TerminalPalette
import com.aghielaan22.shambo.widgets.HomeWidget
import com.aghielaan22.shambo.widgets.HomeWidgetSection
import com.aghielaan22.shambo.widgets.WidgetPlacement

@Composable
internal fun ControlDeck(
    model: LauncherViewModel,
    data: WorkspaceData?,
    palette: TerminalPalette,
    onClose: () -> Unit,
    onCommand: (String) -> Unit,
    onConfigureWidget: (HomeWidget.Android) -> Unit
) {
    val appearance = LocalAppearance.current
    val context = LocalContext.current
    val snapshot by rememberSystemReadings(model::loadSystem)
    var editing by rememberSaveable { mutableStateOf(false) }
    var error by rememberSaveable { mutableStateOf<String?>(null) }
    val hasWidgets = model.homeWidgets.layout.placements.values.any { it == WidgetPlacement.Deck }
    val back: () -> Unit = { if (editing) editing = false else onClose() }
    BackHandler(onBack = back)

    Box(Modifier.fillMaxSize().safeDrawingPadding(), contentAlignment = Alignment.TopCenter) {
        Column(Modifier.widthIn(max = 680.dp).fillMaxSize().padding(horizontal = appearance.horizontalGutter.dp)) {
            Row(
                Modifier.fillMaxWidth().glassSurface(palette, minimumOpacity = .6f).padding(horizontal = 12.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text("Control Deck", style = MaterialTheme.typography.headlineSmall, color = palette.text,
                    modifier = Modifier.weight(1f).semantics { heading() })
                TextButton(onClick = back) { Text(if (editing) "Done" else "Close") }
            }
            Column(
                Modifier.fillMaxWidth().weight(1f).verticalScroll(rememberScrollState())
                    .padding(vertical = appearance.sectionGap.dp),
                verticalArrangement = Arrangement.spacedBy(appearance.sectionGap.dp)
            ) {
                model.features.message?.let { Text(it, color = palette.secondary) }
                if (!editing) {
                    TerminalCard("Device", palette) {
                        val battery = snapshot?.battery?.percent?.let { "$it% battery" }
                        val thermal = snapshot?.thermalStatus?.let { "Thermal · $it" }
                        val readings = listOfNotNull(battery, thermal)
                        if (readings.isNotEmpty()) Text(readings.joinToString("   ·   "), color = palette.secondary)
                        val settingDetails = mapOf(
                            DeckSetting.INTERNET to snapshot?.network?.transport,
                            DeckSetting.BATTERY_SAVER to snapshot?.powerSaver?.let { if (it) "On" else "Off" }
                        )
                        DeckSettingsGrid(palette, settingDetails) { setting ->
                            error = if (setting.open(context)) null else "${setting.label} settings are unavailable on this device."
                        }
                        error?.let { Text(it, color = MaterialTheme.colorScheme.error) }
                    }
                }
                Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                    Text("Live widgets", style = MaterialTheme.typography.titleMedium, modifier = Modifier.weight(1f))
                    if (hasWidgets && !editing) TextButton(onClick = { editing = true }) { Text("Edit widgets") }
                }
                HomeWidgetSection(
                    model.homeWidgets, editing, data, model.features, palette, onConfigureWidget,
                    inDeck = true, onOpenInLauncher = onClose
                )
                if (!editing) {
                    TerminalCard("Launcher actions", palette) {
                        FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                            listOf("System monitor" to "system", "Focus timer" to "brief", "Tools" to "tools", "Launcher settings" to "settings")
                                .forEach { (label, command) ->
                                    OutlinedButton(onClick = { onCommand(command) }) { Text(label) }
                                }
                        }
                    }
                    if (!data?.spaces.isNullOrEmpty()) {
                        TerminalCard("Workspaces", palette) {
                            FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                data.spaces.forEach { workspace ->
                                    val active = workspace.id == data.activeId
                                    OutlinedButton(onClick = { model.features.activate(workspace.id) }, enabled = !active) {
                                        Text(if (active) "${workspace.name} · Active" else workspace.name)
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun DeckSettingsGrid(
    palette: TerminalPalette,
    detail: Map<DeckSetting, String?>,
    open: (DeckSetting) -> Unit
) {
    DeckSetting.entries.chunked(2).forEach { row ->
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            row.forEach { setting ->
                OutlinedButton(
                    onClick = { open(setting) },
                    modifier = Modifier.weight(1f).heightIn(min = 54.dp)
                ) {
                    Column(horizontalAlignment = Alignment.CenterHorizontally) {
                        Text(setting.label)
                        detail[setting]?.let { Text(it, style = MaterialTheme.typography.labelSmall, color = palette.secondary) }
                    }
                }
            }
        }
    }
}
