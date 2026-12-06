package com.aghielaan22.shambo.folders

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.heightIn
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.aghielaan22.shambo.ui.components.TerminalCard
import com.aghielaan22.shambo.ui.theme.TerminalPalette

@Composable
internal fun HomeFolders(
    folders: List<AppFolder>,
    editing: Boolean,
    palette: TerminalPalette,
    onOpen: (FolderRequest) -> Unit
) {
    if (folders.isEmpty() && !editing) return
    TerminalCard("Folders", palette) {
        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            folders.forEach { folder ->
                OutlinedButton(
                    onClick = { onOpen(FolderRequest.Open(folder.id)) },
                    modifier = Modifier.heightIn(min = 48.dp)
                ) { Text(folder.name) }
            }
        }
        if (editing) TextButton(onClick = { onOpen(FolderRequest.Browse) }) { Text("Manage folders") }
    }
}
