package com.aghielaan22.shambo.handoff

import android.app.DatePickerDialog
import android.app.TimePickerDialog
import android.text.format.DateFormat
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.selection.toggleable
import androidx.compose.foundation.text.selection.SelectionContainer
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.Checkbox
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.SheetValue
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.unit.dp
import com.aghielaan22.shambo.appearance.GlassBottomSheet
import com.aghielaan22.shambo.features.Entry
import com.aghielaan22.shambo.features.ItemKind
import com.aghielaan22.shambo.features.SavedItem
import com.aghielaan22.shambo.features.SourceLinePicker
import com.aghielaan22.shambo.features.Workspace
import com.aghielaan22.shambo.features.WorkspacePicker
import com.aghielaan22.shambo.features.WorkspaceStore
import com.aghielaan22.shambo.features.webAddress
import com.aghielaan22.shambo.ui.theme.TerminalPalette
import com.aghielaan22.shambo.widgets.HomeWidget
import java.time.LocalDate
import java.time.LocalTime
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import java.time.format.FormatStyle
import java.util.UUID
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.launch

private enum class HandoffAction(val label: String) {
    CALENDAR("Draft calendar event"),
    DIRECTIONS("Open directions"),
    SAVE("Save to workspace"),
    REMINDER("Create reminder")
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
internal fun HandoffSheet(
    sourceText: String,
    sourceTitle: String,
    sourceItemId: String = "",
    spaces: List<Workspace>,
    defaultWorkspaceId: String,
    store: WorkspaceStore,
    palette: TerminalPalette,
    onSaved: (String) -> Unit,
    onClose: () -> Unit,
    onPinWidget: ((HomeWidget) -> Boolean)? = null,
    onLogReceipt: (() -> Unit)? = null
) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val suggestion = remember(sourceText, sourceTitle) { suggestHandoff(sourceText, sourceTitle) }
    var action by rememberSaveable { mutableStateOf<HandoffAction?>(null) }
    var eventTitle by rememberSaveable { mutableStateOf(suggestion.title) }
    var saveTitle by rememberSaveable {
        mutableStateOf(suggestion.title.ifBlank { sourceText.lineSequence().first().trim().take(80) })
    }
    var date by rememberSaveable { mutableStateOf(suggestion.date?.toString().orEmpty()) }
    var time by rememberSaveable { mutableStateOf(suggestion.time?.toString().orEmpty()) }
    var allDay by rememberSaveable { mutableStateOf(false) }
    var location by rememberSaveable { mutableStateOf(suggestion.location) }
    var workspace by rememberSaveable { mutableStateOf<String?>(null) }
    var notes by rememberSaveable { mutableStateOf(sourceText.take(10_000)) }
    var category by rememberSaveable { mutableStateOf("") }
    var reminderText by rememberSaveable { mutableStateOf(suggestion.title) }
    var reminderDate by rememberSaveable { mutableStateOf("") }
    var reminderNote by rememberSaveable { mutableStateOf(sourceText.take(10_000)) }
    var pinReminder by rememberSaveable { mutableStateOf(false) }
    var pinAfterSave by rememberSaveable { mutableStateOf(false) }
    var message by rememberSaveable { mutableStateOf<String?>(null) }
    var showSource by rememberSaveable { mutableStateOf(false) }
    var busy by remember { mutableStateOf(false) }
    val isSaving by rememberUpdatedState(busy)
    val sheet = rememberModalBottomSheetState(skipPartiallyExpanded = true, confirmValueChange = {
        it != SheetValue.Hidden || !isSaving
    })
    val scroll = rememberScrollState()
    LaunchedEffect(action) { scroll.scrollTo(0) }
    val id = rememberSaveable { UUID.randomUUID().toString() }
    val savedData by store.data.collectAsState()
    val saved = savedData?.items?.any { it.id == id } == true
    val notifySaved by rememberUpdatedState(onSaved)
    val pinWidget by rememberUpdatedState(onPinWidget)
    LaunchedEffect(saved) {
        if (saved) {
            if (!pinAfterSave || pinWidget?.invoke(HomeWidget.Reminder(id)) == true) notifySaved(id)
            else message = "Reminder saved. Try pinning it again from the saved reminder."
        }
    }
    val requestedWorkspace = workspace ?: defaultWorkspaceId
    val selectedWorkspace = requestedWorkspace.takeIf { id -> spaces.any { it.id == id } }.orEmpty()

    fun select(value: HandoffAction?) {
        message = null
        action = value
    }

    fun save(item: SavedItem, pin: Boolean = false) {
        if (busy) return
        busy = true
        pinAfterSave = pin
        message = null
        scope.launch {
            try {
                store.change { data ->
                    if (data.items.any { it.id == id }) data
                    else data.copy(items = listOf(item) + data.items)
                }
            } catch (error: CancellationException) {
                throw error
            } catch (_: Exception) {
                message = "Could not save to SHAMBO. Try again."
            } finally {
                busy = false
            }
        }
    }

    GlassBottomSheet(palette, sheet, onDismiss = { if (!busy) onClose() }) {
        val current = action
        Column(
            Modifier.fillMaxWidth().verticalScroll(scroll).padding(start = 16.dp, end = 16.dp, bottom = 24.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                Text(current?.label ?: "Handoff", color = palette.primary, fontWeight = FontWeight.Bold, modifier = Modifier.weight(1f))
                if (current != null) {
                    TextButton(enabled = !busy, onClick = { select(null) }) { Text("Actions") }
                }
                TextButton(enabled = !busy, onClick = onClose) { Text("Close") }
            }
            when (current) {
                null -> {
                    Text("Choose what to do with this text.", color = palette.secondary)
                    HandoffAction.entries.forEach { choice ->
                        OutlinedButton(onClick = { select(choice) }, modifier = Modifier.fillMaxWidth()) { Text(choice.label) }
                    }
                    if (onLogReceipt != null) {
                        OutlinedButton(onClick = onLogReceipt, modifier = Modifier.fillMaxWidth()) { Text("Log receipt in Money") }
                    }
                }
                HandoffAction.CALENDAR -> {
                    Entry(eventTitle, "Event title", palette) { eventTitle = it.take(80) }
                    PickDate("Event date", date) { date = it }
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Checkbox(checked = allDay, onCheckedChange = { allDay = it })
                        Text("All-day event")
                    }
                    if (!allDay) {
                        PickTime(time) { time = it }
                        Text("Time zone · ${ZoneId.systemDefault().id}", color = palette.secondary)
                    }
                    Entry(location, "Venue or address", palette) { location = it.take(160) }
                    Button(
                        enabled = eventTitle.isNotBlank() && date.isNotBlank() && (allDay || time.isNotBlank()),
                        onClick = {
                            val timing = eventTiming(
                                LocalDate.parse(date), time.takeIf(String::isNotBlank)?.let(LocalTime::parse),
                                allDay, ZoneId.systemDefault()
                            )
                            message = when {
                                timing == null -> "Choose an unambiguous start time in this time zone."
                                openCalendarDraft(context, eventTitle.trim(), location.trim(), timing) -> null
                                else -> "No calendar app could open this draft. You can save the details in SHAMBO."
                            }
                        }
                    ) { Text("Open Calendar draft") }
                    Text("Review and save the event in Calendar.", color = palette.secondary)
                    if (onPinWidget != null) {
                        OutlinedButton(enabled = eventTitle.isNotBlank() && date.isNotBlank(), onClick = {
                            val card = HomeWidget.Event(
                                "event-$id", sourceItemId, eventTitle.trim(), LocalDate.parse(date),
                                time.takeIf { !allDay && it.isNotBlank() }?.let(LocalTime::parse), location.trim()
                            )
                            message = if (onPinWidget(card)) "Countdown pinned to Home."
                                else "Could not pin the countdown. Try again."
                        }) { Text("Pin countdown to Home") }
                    }
                    TextButton(onClick = {
                        if (eventTitle.isNotBlank()) saveTitle = eventTitle
                        notes = eventNotes(date, time, allDay, location, sourceText)
                        select(HandoffAction.SAVE)
                    }) { Text("Save event details in SHAMBO") }
                }
                HandoffAction.DIRECTIONS -> {
                    Entry(location, "Destination", palette) { location = it.take(160) }
                    Button(enabled = location.isNotBlank(), onClick = {
                        if (!openDirections(context, location.trim())) {
                            message = "No app could open directions."
                        } else {
                            message = null
                        }
                    }) { Text("Open directions in Maps") }
                    TextButton(enabled = location.isNotBlank(), onClick = {
                        saveTitle = location.trim().take(80)
                        notes = if (location.trim() == sourceText.trim()) sourceText
                            else "${location.trim()}\n\n$sourceText".take(10_000)
                        select(HandoffAction.SAVE)
                    }) { Text("Save this place") }
                }
                HandoffAction.SAVE -> {
                    Entry(saveTitle, "Title", palette) { saveTitle = it.take(80) }
                    Entry(notes, "Text or link", palette, multiline = true) { notes = it.take(10_000) }
                    Entry(category, "Category", palette) { category = it.take(40) }
                    WorkspacePicker(spaces, selectedWorkspace) { workspace = it }
                    Button(enabled = !busy && saveTitle.isNotBlank() && notes.isNotBlank(), onClick = {
                        val body = notes.trim()
                        val link = body.none(Char::isWhitespace) && webAddress(body) != null
                        save(SavedItem(id = id, kind = if (link) ItemKind.LINK else ItemKind.NOTE,
                            title = saveTitle.trim(), body = body, category = category.trim(),
                            workspaceId = selectedWorkspace, sourceItemId = sourceItemId))
                    }) { Text(if (busy) "Saving…" else "Save") }
                }
                HandoffAction.REMINDER -> {
                    Entry(reminderText, "What to remember", palette) { reminderText = it.take(160) }
                    SourceLinePicker(sourceText, "Choose a line from the source") { reminderText = it.take(160) }
                    PickDate("Due date", reminderDate) { reminderDate = it }
                    WorkspacePicker(spaces, selectedWorkspace) { workspace = it }
                    Entry(reminderNote, "Supporting note", palette, multiline = true) { reminderNote = it.take(10_000) }
                    if (onPinWidget != null && !saved) {
                        Row(
                            Modifier.fillMaxWidth().toggleable(
                                value = pinReminder, enabled = !busy, role = Role.Checkbox,
                                onValueChange = { pinReminder = it }
                            ).padding(vertical = 8.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(12.dp)
                        ) {
                            Checkbox(checked = pinReminder, onCheckedChange = null, enabled = !busy)
                            Text("Also pin to Home")
                        }
                    }
                    Button(enabled = !busy && !saved && reminderText.isNotBlank() && reminderDate.isNotBlank(), onClick = {
                        save(SavedItem(id = id, kind = ItemKind.NOTE, title = reminderText.trim(),
                            body = reminderNote.trim(), category = "Reminders", workspaceId = selectedWorkspace,
                            dueOn = reminderDate, sourceItemId = sourceItemId), pin = pinReminder)
                    }) { Text(if (busy) "Saving…" else "Save reminder") }
                    if (saved && pinAfterSave) {
                        TextButton(onClick = { onSaved(id) }) { Text("Open saved reminder") }
                    }
                    Text("Due reminders appear in Briefing.", color = palette.secondary)
                }
            }

            message?.let { Text(it, color = palette.secondary) }
            if (suggestion.evidence.isNotEmpty()) {
                SourceEvidence(suggestion.evidence, palette)
            }
            TextButton(onClick = { showSource = !showSource }) {
                Text(if (showSource) "Hide source text" else "Show source text")
            }
            if (showSource) {
                SelectionContainer { Text(sourceText) }
            }
        }
    }
}

@Composable
private fun PickDate(label: String, value: String, onPick: (String) -> Unit) {
    val context = LocalContext.current
    val selected = value.takeIf(String::isNotBlank)?.let(LocalDate::parse)
    val display = selected?.format(DateTimeFormatter.ofLocalizedDate(FormatStyle.MEDIUM))
    OutlinedButton(onClick = {
        val initial = selected ?: LocalDate.now()
        DatePickerDialog(context, { _, year, month, day ->
            onPick(LocalDate.of(year, month + 1, day).toString())
        }, initial.year, initial.monthValue - 1, initial.dayOfMonth).show()
    }) { Text(if (display == null) "Choose ${label.lowercase()}" else "$label · $display") }
}

@Composable
private fun PickTime(value: String, onPick: (String) -> Unit) {
    val context = LocalContext.current
    val selected = value.takeIf(String::isNotBlank)?.let(LocalTime::parse)
    val display = selected?.format(DateTimeFormatter.ofLocalizedTime(FormatStyle.SHORT))
    OutlinedButton(onClick = {
        val initial = selected ?: LocalTime.now()
        TimePickerDialog(context, { _, hour, minute ->
            onPick(LocalTime.of(hour, minute).toString())
        }, initial.hour, initial.minute, DateFormat.is24HourFormat(context)).show()
    }) { Text(if (display == null) "Choose start time" else "Start · $display") }
}

@Composable
private fun SourceEvidence(evidence: List<HandoffEvidence>, palette: TerminalPalette) {
    Text("Detected in source", color = palette.secondary, fontWeight = FontWeight.SemiBold)
    evidence.forEach { match ->
        val start = match.line.indexOf(match.matched)
        if (start >= 0) {
            Text(buildAnnotatedString {
                append("${match.field} · ")
                append(match.line.substring(0, start).takeLast(90))
                withStyle(SpanStyle(color = palette.primary, fontWeight = FontWeight.Bold)) { append(match.matched.take(160)) }
                append(match.line.substring(start + match.matched.length).take(90))
            })
        }
    }
}

private fun eventNotes(date: String, time: String, allDay: Boolean, location: String, sourceText: String) = buildString {
    if (date.isNotBlank()) appendLine("Date · $date")
    if (allDay) appendLine("All-day event")
    else if (time.isNotBlank()) appendLine("Start · $time")
    if (location.isNotBlank()) appendLine("Venue · ${location.trim()}")
    if (isNotBlank()) appendLine()
    append(sourceText)
}.take(10_000)
