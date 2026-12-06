package com.aghielaan22.shambo.folders

import android.graphics.Bitmap
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.selection.toggleable
import androidx.compose.material3.Button
import androidx.compose.material3.Checkbox
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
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
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.aghielaan22.shambo.apps.AppCatalog
import com.aghielaan22.shambo.apps.LauncherApp
import com.aghielaan22.shambo.apps.LauncherAppIcon
import com.aghielaan22.shambo.ui.components.TerminalDivider
import com.aghielaan22.shambo.ui.components.terminalFieldColors
import com.aghielaan22.shambo.ui.theme.TerminalPalette

@Composable
internal fun FolderEntries(
    folder: AppFolder,
    catalog: AppCatalog,
    palette: TerminalPalette,
    ordering: Boolean,
    modifier: Modifier,
    loadIcon: suspend (LauncherApp) -> Bitmap?,
    onLaunch: (FolderEntry) -> Unit,
    onMove: (FolderEntry, Int) -> Unit,
    onRemove: (FolderEntry) -> Unit
) {
    val apps = (catalog as? AppCatalog.Ready)?.apps.orEmpty()
    val byComponent = remember(apps) { apps.associateBy { it.component } }
    val byPackage = remember(apps) { apps.associateBy { it.packageName } }
    LazyColumn(modifier.fillMaxWidth()) {
        itemsIndexed(folder.entries, key = { _, entry -> entry.key }) { index, entry ->
            val app = when (entry) {
                is FolderEntry.App -> byComponent[entry.component]
                is FolderEntry.Shortcut -> byPackage[entry.action.packageName]
            }
            val title = if (entry is FolderEntry.App) app?.label ?: entry.label else entry.label
            Column {
                Row(
                    Modifier.fillMaxWidth().heightIn(min = 52.dp)
                        .then(if (ordering) Modifier else Modifier.clickable(role = Role.Button) { onLaunch(entry) })
                        .padding(vertical = 6.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    if (app != null) LauncherAppIcon(app, palette, loadIcon, Modifier.size(34.dp))
                    Column(Modifier.weight(1f)) {
                        Text(title, maxLines = 2, overflow = TextOverflow.Ellipsis)
                        val detail = when {
                            entry is FolderEntry.Shortcut -> "App shortcut" + (app?.let { " · ${it.label}" } ?: "")
                            app == null && catalog is AppCatalog.Ready -> "App unavailable"
                            else -> null
                        }
                        detail?.let { Text(it, color = palette.muted, style = MaterialTheme.typography.bodySmall) }
                    }
                }
                if (ordering) {
                    Row {
                        EntryAction("↑", "Move $title up", index > 0) { onMove(entry, -1) }
                        EntryAction("↓", "Move $title down", index < folder.entries.lastIndex) { onMove(entry, 1) }
                        EntryAction("Remove", "Remove $title from folder") { onRemove(entry) }
                    }
                }
                TerminalDivider(palette.line)
            }
        }
    }
}

@Composable
private fun EntryAction(label: String, description: String, enabled: Boolean = true, onClick: () -> Unit) {
    TextButton(onClick = onClick, enabled = enabled, modifier = Modifier.semantics { contentDescription = description }) {
        Text(label)
    }
}

@Composable
internal fun FolderAppsPicker(
    folder: AppFolder,
    installed: List<LauncherApp>,
    palette: TerminalPalette,
    modifier: Modifier,
    onAdd: (List<LauncherApp>) -> Unit
) {
    var query by rememberSaveable { mutableStateOf("") }
    var selected by rememberSaveable { mutableStateOf(arrayListOf<String>()) }
    val alreadyAdded = remember(folder.entries) {
        folder.entries.filterIsInstance<FolderEntry.App>().mapTo(mutableSetOf()) { it.component }
    }
    val available = remember(installed, alreadyAdded) { installed.filterNot { it.component in alreadyAdded } }
    val filtered = remember(available, query) { available.filter { it.matches(query.trim()) } }
    val selectedApps = remember(available, selected) {
        val byComponent = available.associateBy { it.component }
        selected.mapNotNull(byComponent::get)
    }
    Column(modifier, verticalArrangement = Arrangement.spacedBy(6.dp)) {
        OutlinedTextField(
            query, { query = it }, label = { Text("Search apps to add") }, singleLine = true,
            modifier = Modifier.fillMaxWidth(), colors = terminalFieldColors(palette)
        )
        if (filtered.isEmpty()) Text(if (available.isEmpty()) "All installed apps are already in this folder." else "No matching apps.")
        LazyColumn(Modifier.weight(1f)) {
            items(filtered, key = { it.component }) { app ->
                val checked = app.component in selected
                Row(
                    Modifier.fillMaxWidth().heightIn(min = 48.dp)
                        .toggleable(checked, role = Role.Checkbox) { add ->
                            selected = ArrayList(if (add) selected + app.component else selected - app.component)
                        },
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Checkbox(checked = checked, onCheckedChange = null)
                    Text(app.label, Modifier.padding(start = 10.dp))
                }
            }
        }
        Button(onClick = { onAdd(selectedApps) }, enabled = selectedApps.isNotEmpty()) {
            Text(if (selectedApps.size == 1) "Add 1 app" else "Add ${selectedApps.size} apps")
        }
    }
}
