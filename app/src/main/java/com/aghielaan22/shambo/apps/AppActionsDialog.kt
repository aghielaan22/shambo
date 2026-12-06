package com.aghielaan22.shambo.apps

import android.content.Context
import android.content.Intent
import android.net.Uri
import android.provider.Settings
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.produceState
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import com.aghielaan22.shambo.folders.FolderEntry
import com.aghielaan22.shambo.folders.folderEntry

@Composable
internal fun AppActionsDialog(
    app: LauncherApp,
    inDock: Boolean,
    shortcuts: AppShortcuts,
    onClose: () -> Unit,
    onAddToFolder: (FolderEntry) -> Unit,
    onPin: () -> Unit,
    onToggleDock: () -> Unit,
    onDefaultHomeSettings: () -> Unit
) {
    val context = LocalContext.current
    val published by produceState<ShortcutList>(ShortcutList.Loading, app.component, shortcuts) {
        value = shortcuts.load(app)
    }
    var error by remember(app.component) { mutableStateOf<String?>(null) }
    AlertDialog(
        onDismissRequest = onClose,
        title = { Text(app.label) },
        text = {
            Column(Modifier.verticalScroll(rememberScrollState()), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                when (val result = published) {
                    ShortcutList.Loading -> Text("Loading app shortcuts…")
                    ShortcutList.HomeRequired -> {
                        Text("Set SHAMBO as your default Home app to see Android app shortcuts.")
                        TextButton(onClick = onDefaultHomeSettings) { Text("Launcher settings") }
                    }
                    ShortcutList.Unavailable -> Text("App shortcuts are unavailable.")
                    is ShortcutList.Available -> if (result.shortcuts.isNotEmpty()) {
                        Text("App shortcuts", style = MaterialTheme.typography.titleSmall)
                        result.shortcuts.forEach { shortcut ->
                            Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                                TextButton(modifier = Modifier.weight(1f), onClick = {
                                    error = shortcuts.open(shortcut).errorFor(shortcut.label)
                                    if (error == null) onClose()
                                }) { Text(shortcut.label) }
                                TextButton(
                                    onClick = { onAddToFolder(FolderEntry.Shortcut(shortcut)) },
                                    modifier = Modifier.semantics { contentDescription = "Add ${shortcut.label} to folder" }
                                ) { Text("Add") }
                            }
                        }
                    }
                }
                error?.let { Text(it, color = MaterialTheme.colorScheme.error) }
                OutlinedButton(onClick = { onAddToFolder(app.folderEntry()) }, modifier = Modifier.fillMaxWidth()) {
                    Text("Add to folder")
                }
                OutlinedButton(onClick = onToggleDock, modifier = Modifier.fillMaxWidth()) {
                    Text(if (inDock) "Remove from dock" else "Add to dock")
                }
                OutlinedButton(onClick = onPin, modifier = Modifier.fillMaxWidth()) { Text("Pin to Home") }
                OutlinedButton(onClick = {
                    if (openApplicationDetails(context, app.packageName)) onClose()
                    else error = "Could not open App info."
                }, modifier = Modifier.fillMaxWidth()) { Text("App info") }
            }
        },
        confirmButton = { TextButton(onClick = onClose) { Text("Close") } }
    )
}

private fun openApplicationDetails(context: Context, packageName: String): Boolean = runCatching {
    val uri = Uri.fromParts("package", packageName, null)
    context.startActivity(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, uri))
}.isSuccess
