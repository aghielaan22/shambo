package com.aghielaan22.shambo.folders

import android.graphics.Bitmap
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.Button
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.aghielaan22.shambo.appearance.GlassBottomSheet
import com.aghielaan22.shambo.apps.AppCatalog
import com.aghielaan22.shambo.apps.LauncherApp
import com.aghielaan22.shambo.ui.components.terminalFieldColors
import com.aghielaan22.shambo.ui.theme.TerminalPalette

internal sealed interface FolderRequest {
    data object Browse : FolderRequest
    data class Open(val id: String) : FolderRequest
    data class Add(val entry: FolderEntry) : FolderRequest
}

private enum class FolderEdit { CREATE, RENAME, ADD_APPS, ORDER, DELETE }

@OptIn(ExperimentalMaterial3Api::class)
@Composable
internal fun FolderSheet(
    request: FolderRequest,
    controller: FolderController,
    catalog: AppCatalog,
    palette: TerminalPalette,
    loadIcon: suspend (LauncherApp) -> Bitmap?,
    onOpen: (FolderEntry) -> String?,
    onDismiss: () -> Unit
) {
    val sheet = rememberModalBottomSheetState(skipPartiallyExpanded = true)
    val folders = controller.folders
    var entryHandled by rememberSaveable { mutableStateOf(false) }
    val incoming = (request as? FolderRequest.Add)?.entry.takeUnless { entryHandled }
    var folderId by rememberSaveable { mutableStateOf((request as? FolderRequest.Open)?.id) }
    var edit by rememberSaveable { mutableStateOf<FolderEdit?>(null) }
    var error by rememberSaveable { mutableStateOf<String?>(null) }
    val folder = folders.firstOrNull { it.id == folderId }
    val choosing = incoming != null && folderId == null

    fun show(mode: FolderEdit?) {
        error = null
        edit = mode
    }

    fun change(action: () -> Unit) {
        error = try {
            action()
            null
        } catch (failure: IllegalArgumentException) {
            failure.message ?: "Check the folder and try again."
        } catch (_: RuntimeException) {
            "Could not save your folders."
        }
    }

    GlassBottomSheet(palette, sheet, onDismiss) {
        Column(
            Modifier.fillMaxWidth().heightIn(max = 650.dp).fillMaxHeight(.86f)
                .padding(start = 16.dp, end = 16.dp, bottom = 14.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                val title = when (edit) {
                    FolderEdit.CREATE -> "New folder"
                    FolderEdit.RENAME -> "Rename folder"
                    FolderEdit.ADD_APPS -> "Add apps"
                    FolderEdit.ORDER -> "Edit folder"
                    FolderEdit.DELETE -> "Delete folder"
                    null -> folder?.name ?: if (choosing) "Add to folder" else "Folders"
                }
                Text(title, Modifier.weight(1f), style = MaterialTheme.typography.titleLarge,
                    maxLines = 2, overflow = TextOverflow.Ellipsis)
                TextButton(onClick = onDismiss) { Text("Close") }
            }
            (error ?: controller.storageError)?.let { Text(it, color = MaterialTheme.colorScheme.error) }
            when {
                edit == FolderEdit.CREATE || edit == FolderEdit.RENAME -> {
                    val creating = edit == FolderEdit.CREATE
                    key(edit, folder?.id) {
                        FolderNameEditor(if (creating) "" else folder?.name.orEmpty(), palette, { show(null) }) { name ->
                            change {
                                if (creating) {
                                    folderId = controller.create(name, incoming.takeIf { choosing }).id
                                    entryHandled = true
                                } else if (folder != null) controller.rename(folder.id, name)
                                edit = null
                            }
                        }
                    }
                }
                folder == null -> {
                    if (choosing) Text(incoming.label, style = MaterialTheme.typography.bodyLarge)
                    if (folders.isEmpty()) Text("Create a folder to group apps and shortcuts.", color = palette.muted)
                    OutlinedButton(onClick = { show(FolderEdit.CREATE) }, enabled = controller.storageError == null) {
                        Text("New folder")
                    }
                    LazyColumn(Modifier.weight(1f)) {
                        items(folders, key = { it.id }) { target ->
                            val containsEntry = incoming != null && target.entries.any { it.key == incoming.key }
                            TextButton(
                                onClick = {
                                    change {
                                        if (choosing) {
                                            controller.add(target.id, listOf(incoming))
                                            entryHandled = true
                                        }
                                        folderId = target.id
                                    }
                                },
                                modifier = Modifier.fillMaxWidth(),
                                enabled = !choosing || !containsEntry
                            ) {
                                Text(target.name, Modifier.weight(1f))
                                Text(if (choosing && containsEntry) "Added" else "${target.entries.size}")
                            }
                        }
                    }
                }
                edit == FolderEdit.ADD_APPS -> {
                    val installed = (catalog as? AppCatalog.Ready)?.apps
                    if (installed == null) Text("The app list is unavailable.", color = palette.muted)
                    else FolderAppsPicker(folder, installed, palette, Modifier.weight(1f)) { selected ->
                        change {
                            controller.add(folder.id, selected.map(LauncherApp::folderEntry))
                            edit = null
                        }
                    }
                    TextButton(onClick = { show(null) }) { Text("Cancel") }
                }
                edit == FolderEdit.DELETE -> {
                    Text("Remove “${folder.name}” and its entries from SHAMBO?")
                    FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Button(onClick = {
                            change {
                                controller.remove(folder.id)
                                folderId = null
                                edit = null
                            }
                        }) { Text("Delete folder") }
                        TextButton(onClick = { show(null) }) { Text("Cancel") }
                    }
                }
                else -> {
                    val ordering = edit == FolderEdit.ORDER
                    FlowRow(horizontalArrangement = Arrangement.spacedBy(5.dp)) {
                        if (ordering) {
                            TextButton(onClick = { show(null) }) { Text("Done") }
                            TextButton(onClick = { show(FolderEdit.RENAME) }) { Text("Rename") }
                            TextButton(onClick = { show(FolderEdit.DELETE) }) { Text("Delete…") }
                        } else {
                            OutlinedButton(onClick = { show(FolderEdit.ADD_APPS) }) { Text("Add apps") }
                            TextButton(onClick = { show(FolderEdit.ORDER) }) { Text("Edit") }
                            TextButton(onClick = { folderId = null; error = null }) { Text("All folders") }
                        }
                    }
                    if (folder.entries.isEmpty()) Text("This folder is empty.", color = palette.muted)
                    FolderEntries(
                        folder, catalog, palette, ordering, Modifier.weight(1f), loadIcon,
                        onLaunch = { entry ->
                            error = onOpen(entry)
                            if (error == null) onDismiss()
                        },
                        onMove = { entry, offset -> change { controller.move(folder.id, entry.key, offset) } },
                        onRemove = { entry -> change { controller.removeEntry(folder.id, entry.key) } }
                    )
                }
            }
        }
    }
}

@Composable
private fun FolderNameEditor(
    initial: String, palette: TerminalPalette, onCancel: () -> Unit, onSave: (String) -> Unit
) {
    var name by rememberSaveable { mutableStateOf(initial) }
    OutlinedTextField(
        value = name,
        onValueChange = { name = it.take(MAX_FOLDER_NAME_LENGTH) },
        label = { Text("Folder name") },
        singleLine = true,
        modifier = Modifier.fillMaxWidth(),
        colors = terminalFieldColors(palette)
    )
    FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        Button(onClick = { onSave(name) }, enabled = name.isNotBlank()) { Text("Save") }
        TextButton(onClick = onCancel) { Text("Cancel") }
    }
}
