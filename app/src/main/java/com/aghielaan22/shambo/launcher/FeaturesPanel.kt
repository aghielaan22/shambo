package com.aghielaan22.shambo.launcher

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.unit.dp
import com.aghielaan22.shambo.ui.components.TerminalCard
import com.aghielaan22.shambo.ui.theme.TerminalPalette

@Composable
internal fun FeaturesPanel(
    palette: TerminalPalette,
    runCommand: (String) -> Unit,
    onSavedItems: () -> Unit,
    onEditHome: () -> Unit
) {
    TerminalCard("Capture and money", palette) {
        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            FeatureButton("Big Brother") { runCommand("big brother") }
            FeatureButton("Split bill") { runCommand("split") }
            FeatureButton("Money") { runCommand("money") }
            FeatureButton("Calculator") { runCommand("calc") }
            FeatureButton("Scan QR or barcode") { runCommand("big brother scan") }
            FeatureButton("Capture library") { runCommand("big brother library") }
        }
    }
    TerminalCard("Workspaces and focus", palette) {
        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            FeatureButton("Workspaces") { runCommand("workspace") }
            FeatureButton("Recipes") { runCommand("recipe") }
            FeatureButton("Briefing and focus") { runCommand("brief") }
            FeatureButton("Saved items", onSavedItems)
            FeatureButton("Unlock Pet") { runCommand("pet") }

        }
    }
    TerminalCard("Launcher", palette) {
        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            FeatureButton("Control Deck") { runCommand("deck") }
            FeatureButton("Edit Home and widgets", onEditHome)
            FeatureButton("Customize appearance") { runCommand("appearance") }
            FeatureButton("Launcher settings") { runCommand("settings") }
            FeatureButton("Guide") { runCommand("guide") }
        }
    }
}

@Composable
private fun FeatureButton(label: String, onClick: () -> Unit) {
    OutlinedButton(onClick = onClick) { Text(label) }
}
