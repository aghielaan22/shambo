package com.aghielaan22.shambo.launcher

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.aghielaan22.shambo.appearance.HomeSection
import com.aghielaan22.shambo.appearance.LocalAppearance
import com.aghielaan22.shambo.features.FeatureController
import com.aghielaan22.shambo.features.ItemKind
import com.aghielaan22.shambo.features.SavedItem
import com.aghielaan22.shambo.features.WorkspaceData
import com.aghielaan22.shambo.system.SystemSnapshot
import com.aghielaan22.shambo.ui.components.TerminalCard
import com.aghielaan22.shambo.ui.theme.TerminalPalette

@Composable
internal fun HomePanel(
    palette: TerminalPalette,
    loadSystem: suspend () -> SystemSnapshot,
    workspaceData: WorkspaceData?,
    controller: FeatureController,
    onCommand: (String) -> Unit,
    editing: Boolean,
    folders: @Composable () -> Unit,
    widgets: @Composable () -> Unit
) {
    val a = LocalAppearance.current
    val active = workspaceData?.active
    Column(verticalArrangement = Arrangement.spacedBy(a.sectionGap.dp)) {
        a.order.filter { it !in a.hidden || editing && (it == HomeSection.WIDGETS || it == HomeSection.FOLDERS) }.forEach { section ->
            key(section) {
                when (section) {
                    HomeSection.CLOCK -> HomeClock(palette)
                    HomeSection.READINGS -> HomeReadings(palette, loadSystem)
                    HomeSection.RESUME -> if (active != null) {
                        TerminalCard("Current workspace", palette) {
                            Text(active.name, style = MaterialTheme.typography.titleMedium)
                            if (active.next.isNotBlank()) Text(active.next)
                            OutlinedButton(onClick = { onCommand("resume") }) { Text("Resume") }
                        }
                    }
                    HomeSection.PINS -> {
                        val pins = workspaceData?.items.orEmpty().filter {
                            it.kind == ItemKind.ACTION && (it.workspaceId.isBlank() || it.workspaceId == active?.id)
                        }
                        HomePins(pins, palette, controller, onCommand)
                    }
                    HomeSection.COMMANDS -> HomeCommands(palette, onCommand)
                    HomeSection.WIDGETS -> widgets()
                    HomeSection.FOLDERS -> folders()
                }
            }
        }
        controller.message?.let { Text(it, color = palette.secondary) }
    }
}

@Composable
private fun HomePins(
    pins: List<SavedItem>, palette: TerminalPalette, controller: FeatureController, onCommand: (String) -> Unit
) {
    var removedPin by remember { mutableStateOf<SavedItem?>(null) }
    var showAllPins by remember { mutableStateOf(false) }
    if (pins.isEmpty() && removedPin == null) return

    TerminalCard("Pinned actions", palette) {
        val pinned = if (showAllPins) pins else pins.take(6)
        pinned.forEach { item ->
            key(item.id) {
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    OutlinedButton(onClick = { onCommand(item.body) }, modifier = Modifier.weight(1f)) { Text(item.title) }
                    TextButton(onClick = {
                        controller.clearNotice()
                        controller.unpin(item) { removedPin = item }
                    }) { Text("Unpin") }
                }
            }
        }
        if (pins.size > 6) {
            TextButton(onClick = { showAllPins = !showAllPins }) {
                Text(if (showAllPins) "Show fewer pins" else "Show all ${pins.size} pins")
            }
        }
        removedPin?.let { pin ->
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text("Unpinned ${pin.title}", modifier = Modifier.weight(1f))
                TextButton(onClick = { controller.restorePin(pin) { removedPin = null } }) { Text("Undo") }
            }
        }
    }
}

@Composable
private fun HomeCommands(palette: TerminalPalette, onCommand: (String) -> Unit) {
    TerminalCard("Quick commands", palette) {
        homeCommands.chunked(2).forEach { pair ->
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                pair.forEach { (label, command) -> QuickCommand(label) { onCommand(command) } }
            }
        }
    }
}

@Composable
private fun RowScope.QuickCommand(label: String, onClick: () -> Unit) {
    OutlinedButton(
        onClick = onClick, modifier = Modifier.weight(1f).heightIn(min = 48.dp),
        shape = MaterialTheme.shapes.small
    ) { Text(label) }
}

private val homeCommands = listOf(
    "Big Brother" to "big brother", "Workspaces" to "workspace",
    "Recipes" to "recipe", "Briefing" to "brief",
    "Tools" to "tools", "Money" to "money",
    "Settings" to "settings", "Split bill" to "split",
    "Apps" to "apps", "Battery" to "battery",
    "Guide" to "guide", "Next palette" to "theme next"
)
