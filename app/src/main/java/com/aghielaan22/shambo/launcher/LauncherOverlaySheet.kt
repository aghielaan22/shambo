package com.aghielaan22.shambo.launcher

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.SheetValue
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.aghielaan22.shambo.appearance.GlassBottomSheet
import com.aghielaan22.shambo.console.ConsolePanel
import com.aghielaan22.shambo.console.TerminalCommandEngine
import com.aghielaan22.shambo.palette.CommandPalette
import com.aghielaan22.shambo.ui.theme.TerminalPalette

internal enum class LauncherOverlay {
    PALETTE,
    CONSOLE,
    DECK
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
internal fun LauncherOverlaySheet(
    overlay: LauncherOverlay,
    model: LauncherViewModel,
    palette: TerminalPalette,
    onDismiss: () -> Unit
) {
    val sheet = rememberModalBottomSheetState(skipPartiallyExpanded = true)
    val workspaceData by model.features.data.collectAsState()

    GlassBottomSheet(palette, sheet, onDismiss) {
        when (overlay) {
            LauncherOverlay.DECK -> Unit
            LauncherOverlay.PALETTE -> CommandPalette(
                palette = palette,
                catalog = model.catalog,
                commandOutput = model.console.output,
                requestInputFocus = sheet.currentValue == SheetValue.Expanded,
                savedItems = workspaceData?.items.orEmpty(),
                workspaces = workspaceData?.spaces.orEmpty(),
                dockFavorites = model.dockFavorites(workspaceData),
                onOpenItem = model.features::openItem,
                onPin = model.features::pinAction,
                loadIcon = model::loadAppIcon,
                onOpenApp = model::openApp,
                onToggleDock = model::toggleDockFavorite,
                onMoveItem = model.features::moveSavedItem,
                onRunCommand = model::executeCommand,
                onRetryCatalog = model::scanApps,
                onDismiss = onDismiss
            )
            LauncherOverlay.CONSOLE -> {
                val console = model.console
                val catalog = model.catalog
                val suggestions = remember(console.input, catalog) {
                    TerminalCommandEngine.suggestions(console.input, catalog)
                }

                Column(
                    Modifier.fillMaxWidth().verticalScroll(rememberScrollState())
                        .padding(start = 16.dp, end = 16.dp, bottom = 16.dp)
                ) {
                    ConsolePanel(
                        palette = palette,
                        state = console,
                        suggestions = suggestions,
                        onInputChange = model::editCommand,
                        onRun = {
                            if (model.submitInput() == CommandDisposition.DISMISS) onDismiss()
                        },
                        onPrevious = model::recallPreviousCommand,
                        onNext = model::recallNextCommand
                    )
                }
            }
        }
    }
}
