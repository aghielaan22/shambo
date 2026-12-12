package com.aghielaan22.shambo.palette

import android.graphics.Bitmap
import androidx.compose.foundation.background
import androidx.compose.foundation.combinedClickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.platform.LocalSoftwareKeyboardController
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextRange
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.TextFieldValue
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.aghielaan22.shambo.apps.AppCatalog
import com.aghielaan22.shambo.apps.AppRow
import com.aghielaan22.shambo.apps.LauncherApp
import com.aghielaan22.shambo.features.SavedItem
import com.aghielaan22.shambo.features.Workspace
import com.aghielaan22.shambo.features.matches
import com.aghielaan22.shambo.launcher.CommandDisposition
import com.aghielaan22.shambo.ui.components.terminalFieldColors
import com.aghielaan22.shambo.ui.theme.TerminalPalette

@Composable
internal fun CommandPalette(
    palette: TerminalPalette,
    catalog: AppCatalog,
    commandOutput: String,
    requestInputFocus: Boolean,
    savedItems: List<SavedItem>,
    workspaces: List<Workspace>,
    dockFavorites: List<String>,
    onOpenItem: (String) -> Unit,
    onPin: (String, String, (String) -> Unit) -> Unit,
    loadIcon: suspend (LauncherApp) -> Bitmap?,
    onOpenApp: (LauncherApp) -> String?,
    onToggleDock: (LauncherApp, (String) -> Unit) -> Unit,
    onMoveItem: (String, String, (String) -> Unit) -> Unit,
    onRunCommand: (String) -> CommandDisposition,
    onRetryCatalog: () -> Unit,
    onDismiss: () -> Unit
) {
    var input by rememberSaveable(stateSaver = TextFieldValue.Saver) { mutableStateOf(TextFieldValue()) }
    var showCommandOutput by rememberSaveable { mutableStateOf(false) }
    var launchError by rememberSaveable { mutableStateOf<String?>(null) }
    var appOptions by rememberSaveable { mutableStateOf<String?>(null) }
    var itemOptions by rememberSaveable { mutableStateOf<String?>(null) }
    val results = remember(input.text, catalog) { PaletteSearch.find(input.text, catalog) }
    val saved = remember(input.text, savedItems) {
        val query = input.text.trim()
        if (query.isEmpty()) emptyList() else savedItems.asSequence().filter { it.matches(query) }.take(12).toList()
    }
    val focus = remember { FocusRequester() }
    val keyboard = LocalSoftwareKeyboardController.current
    val listState = rememberLazyListState()

    LaunchedEffect(requestInputFocus) {
        if (requestInputFocus) {
            focus.requestFocus()
            keyboard?.show()
        }
    }

    LaunchedEffect(input.text, showCommandOutput, launchError) {
        listState.scrollToItem(0)
    }

    fun updateInput(value: TextFieldValue) {
        if (value.text != input.text) {
            showCommandOutput = false
            launchError = null
        }
        input = value
    }

    fun choose(action: PaletteAction) {
        when (action) {
            is PaletteAction.App -> {
                showCommandOutput = false
                launchError = onOpenApp(action.app)
                if (launchError == null) onDismiss()
            }
            is PaletteAction.Command -> {
                launchError = null
                if (onRunCommand(action.input) == CommandDisposition.DISMISS) {
                    onDismiss()
                } else {
                    showCommandOutput = true
                    keyboard?.hide()
                }
            }
            is PaletteAction.Complete -> {
                updateInput(TextFieldValue(action.input, selection = TextRange(action.input.length)))
                focus.requestFocus()
                keyboard?.show()
            }
        }
    }

    Column(
        modifier = Modifier.fillMaxWidth().padding(start = 16.dp, end = 16.dp, bottom = 12.dp),
        verticalArrangement = Arrangement.spacedBy(8.dp)
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            Text("Command palette", color = palette.text, fontSize = 20.sp, fontWeight = FontWeight.SemiBold)
            TextButton(onClick = onDismiss) { Text("Close", color = palette.secondary) }
        }

        Row(
            modifier = Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            OutlinedTextField(
                value = input,
                onValueChange = ::updateInput,
                modifier = Modifier.weight(1f).focusRequester(focus),
                label = { Text("App or command") },
                singleLine = true,
                keyboardOptions = KeyboardOptions(imeAction = ImeAction.Search),
                keyboardActions = KeyboardActions(onSearch = { results.submit?.let(::choose) }),
                colors = terminalFieldColors(palette)
            )
            Button(
                enabled = results.submit != null,
                onClick = { results.submit?.let(::choose) },
                colors = ButtonDefaults.buttonColors(
                    containerColor = palette.primary,
                    contentColor = palette.background,
                    disabledContainerColor = palette.line.copy(alpha = 0.35f),
                    disabledContentColor = palette.muted
                )
            ) {
                Text("Go")
            }
        }

        val output = launchError ?: commandOutput.takeIf { showCommandOutput }
        LazyColumn(
            state = listState,
            modifier = Modifier.fillMaxWidth().heightIn(min = 240.dp, max = 360.dp)
        ) {
            if (!output.isNullOrBlank()) {
                item(key = "output") {
                    val shape = RoundedCornerShape(10.dp)
                    Text(
                        text = output,
                        color = palette.secondary,

                        fontSize = 12.sp,
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(bottom = 6.dp)
                            .background(palette.background, shape)
                            .padding(12.dp)
                            .semantics { liveRegion = LiveRegionMode.Polite }
                    )
                }
            }

            val searchUnavailable = results.searchesApps && catalog !is AppCatalog.Ready
            when {
                searchUnavailable -> item(key = "catalog") {
                    CatalogStatus(catalog, palette, onRetryCatalog)
                }
                results.apps.isEmpty() && results.commands.isEmpty() && results.submit == null && saved.isEmpty() ->
                    item(key = "empty") { SectionLabel("No matching apps, commands, or saved items", palette) }
            }

            if (results.apps.isNotEmpty()) item(key = "app-heading") { SectionLabel("Apps", palette) }
            items(results.apps, key = { "app:${it.component}" }) { app ->
                AppRow(app, palette, loadIcon, longClickLabel = "App actions", onPin = {
                    keyboard?.hide()
                    appOptions = app.component
                }) { choose(PaletteAction.App(app)) }
            }

            if (saved.isNotEmpty()) item(key = "saved-heading") { SectionLabel("Saved items", palette) }
            items(saved, key = { "saved:${it.id}" }) { entry ->
                Text(
                    text = "${entry.title}${entry.category.takeIf { it.isNotBlank() }?.let { " · $it" }.orEmpty()}",
                    color = palette.text,
                    modifier = Modifier.fillMaxWidth().combinedClickable(
                        role = Role.Button,
                        onLongClickLabel = "Move saved item",
                        onLongClick = {
                            keyboard?.hide()
                            itemOptions = entry.id
                        },
                        onClick = {
                            onOpenItem(entry.id)
                            onDismiss()
                        }
                    ).heightIn(min = 48.dp).padding(horizontal = 4.dp, vertical = 12.dp)
                )
            }

            if (results.commands.isNotEmpty()) {
                item(key = "command-heading") { SectionLabel("Commands", palette) }
            }
            items(results.commands, key = { "command:${it.text}" }) { command ->
                val action = command.action
                val onLongClick: (() -> Unit)? = if (action is PaletteAction.Command) {
                    { onPin(command.text, action.input) { launchError = it } }
                } else null
                CommandRow(command, palette, onLongClick) { choose(action) }
            }
        }
    }
    (catalog as? AppCatalog.Ready)?.apps?.firstOrNull { it.component == appOptions }?.let { app ->
        SearchAppActions(
            app = app,
            inDock = app.component in dockFavorites,
            onClose = { appOptions = null },
            onDock = {
                appOptions = null
                onToggleDock(app) { launchError = it }
            },
            onPin = {
                appOptions = null
                onPin(app.label, "open ${app.component}") { launchError = it }
            }
        )
    }
    savedItems.firstOrNull { it.id == itemOptions }?.let { item ->
        MoveSearchItem(
            item = item,
            workspaces = workspaces,
            onClose = { itemOptions = null },
            onMove = { workspaceId ->
                itemOptions = null
                onMoveItem(item.id, workspaceId) { launchError = it }
            }
        )
    }
}

@Composable
private fun CatalogStatus(catalog: AppCatalog, palette: TerminalPalette, onRetry: () -> Unit) {
    when (catalog) {
        AppCatalog.Loading -> SectionLabel("Scanning for apps…", palette)
        AppCatalog.Failed -> Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            Text("Could not load apps", color = palette.secondary, modifier = Modifier.weight(1f))
            TextButton(onClick = onRetry) { Text("Retry", color = palette.primary) }
        }
        is AppCatalog.Ready -> Unit
    }
}

@Composable
private fun CommandRow(
    command: PaletteCommand,
    palette: TerminalPalette,
    onPin: (() -> Unit)?,
    onClick: () -> Unit
) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .combinedClickable(role = Role.Button, onLongClickLabel = "Pin action", onLongClick = onPin, onClick = onClick)
            .heightIn(min = 48.dp)
            .padding(horizontal = 4.dp, vertical = 8.dp),
        horizontalArrangement = Arrangement.spacedBy(12.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        Text(
            text = command.text,
            color = palette.text,

            modifier = Modifier.weight(1f)
        )
        Text(
            text = if (command.action is PaletteAction.Complete) "Complete" else "Run",
            color = palette.primary,
            fontSize = 12.sp
        )
    }
}

@Composable
private fun SectionLabel(text: String, palette: TerminalPalette) {
    Text(
        text = text,
        color = palette.muted,
        fontSize = 12.sp,
        fontWeight = FontWeight.Medium,
        modifier = Modifier.padding(top = 8.dp, bottom = 3.dp)
    )
}
