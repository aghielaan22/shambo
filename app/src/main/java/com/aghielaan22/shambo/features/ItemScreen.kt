package com.aghielaan22.shambo.features

import android.app.DatePickerDialog
import android.content.ClipboardManager
import android.content.ClipData
import android.graphics.Bitmap
import androidx.compose.foundation.Image
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.produceState
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import androidx.core.net.toUri
import androidx.compose.foundation.text.selection.SelectionContainer
import com.aghielaan22.shambo.bigbrother.copyCaptureText
import com.aghielaan22.shambo.handoff.HandoffSheet
import com.aghielaan22.shambo.ui.theme.TerminalPalette
import com.aghielaan22.shambo.widgets.HomeWidget
import java.time.LocalDate

@Composable
internal fun ItemScreen(
    item: SavedItem,
    data: WorkspaceData,
    controller: FeatureController,
    palette: TerminalPalette,
    runCommand: (String) -> Unit,
    onPinWidget: (HomeWidget) -> Boolean
) {
    val context = LocalContext.current
    var title by rememberSaveable(item.id) { mutableStateOf(item.title) }
    var category by rememberSaveable(item.id) { mutableStateOf(item.category) }
    var tags by rememberSaveable(item.id) { mutableStateOf(item.tags.joinToString(", ")) }
    var space by rememberSaveable(item.id) { mutableStateOf(item.workspaceId) }
    var due by rememberSaveable(item.id) { mutableStateOf(item.dueOn) }
    var confirmDelete by rememberSaveable(item.id) { mutableStateOf(false) }
    var showPhotoText by rememberSaveable(item.id) { mutableStateOf(false) }
    var handoffOpen by rememberSaveable(item.id) { mutableStateOf(false) }

    if (item.kind == ItemKind.PHOTO) {
        val file = controller.store.photoFile(item.id)
        val bitmap by produceState<Bitmap?>(null, file) {
            value = controller.captureImages.thumbnail(file.toUri())
        }
        bitmap?.let {
            Image(bitmap = it.asImageBitmap(), contentDescription = item.title,
                modifier = Modifier.fillMaxWidth().heightIn(max = 360.dp))
        }
        if (item.body.isNotBlank()) {
            OutlinedButton(onClick = { handoffOpen = true }) { Text("Handoff") }
            if (handoffOpen) {
                HandoffSheet(
                    sourceText = item.body,
                    sourceTitle = title,
                    sourceItemId = item.id,
                    spaces = data.spaces,
                    defaultWorkspaceId = space,
                    store = controller.store,
                    palette = palette,
                    onSaved = { id ->
                        handoffOpen = false
                        controller.openItem(id)
                    },
                    onClose = { handoffOpen = false },
                    onPinWidget = onPinWidget,
                    onLogReceipt = {
                        handoffOpen = false
                        controller.show(FeaturePage.Money(item.id, controller.page))
                    }
                )
            }
        }
        if (item.suggestion.isNotBlank()) {
            OutlinedButton(onClick = { category = item.suggestion }) {
                Text("Use suggestion · ${item.suggestion}")
            }
        }
    }

    Entry(title, "Title", palette) { title = it.take(80) }
    Entry(category, "Category", palette) { category = it.take(40) }
    if (item.kind == ItemKind.PHOTO) {
        Entry(tags, "Tags separated by commas", palette) { tags = it.take(500) }
        item.suggestedTags.forEach { tag ->
            if (normalizeTags(tags.split(',')).none { it.equals(tag, ignoreCase = true) }) {
                OutlinedButton(onClick = {
                    tags = normalizeTags(tags.split(',') + tag).joinToString(", ")
                }) { Text("Add tag · $tag") }
            }
        }
    }
    WorkspacePicker(data.spaces, space) { space = it }
    if (item.kind != ItemKind.ACTION) {
        OutlinedButton(onClick = {
            val initial = if (due.isBlank()) LocalDate.now() else LocalDate.parse(due)
            DatePickerDialog(context, { _, year, month, day ->
                due = LocalDate.of(year, month + 1, day).toString()
            }, initial.year, initial.monthValue - 1, initial.dayOfMonth).show()
        }) { Text(if (due.isBlank()) "Set reminder date" else "Reminder · $due") }
        if (due.isNotBlank()) OutlinedButton(onClick = { due = "" }) { Text("Remove reminder") }
    }
    Button(enabled = title.isNotBlank(), onClick = {
        controller.updateItem(item.copy(
            title = title.trim(), category = category.trim(), workspaceId = space, dueOn = due,
            tags = normalizeTags(tags.split(','))
        ))
    }) { Text("Save details") }

    if (item.kind == ItemKind.PHOTO) {
        OutlinedButton(onClick = { showPhotoText = !showPhotoText }) {
            Text(if (showPhotoText) "Hide photo text" else "Show photo text")
        }
        if (showPhotoText) {
            val reading = controller.isReadingPhoto(item.id)
            if (item.body.isNotBlank()) {
                SelectionContainer { Text(item.body) }
                OutlinedButton(onClick = { copyCaptureText(context, "Photo text", item.body) }) { Text("Copy text") }
            } else if (!reading) {
                Text("No text saved for this photo.")
            }
            OutlinedButton(enabled = !reading, onClick = { controller.readPhoto(item) }) {
                Text(if (reading) "Reading…" else "Read again")
            }
        }
    }
    val source = data.items.firstOrNull { it.id == item.sourceItemId }
    if (source != null) {
        OutlinedButton(onClick = { controller.openItem(source.id) }) { Text("Open source photo") }
    }
    if (item.kind == ItemKind.NOTE && item.dueOn.isNotBlank()) {
        OutlinedButton(onClick = {
            val added = onPinWidget(HomeWidget.Reminder(item.id))
            controller.notice(if (added) "Reminder pinned to Home." else "Could not pin the reminder. Try again.")
        }) { Text("Pin reminder to Home") }
    }
    if (space.isNotBlank() && item.kind != ItemKind.ACTION) {
        OutlinedButton(onClick = { controller.markNext(item.copy(title = title.trim().ifBlank { item.title }), space) }) {
            Text("Set as next item")
        }
    }

    if (item.kind == ItemKind.ACTION) {
        Button(onClick = { runCommand(item.body) }) { Text("Run ${item.body}") }
        OutlinedButton(onClick = { controller.unpin(item) { controller.back() } }) { Text("Unpin") }
    } else if (item.kind != ItemKind.PHOTO) {
        Text(item.body)
        if (webAddress(item.body) != null) {
            OutlinedButton(onClick = {
                if (!openWeb(context, item.body)) controller.notice("No app could open this link.")
            }) { Text("Open link") }
        }
        OutlinedButton(onClick = {
            context.getSystemService(ClipboardManager::class.java)?.setPrimaryClip(ClipData.newPlainText(item.title, item.body))
        }) { Text("Copy") }
    }
    if (item.kind != ItemKind.ACTION) {
        OutlinedButton(onClick = { confirmDelete = true }) { Text("Delete saved item") }
        if (confirmDelete) AlertDialog(
            onDismissRequest = { confirmDelete = false },
            title = { Text("Delete ${item.title}?") },
            text = { Text("This removes the saved item from SHAMBO.") },
            confirmButton = {
                TextButton(onClick = {
                    confirmDelete = false
                    controller.deleteItem(item.id)
                }) { Text("Delete") }
            },
            dismissButton = { TextButton(onClick = { confirmDelete = false }) { Text("Cancel") } }
        )
    }
}
