package com.aghielaan22.shambo.features

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.material3.Button
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.aghielaan22.shambo.console.TerminalCommandEngine
import com.aghielaan22.shambo.ui.theme.TerminalPalette

@Composable
internal fun WorkspaceScreen(
    page: FeaturePage.Workspaces,
    data: WorkspaceData,
    controller: FeatureController,
    palette: TerminalPalette
) {
    val visible = data.spaces.filter { it.name.contains(page.query, true) }
    val active = data.active?.takeIf { it in visible }
    var editingId by rememberSaveable { mutableStateOf<String?>(null) }
    var itemKind by rememberSaveable { mutableStateOf<ItemKind?>(null) }

    when {
        controller.editor && itemKind != null -> {
            val kind = checkNotNull(itemKind)
            var value by rememberSaveable(kind) { mutableStateOf("") }
            Entry(value, if (kind == ItemKind.ACTION) "Command to pin" else "Note", palette, kind == ItemKind.NOTE) {
                value = it.take(2000)
            }
            Button(
                enabled = value.isNotBlank(),
                onClick = {
                    val text = value.trim()
                    if (kind == ItemKind.ACTION && !TerminalCommandEngine.canRun(text)) {
                        controller.notice("Enter a complete SHAMBO command, such as open Camera or battery.")
                    } else {
                        controller.addItem(kind, text.lineSequence().first().take(80), text) {
                            controller.show(page)
                        }
                    }
                }
            ) { Text("Save") }
        }
        controller.editor -> {
            val existing = data.spaces.firstOrNull { it.id == editingId }
            var name by rememberSaveable(editingId) { mutableStateOf(existing?.name ?: page.query) }
            var next by rememberSaveable(editingId) { mutableStateOf(existing?.next.orEmpty()) }
            Entry(name, "Workspace name", palette) { name = it.take(40) }
            Entry(next, "Next action", palette) { next = it.take(160) }
            Button(
                enabled = name.isNotBlank(),
                onClick = {
                    controller.saveWorkspace(existing?.copy(name = name, next = next, nextItemId = existing.nextItemId.takeIf { existing.next == next.trim() }.orEmpty()) ?: Workspace(name = name, next = next))
                }
            ) { Text("Save workspace") }
        }
        else -> {
            Button(onClick = { editingId = null; itemKind = null; controller.edit() }) { Text("New workspace") }
            visible.forEach { space ->
                OutlinedButton(onClick = { controller.activate(space.id) }, modifier = Modifier.fillMaxWidth()) {
                    Text(if (space.id == data.activeId) "${space.name} · Active" else space.name)
                }
            }
            if (active != null) {
                Text(active.next.ifBlank { "Add a next action to make this workspace easy to resume." })
                data.items.firstOrNull { it.id == active.nextItemId }?.let { item ->
                    Button(onClick = { controller.openItem(item.id) }) { Text("Continue · ${item.title}") }
                }
                OutlinedButton(onClick = { editingId = active.id; itemKind = null; controller.edit() }) {
                    Text("Edit next action")
                }
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedButton(onClick = { itemKind = ItemKind.NOTE; controller.edit() }) { Text("New note") }
                    OutlinedButton(onClick = { itemKind = ItemKind.ACTION; controller.edit() }) { Text("Pin command") }
                }
                SavedItems(data.items.filter { it.workspaceId == active.id }, controller::openItem)
            }
            val inbox = data.items.filter { it.workspaceId.isBlank() }
            if (page.query.isBlank() && inbox.isNotEmpty()) {
                Text("Inbox")
                SavedItems(inbox, controller::openItem)
            }
        }
    }
}
