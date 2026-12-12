package com.aghielaan22.shambo.palette

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.aghielaan22.shambo.apps.LauncherApp
import com.aghielaan22.shambo.features.SavedItem
import com.aghielaan22.shambo.features.Workspace

@Composable
internal fun SearchAppActions(
    app: LauncherApp,
    inDock: Boolean,
    onClose: () -> Unit,
    onDock: () -> Unit,
    onPin: () -> Unit
) {
    AlertDialog(
        onDismissRequest = onClose,
        title = { Text(app.label) },
        text = {
            Column(
                modifier = Modifier.verticalScroll(rememberScrollState()),
                verticalArrangement = Arrangement.spacedBy(6.dp)
            ) {
                OutlinedButton(onClick = onDock, modifier = Modifier.fillMaxWidth()) {
                    Text(if (inDock) "Remove from dock" else "Add to dock")
                }
                OutlinedButton(onClick = onPin, modifier = Modifier.fillMaxWidth()) {
                    Text("Pin to Home")
                }
            }
        },
        confirmButton = { TextButton(onClick = onClose) { Text("Close") } }
    )
}

@Composable
internal fun MoveSearchItem(
    item: SavedItem,
    workspaces: List<Workspace>,
    onClose: () -> Unit,
    onMove: (String) -> Unit
) {
    AlertDialog(
        onDismissRequest = onClose,
        title = { Text("Move ${item.title}", maxLines = 2, overflow = TextOverflow.Ellipsis) },
        text = {
            LazyColumn(Modifier.fillMaxWidth().heightIn(max = 280.dp)) {
                item {
                    TextButton(
                        onClick = { onMove("") }, enabled = item.workspaceId.isNotEmpty(),
                        modifier = Modifier.fillMaxWidth()
                    ) { Text(if (item.workspaceId.isEmpty()) "Inbox · Current location" else "Inbox") }
                }
                items(workspaces, key = { it.id }) { workspace ->
                    val isCurrent = workspace.id == item.workspaceId
                    TextButton(
                        onClick = { onMove(workspace.id) }, enabled = !isCurrent,
                        modifier = Modifier.fillMaxWidth()
                    ) { Text(if (isCurrent) "${workspace.name} · Current location" else workspace.name) }
                }
            }
        },
        confirmButton = { TextButton(onClick = onClose) { Text("Cancel") } }
    )
}
