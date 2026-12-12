package com.aghielaan22.shambo.widgets

import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.saveable.rememberSaveableStateHolder
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.Dp
import com.aghielaan22.shambo.appearance.LocalAppearance
import com.aghielaan22.shambo.appearance.glassSurface
import com.aghielaan22.shambo.cards.AppCardContent
import com.aghielaan22.shambo.cards.LabelCustomizeButton
import com.aghielaan22.shambo.features.FeatureController
import com.aghielaan22.shambo.features.Workspace
import com.aghielaan22.shambo.features.WorkspaceData
import com.aghielaan22.shambo.ui.theme.TerminalPalette

@Composable
internal fun HomeEditBar(editing: Boolean, onEdit: () -> Unit, onAdd: () -> Unit) {
    val hold = if (editing) Modifier else Modifier.pointerInput(onEdit) { detectTapGestures(onLongPress = { onEdit() }) }
    Row(Modifier.fillMaxWidth().then(hold), verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(6.dp)) {
        if (editing) {
            Text("Edit Home", Modifier.weight(1f), style = MaterialTheme.typography.titleMedium)
            TextButton(onClick = onAdd) { Text("Add widget") }
            TextButton(onClick = onEdit) { Text("Done") }
        } else {
            TextButton(onClick = onEdit) { Text("Edit Home") }
        }
    }
}

@Composable
internal fun HomeWidgetSection(
    widgets: HomeWidgetController,
    editing: Boolean,
    data: WorkspaceData?,
    features: FeatureController,
    palette: TerminalPalette,
    onConfigure: (HomeWidget.Android) -> Unit,
    inDeck: Boolean = false,
    onOpenInLauncher: () -> Unit = {}
) {
    val layout = widgets.layout
    val spaces = data?.spaces
    val entries = layout.visible(inDeck, data?.active?.id, spaces?.mapTo(mutableSetOf()) { it.id })
    val active = data?.active.takeUnless { inDeck }
    val stacked = active?.let { layout.stackMembers(it.id, entries) }.orEmpty()
    val stackKeys = stacked.mapTo(mutableSetOf()) { it.key }
    val standalone = entries.filterNot { it.key in stackKeys }
    val stackState = rememberSaveableStateHolder()
    val appearance = LocalAppearance.current
    val error = widgets.error
    if (entries.isEmpty() && !editing && error == null) return
    val padding = appearance.cardPadding.dp
    var removeKey by rememberSaveable { mutableStateOf<String?>(null) }

    Column(Modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(appearance.sectionGap.dp)) {
        if (error != null) {
            Text(error, color = palette.secondary)
            TextButton(onClick = widgets::clearError) { Text("Dismiss") }
        }
        if (entries.isEmpty() && inDeck) {
            Text("From Home, tap Edit Home, then Place widget → Control Deck.", color = palette.secondary)
        } else if (entries.isEmpty() && editing) {
            Text("Choose an app card or Android widget, or pin a card from Big Brother.", color = palette.secondary)
        }
        val render: @Composable (HomeWidget, Int, Boolean) -> Unit = { entry, index, inStack ->
            key(entry.key) {
                WidgetFrame(
                    entry, layout.cardSizes[entry.key] ?: CardSize.FULL, padding, palette, editing,
                    widgets, data, features, onConfigure, onOpenInLauncher
                ) {
                    val label = when (entry) {
                        is HomeWidget.Android -> entry.label
                        is HomeWidget.Event -> entry.title
                        is HomeWidget.Reminder -> data?.items?.firstOrNull { it.id == entry.itemId }?.title ?: "reminder"
                        is HomeWidget.AppCard -> entry.app.title
                    }
                    WidgetOrder(
                        label, index, if (inStack) stacked.lastIndex else standalone.lastIndex,
                        move = { offset ->
                            if (inStack && active != null) widgets.moveInStack(entry, active.id, offset)
                            else widgets.move(entry, offset, standalone)
                        },
                        remove = { removeKey = entry.key }
                    ) {
                        WidgetPlacementMenu(label, layout.placement(entry.key), spaces.orEmpty()) { widgets.place(entry, it) }
                        if (active != null) {
                            TextButton(onClick = {
                                if (inStack) widgets.unstack(entry) else widgets.assignStack(entry, active.id)
                            }, modifier = Modifier.semantics {
                                contentDescription = if (inStack) "Take $label out of stack" else "Stack $label"
                            }) { Text(if (inStack) "Unstack" else "Add to stack") }
                        }
                        if (entry !is HomeWidget.Android) {
                            ResizeCardMenu(layout.cardSizes[entry.key] ?: CardSize.FULL) { widgets.resizeCard(entry, it) }
                        }
                        if (entry is HomeWidget.AppCard && entry.app == AppCardKind.LABEL) LabelCustomizeButton(palette)
                    }
                }
            }
        }
        if (active != null && stacked.isNotEmpty()) {
            stackState.SaveableStateProvider(active.id) {
                WorkspaceWidgetStack(active, stacked, editing, palette) { entry, index -> render(entry, index, true) }
            }
        }
        standalone.forEachIndexed { index, entry -> render(entry, index, false) }
    }

    val target = entries.firstOrNull { it.key == removeKey }
    if (target != null) {
        AlertDialog(
            onDismissRequest = { removeKey = null },
            title = { Text(if (inDeck) "Remove widget from Control Deck?" else "Remove widget from Home?") },
            text = {
                Text(if (target is HomeWidget.Event || target is HomeWidget.Reminder) "The saved photo or reminder stays in SHAMBO."
                else "You can add it again from the widget picker.")
            },
            confirmButton = { TextButton(onClick = { widgets.remove(target); removeKey = null }) { Text("Remove") } },
            dismissButton = { TextButton(onClick = { removeKey = null }) { Text("Cancel") } }
        )
    }
}

@Composable
private fun WidgetFrame(
    entry: HomeWidget,
    cardSize: CardSize,
    padding: Dp,
    palette: TerminalPalette,
    editing: Boolean,
    widgets: HomeWidgetController,
    data: WorkspaceData?,
    features: FeatureController,
    onConfigure: (HomeWidget.Android) -> Unit,
    onOpenInLauncher: () -> Unit,
    editControls: @Composable () -> Unit
) {
    Column(Modifier.fillMaxWidth(), horizontalAlignment = Alignment.CenterHorizontally) {
        val bare = entry is HomeWidget.AppCard && entry.app == AppCardKind.LABEL && !editing
        Column(
            if (bare) Modifier.fillMaxWidth(cardSize.width)
            else Modifier.fillMaxWidth(cardSize.width).glassSurface(palette).padding(padding),
            verticalArrangement = Arrangement.spacedBy(5.dp)
        ) {
            when (entry) {
                is HomeWidget.Android -> HostedWidget(entry, widgets, editing, palette, onConfigure)
                is HomeWidget.AppCard -> if (editing) {
                    Text(entry.app.title, color = palette.primary, style = MaterialTheme.typography.titleMedium)
                } else AppCardContent(entry.app, palette)
                else -> HandoffCard(entry, data, features, palette, onOpenInLauncher)
            }
        }
        if (editing) editControls()
    }
}

@Composable
private fun WidgetPlacementMenu(
    label: String,
    current: WidgetPlacement,
    workspaces: List<Workspace>,
    onChange: (WidgetPlacement) -> Unit
) {
    var open by rememberSaveable { mutableStateOf(false) }
    val placements = listOf(
        WidgetPlacement.Home to "Every workspace",
        WidgetPlacement.Deck to "Control Deck"
    ) + workspaces.map { WidgetPlacement.Workspace(it.id) to it.name }
    Box {
        TextButton(onClick = { open = true }, modifier = Modifier.semantics { contentDescription = "Place $label" }) {
            Text("Place widget")
        }
        DropdownMenu(expanded = open, onDismissRequest = { open = false }) {
            placements.forEach { (placement, label) ->
                DropdownMenuItem(
                    text = { Text(label) }, enabled = placement != current,
                    onClick = {
                        onChange(placement)
                        open = false
                    }
                )
            }
        }
    }
}

@Composable
private fun WidgetOrder(
    label: String, index: Int, last: Int, move: (Int) -> Unit, remove: () -> Unit, resize: @Composable () -> Unit
) {
    FlowRow(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(2.dp)) {
        TextButton(onClick = { move(-1) }, enabled = index > 0,
            modifier = Modifier.semantics { contentDescription = "Move $label up" }) { Text("↑") }
        TextButton(onClick = { move(1) }, enabled = index < last,
            modifier = Modifier.semantics { contentDescription = "Move $label down" }) { Text("↓") }
        TextButton(onClick = remove, modifier = Modifier.semantics { contentDescription = "Remove $label" }) { Text("Remove") }
        resize()
    }
}

@Composable
private fun ResizeCardMenu(size: CardSize, onChange: (CardSize) -> Unit) {
    var open by rememberSaveable { mutableStateOf(false) }
    Box {
        TextButton(onClick = { open = true }) { Text("Card size") }
        DropdownMenu(expanded = open, onDismissRequest = { open = false }) {
            CardSize.entries.forEach { choice ->
                DropdownMenuItem(
                    text = { Text(choice.label) }, enabled = choice != size,
                    onClick = {
                        onChange(choice)
                        open = false
                    }
                )
            }
        }
    }
}
