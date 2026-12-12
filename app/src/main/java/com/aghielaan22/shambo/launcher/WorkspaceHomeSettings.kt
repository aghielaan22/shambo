package com.aghielaan22.shambo.launcher

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.selection.toggleable
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.unit.dp
import com.aghielaan22.shambo.features.Workspace
import com.aghielaan22.shambo.ui.components.TerminalCard
import com.aghielaan22.shambo.ui.theme.TerminalPalette

@Composable
internal fun WorkspaceHomeSettings(
    workspace: Workspace,
    palette: TerminalPalette,
    onWorkspaceDock: (Boolean) -> Unit,
    onSharedPins: (Boolean) -> Unit
) {
    TerminalCard("Home · ${workspace.name}", palette) {
        HomeProfileSwitch("Use a workspace dock", workspace.home.useWorkspaceDock, onWorkspaceDock)
        HomeProfileSwitch("Show shared pinned actions", workspace.home.includeSharedPins, onSharedPins)
    }
}

@Composable
private fun HomeProfileSwitch(label: String, checked: Boolean, onChange: (Boolean) -> Unit) {
    Row(
        modifier = Modifier.fillMaxWidth().heightIn(min = 48.dp)
            .toggleable(value = checked, role = Role.Switch, onValueChange = onChange),
        horizontalArrangement = Arrangement.spacedBy(12.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        Text(label, modifier = Modifier.weight(1f))
        Switch(checked = checked, onCheckedChange = null)
    }
}
