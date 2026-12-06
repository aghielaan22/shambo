package com.aghielaan22.shambo.widgets

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.produceState
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.compose.LocalLifecycleOwner
import androidx.lifecycle.repeatOnLifecycle
import com.aghielaan22.shambo.features.FeatureController
import com.aghielaan22.shambo.features.WorkspaceData
import com.aghielaan22.shambo.handoff.openDirections
import com.aghielaan22.shambo.ui.theme.TerminalPalette
import java.time.LocalDate
import java.time.format.DateTimeFormatter
import java.time.format.FormatStyle
import kotlinx.coroutines.delay

@Composable
internal fun HandoffCard(
    widget: HomeWidget,
    data: WorkspaceData?,
    features: FeatureController,
    palette: TerminalPalette,
    onOpenInLauncher: () -> Unit
) {
    val today = rememberToday()
    when (widget) {
        is HomeWidget.Event -> EventCard(widget, data, features, palette, today, onOpenInLauncher)
        is HomeWidget.Reminder -> ReminderCard(widget, data, features, palette, today, onOpenInLauncher)
        is HomeWidget.Android, is HomeWidget.AppCard -> Unit
    }
}

@Composable
private fun EventCard(
    widget: HomeWidget.Event, data: WorkspaceData?, features: FeatureController, palette: TerminalPalette, today: LocalDate,
    onOpenInLauncher: () -> Unit
) {
    val context = LocalContext.current
    CardTitle("Event countdown", widget.title, palette)
    val days = daysUntil(widget.date, today)
    val status = when {
        days == 0L -> "Today"
        days == 1L -> "Tomorrow"
        days > 1L -> "In $days days"
        else -> "Date passed"
    }
    val time = widget.time?.format(DateTimeFormatter.ofLocalizedTime(FormatStyle.SHORT))
    Text(listOfNotNull(status, widget.date.display(), time).joinToString(" · "), color = palette.secondary)
    if (widget.location.isNotBlank()) Text(widget.location)
    FlowRow(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(4.dp)) {
        if (widget.location.isNotBlank()) {
            OutlinedButton(onClick = {
                if (!openDirections(context, widget.location)) features.notice("No app could open directions.")
            }) { Text("Directions") }
        }
        if (data?.items?.any { it.id == widget.sourceId } == true) {
            TextButton(onClick = { onOpenInLauncher(); features.openHomeItem(widget.sourceId) }) { Text("Source photo") }
        }
    }
}

@Composable
private fun ReminderCard(
    widget: HomeWidget.Reminder, data: WorkspaceData?, features: FeatureController, palette: TerminalPalette, today: LocalDate,
    onOpenInLauncher: () -> Unit
) {
    val item = data?.items?.firstOrNull { it.id == widget.itemId }
    if (item == null) {
        Text(if (data == null) "Loading reminder…" else "Reminder unavailable", color = palette.secondary)
        return
    }
    CardTitle("Reminder", item.title, palette)
    val date = runCatching { LocalDate.parse(item.dueOn) }.getOrNull()
    val status = when {
        date == null -> null
        date.isBefore(today) -> "Overdue · ${date.display()}"
        date == today -> "Due today"
        else -> "Due ${date.display()}"
    }
    val workspace = data.spaces.firstOrNull { it.id == item.workspaceId }?.name
    listOfNotNull(status, workspace).joinToString(" · ").takeIf(String::isNotBlank)?.let {
        Text(it, color = palette.secondary)
    }
    FlowRow(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(4.dp)) {
        OutlinedButton(onClick = { onOpenInLauncher(); features.focusOnReminder(item.id) }) { Text("Focus") }
        TextButton(onClick = { onOpenInLauncher(); features.openHomeItem(item.id) }) { Text("Open reminder") }
        if (item.sourceItemId.isNotBlank() && data.items.any { it.id == item.sourceItemId }) {
            TextButton(onClick = { onOpenInLauncher(); features.openHomeItem(item.sourceItemId) }) { Text("Source photo") }
        }
    }
}

@Composable
private fun CardTitle(label: String, title: String, palette: TerminalPalette) {
    Text(label, style = MaterialTheme.typography.labelMedium, color = palette.primary)
    Text(title, style = MaterialTheme.typography.titleLarge)
}

@Composable
private fun rememberToday(): LocalDate {
    val lifecycle = LocalLifecycleOwner.current.lifecycle
    val today by produceState(LocalDate.now(), lifecycle) {
        lifecycle.repeatOnLifecycle(Lifecycle.State.STARTED) {
            while (true) {
                value = LocalDate.now()
                delay(30_000L)
            }
        }
    }
    return today
}

private fun LocalDate.display(): String = format(DateTimeFormatter.ofLocalizedDate(FormatStyle.MEDIUM))
