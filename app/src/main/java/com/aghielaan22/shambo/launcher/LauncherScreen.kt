package com.aghielaan22.shambo.launcher

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.saveable.rememberSaveableStateHolder
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.unit.dp
import com.aghielaan22.shambo.appearance.AppearanceStudio
import com.aghielaan22.shambo.appearance.AppearanceTheme
import com.aghielaan22.shambo.appearance.colors
import com.aghielaan22.shambo.apps.AppsPanel
import com.aghielaan22.shambo.apps.AppActionsDialog
import com.aghielaan22.shambo.apps.AppCatalog
import com.aghielaan22.shambo.apps.LauncherApp
import com.aghielaan22.shambo.bigbrother.CaptureMode
import com.aghielaan22.shambo.bigbrother.CaptureSource
import com.aghielaan22.shambo.deck.ControlDeck
import com.aghielaan22.shambo.features.FeaturePage
import com.aghielaan22.shambo.features.FeatureScreen
import com.aghielaan22.shambo.features.WorkspaceData
import com.aghielaan22.shambo.features.rememberDefaultHome
import com.aghielaan22.shambo.folders.FolderRequest
import com.aghielaan22.shambo.folders.FolderSheet
import com.aghielaan22.shambo.folders.HomeFolders
import com.aghielaan22.shambo.system.SystemPanel
import com.aghielaan22.shambo.ui.theme.TerminalPalette
import com.aghielaan22.shambo.widgets.HomeEditBar
import com.aghielaan22.shambo.widgets.HomeWidget
import com.aghielaan22.shambo.widgets.HomeWidgetSection
import com.aghielaan22.shambo.widgets.WidgetPicker
import com.aghielaan22.shambo.widgets.WidgetProvider

@Composable
internal fun LauncherScreen(
    model: LauncherViewModel,
    onAddWidget: (WidgetProvider) -> Unit,
    onConfigureWidget: (HomeWidget.Android) -> Unit,
    onCaptureInput: (CaptureMode, CaptureSource) -> Unit
) {
    val appearance = model.appearance
    val palette = remember(appearance.palette, appearance.accent) { appearance.colors() }
    val workspaceData by model.features.data.collectAsState()
    val feature = model.features.page
    val dashboardState = rememberSaveableStateHolder()
    val overlay = model.overlay
    val runCommand: (String) -> Unit = { command ->
        if (model.executeCommand(command) == CommandDisposition.SHOW_OUTPUT) {
            model.overlay = LauncherOverlay.CONSOLE
        }
    }

    AppearanceTheme(appearance, palette, model.appearanceStore, model.wallpaperRevision, model.fontRevision) {
        when {
            overlay == LauncherOverlay.DECK -> ControlDeck(
                model, workspaceData, palette, onClose = { model.overlay = null },
                onCommand = { command ->
                    model.overlay = null
                    runCommand(command)
                },
                onConfigureWidget = onConfigureWidget
            )
            model.appearanceOpen -> AppearanceStudio(model, palette, model::closeAppearance)
            feature != null -> FeatureScreen(
                feature, model.features, model.catalog, palette, runCommand, model::pinHomeWidget, onCaptureInput
            )
            else -> dashboardState.SaveableStateProvider("dashboard") {
                LauncherDashboard(model, palette, workspaceData, runCommand, onAddWidget, onConfigureWidget)
            }
        }
        if (overlay != null && overlay != LauncherOverlay.DECK) {
            key(overlay) {
                LauncherOverlaySheet(overlay, model, palette, onDismiss = {
                    if (model.overlay == overlay) model.overlay = null
                })
            }
        }
    }
}

@Composable
private fun LauncherDashboard(
    model: LauncherViewModel,
    palette: TerminalPalette,
    workspaceData: WorkspaceData?,
    runCommand: (String) -> Unit,
    onAddWidget: (WidgetProvider) -> Unit,
    onConfigureWidget: (HomeWidget.Android) -> Unit
) {
    val appearance = model.appearance
    val gutter = appearance.horizontalGutter.dp
    var editingHome by rememberSaveable { mutableStateOf(false) }
    var pickerOpen by rememberSaveable { mutableStateOf(false) }
    val home = model.activePanel == LauncherPanel.HOME
    val defaultHome = rememberDefaultHome()
    var appOptions by remember { mutableStateOf<LauncherApp?>(null) }
    var folderRequest by remember { mutableStateOf<FolderRequest?>(null) }
    var appNotice by remember { mutableStateOf<String?>(null) }
    val catalog = model.catalog
    val dockFavorites = model.dockFavorites(workspaceData)
    val favorites = remember(catalog, dockFavorites) {
        val installed = (catalog as? AppCatalog.Ready)?.apps.orEmpty().associateBy { it.component }
        dockFavorites.mapNotNull(installed::get)
    }
    val homeScroll = rememberScrollState()
    val featuresScroll = rememberScrollState()
    var lastReset by rememberSaveable { mutableIntStateOf(model.homeReset) }
    LaunchedEffect(model.homeReset) {
        if (lastReset != model.homeReset) {
            lastReset = model.homeReset
            editingHome = false
            pickerOpen = false
            appOptions = null
            folderRequest = null
            appNotice = null
            homeScroll.scrollTo(0)
        }
    }
    val launcherHandlesBack = model.overlay == null && !pickerOpen && folderRequest == null && appOptions == null
    BackHandler(enabled = launcherHandlesBack && (!home || editingHome || defaultHome)) {
        when {
            home && editingHome -> editingHome = false
            model.activePanel == LauncherPanel.APPS && model.appSearchQuery.isNotEmpty() -> model.clearAppSearch()
            else -> model.returnHome()
        }
    }
    val dock: @Composable () -> Unit = {
        if (home && !editingHome) {
            DockFavorites(favorites, palette, model::loadAppIcon,
                onLaunch = { model.openApp(it) }, onOptions = { appOptions = it })
        }
        LauncherDock(
            palette = palette,
            onSearch = { model.overlay = LauncherOverlay.PALETTE },
            onConsole = { model.overlay = LauncherOverlay.CONSOLE },
            activeWorkspace = workspaceData?.active != null,
            onCommand = runCommand,
            modifier = if (home && !editingHome) {
                Modifier.launcherSwipe(down = false) { appNotice = model.runGesture(Gestures.config.swipeUpDock) }
            } else Modifier
        )
    }
    Box(Modifier.fillMaxSize().safeDrawingPadding().imePadding(), contentAlignment = Alignment.TopCenter) {
        Column(Modifier.widthIn(max = 680.dp).fillMaxSize()) {
            LauncherHeader(model.activePanel, palette, onSelect = {
                editingHome = false
                appNotice = null
                if (it == LauncherPanel.HOME) model.returnHome() else model.selectPanel(it)
            }, onAppearance = model::openAppearance, onDeck = model::openDeck,
                onSwipeDown = {
                    if (!editingHome) appNotice = model.runGesture(Gestures.config.swipeDownHeader)
                })
            if (appearance.dockOnTop) dock()
            if (home) {
                Box(Modifier.fillMaxWidth().padding(horizontal = gutter)) {
                    HomeEditBar(editingHome, onEdit = { editingHome = !editingHome }, onAdd = { pickerOpen = true })
                }
                (model.appLaunchError ?: appNotice)?.let {
                    Text(it, Modifier.padding(horizontal = gutter), color = palette.secondary)
                }
            }
            Box(Modifier.weight(1f).fillMaxSize()) {
                when (model.activePanel) {
                    LauncherPanel.HOME -> {
                        Column(
                            Modifier.fillMaxSize().pointerInput(Unit) {
                                detectTapGestures(
                                    onDoubleTap = {
                                        if (!editingHome) appNotice = model.runGesture(Gestures.config.doubleTapHome)
                                    },
                                    onLongPress = { editingHome = true }
                                )
                            }.padding(horizontal = gutter).verticalScroll(homeScroll)
                                .padding(top = appearance.sectionGap.dp, bottom = 14.dp),
                            verticalArrangement = Arrangement.spacedBy(appearance.sectionGap.dp)
                        ) {
                            val active = workspaceData?.active
                            if (editingHome && active != null) {
                                WorkspaceHomeSettings(
                                    active, palette,
                                    onWorkspaceDock = { model.setWorkspaceDock(active.id, it) },
                                    onSharedPins = { enabled ->
                                        model.features.updateWorkspaceHome(active.id) { it.copy(includeSharedPins = enabled) }
                                    }
                                )
                            }
                            HomePanel(
                                palette, model::loadHomeReadings, workspaceData, model.features, runCommand, editingHome,
                                folders = {
                                    HomeFolders(model.appFolders.folders, editingHome, palette) { folderRequest = it }
                                }
                            ) {
                                HomeWidgetSection(
                                    model.homeWidgets, editingHome, workspaceData, model.features, palette,
                                    onConfigure = onConfigureWidget
                                )
                            }
                        }
                    }
                    LauncherPanel.APPS -> AppsPanel(
                        palette = palette,
                        catalog = model.catalog,
                        query = model.appSearchQuery,
                        launchError = model.appLaunchError,
                        onQueryChange = model::searchApps,
                        onRefresh = model::scanApps,
                        onLaunch = { model.openApp(it) },
                        onAppOptions = { appOptions = it },
                        onFolders = { folderRequest = FolderRequest.Browse },
                        notice = appNotice,
                        loadIcon = model::loadAppIcon,
                        modifier = Modifier.fillMaxSize().padding(horizontal = gutter, vertical = appearance.sectionGap.dp)
                    )
                    LauncherPanel.FEATURES -> Column(
                        Modifier.fillMaxSize().verticalScroll(featuresScroll)
                            .padding(horizontal = gutter, vertical = appearance.sectionGap.dp),
                        verticalArrangement = Arrangement.spacedBy(appearance.sectionGap.dp)
                    ) {
                        FeaturesPanel(palette, runCommand,
                            onSavedItems = { model.features.show(FeaturePage.Find("")) },
                            onEditHome = {
                                model.selectPanel(LauncherPanel.HOME)
                                editingHome = true
                            }
                        )
                    }
                    LauncherPanel.SYSTEM -> Column(
                        Modifier.fillMaxWidth().padding(horizontal = gutter).verticalScroll(rememberScrollState())
                            .padding(top = appearance.sectionGap.dp, bottom = 14.dp)
                    ) {
                        SystemPanel(palette, model::loadSystem)
                    }
                }
            }
            if (!appearance.dockOnTop) dock()
        }
    }
    if (home && pickerOpen) {
        WidgetPicker(model.homeWidgets, palette, onSelect = {
            pickerOpen = false
            model.showWidgetsSection()
            onAddWidget(it)
        }, onClose = { pickerOpen = false },
            workspace = workspaceData?.active,
            onAddCard = { kind, workspace ->
                val added = model.homeWidgets.addAppCard(kind, workspace)
                if (added) model.showWidgetsSection()
                added
            }
        )
    }
    appOptions?.let { app ->
        AppActionsDialog(
            app, app.component in dockFavorites, model.appShortcuts,
            onClose = { appOptions = null },
            onAddToFolder = { entry ->
                appOptions = null
                folderRequest = FolderRequest.Add(entry)
            },
            onPin = {
                appOptions = null
                model.features.pinAction(app.label, "open ${app.component}") { appNotice = it }
            },
            onToggleDock = {
                appOptions = null
                model.toggleDockFavorite(app) { appNotice = it }
            },
            onDefaultHomeSettings = {
                appOptions = null
                runCommand("settings")
            }
        )
    }
    folderRequest?.let { request ->
        FolderSheet(
            request, model.appFolders, catalog, palette, model::loadAppIcon, model::openFolderEntry,
            onDismiss = { folderRequest = null }
        )
    }
}
