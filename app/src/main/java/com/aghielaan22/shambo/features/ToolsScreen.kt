package com.aghielaan22.shambo.features

import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import com.aghielaan22.shambo.ui.components.TerminalCard
import com.aghielaan22.shambo.ui.theme.TerminalPalette

@Composable
internal fun ToolsScreen(palette: TerminalPalette, controller: FeatureController) {
    TerminalCard("Everyday tools", palette) {
        OutlinedButton(onClick = { controller.show(FeaturePage.Money(parent = FeaturePage.Tools)) }, modifier = Modifier.fillMaxWidth()) {
            Text("Money")
        }
        OutlinedButton(onClick = { controller.show(FeaturePage.SplitBill(FeaturePage.Tools)) }, modifier = Modifier.fillMaxWidth()) {
            Text("Split bill")
        }
        OutlinedButton(onClick = { controller.show(FeaturePage.Calculator(FeaturePage.Tools)) }, modifier = Modifier.fillMaxWidth()) {
            Text("Calculator")
        }
    }
    TerminalCard("Capture and focus", palette) {
        OutlinedButton(onClick = { controller.show(FeaturePage.BigBrother()) }, modifier = Modifier.fillMaxWidth()) { Text("Big Brother") }
        OutlinedButton(onClick = { controller.show(FeaturePage.Brief) }, modifier = Modifier.fillMaxWidth()) { Text("Briefing and focus") }
        OutlinedButton(
            onClick = { controller.show(FeaturePage.Pet(FeaturePage.Tools)) },
            modifier = Modifier.fillMaxWidth()
        ) { Text("Unlock Pet") }
    }
}
