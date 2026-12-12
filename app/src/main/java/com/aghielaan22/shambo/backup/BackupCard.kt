package com.aghielaan22.shambo.backup

import android.net.Uri
import android.os.Handler
import android.os.Looper
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import com.aghielaan22.shambo.ui.components.TerminalCard
import com.aghielaan22.shambo.ui.theme.TerminalPalette
import kotlin.system.exitProcess
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.launch

@Composable
internal fun BackupCard(palette: TerminalPalette) {
    val context = LocalContext.current
    val manager = remember(context) { BackupManager(context) }
    val scope = rememberCoroutineScope()
    val photos = remember(manager) { manager.photoSummary() }
    var includePhotos by remember { mutableStateOf(false) }
    var busy by remember { mutableStateOf(false) }
    var message by remember { mutableStateOf<String?>(null) }
    var pendingRestore by remember { mutableStateOf<Uri?>(null) }

    val createBackup = rememberLauncherForActivityResult(
        ActivityResultContracts.CreateDocument("application/zip")
    ) { uri ->
        if (uri != null) {
            busy = true
            message = "Creating backup..."
            scope.launch {
                message = try {
                    val summary = manager.export(uri, includePhotos)
                    if (includePhotos) "Backup saved with ${summary.photos} photos." else "Backup saved."
                } catch (error: CancellationException) {
                    throw error
                } catch (error: Exception) {
                    "Could not create the backup: ${error.message ?: "unknown error"}"
                } finally {
                    busy = false
                }
            }
        }
    }
    val chooseBackup = rememberLauncherForActivityResult(ActivityResultContracts.OpenDocument()) { uri ->
        if (uri != null) pendingRestore = uri
    }

    TerminalCard("Backup and restore", palette) {
        Text(
            "Saves folders, dock, appearance, workspaces, Money and widget cards to a file you choose. " +
                "Android widgets are not included because they are tied to this phone.",
            color = palette.muted
        )
        Row(
            Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            Text("Include capture photos (${photoSize(photos)})", Modifier.weight(1f))
            Switch(checked = includePhotos, onCheckedChange = { includePhotos = it }, enabled = !busy)
        }
        OutlinedButton(
            enabled = !busy,
            onClick = { createBackup.launch(backupFileName(System.currentTimeMillis())) }
        ) { Text("Create backup") }
        OutlinedButton(
            enabled = !busy,
            onClick = {
                chooseBackup.launch(arrayOf("application/zip", "application/x-zip-compressed", "application/octet-stream"))
            }
        ) { Text("Restore from backup") }
        message?.let { Text(it) }
    }

    pendingRestore?.let { uri ->
        AlertDialog(
            onDismissRequest = { pendingRestore = null },
            title = { Text("Restore this backup?") },
            text = {
                Text(
                    "Everything the backup contains replaces your current folders, dock, appearance, " +
                        "workspaces, Money and widget cards. SHAMBO will restart afterwards."
                )
            },
            confirmButton = {
                TextButton(onClick = {
                    pendingRestore = null
                    busy = true
                    message = "Restoring..."
                    scope.launch {
                        try {
                            manager.restore(uri)
                            message = "Backup restored. SHAMBO is restarting..."
                            Handler(Looper.getMainLooper()).postDelayed({ exitProcess(0) }, 1500)
                        } catch (error: CancellationException) {
                            throw error
                        } catch (error: Exception) {
                            message = "Could not restore: ${error.message ?: "unknown error"}"
                            busy = false
                        }
                    }
                }) { Text("Restore") }
            },
            dismissButton = { TextButton(onClick = { pendingRestore = null }) { Text("Cancel") } }
        )
    }
}

private fun photoSize(summary: PhotoSummary): String {
    if (summary.count == 0) return "none saved"
    val megabytes = summary.bytes / (1024 * 1024)
    val size = if (megabytes == 0L) "under 1 MB" else "$megabytes MB"
    return "${summary.count} photos, $size"
}
