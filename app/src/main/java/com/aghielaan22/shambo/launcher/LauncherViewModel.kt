package com.aghielaan22.shambo.launcher

import android.app.Application
import android.net.Uri
import android.os.SystemClock
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.graphics.toArgb
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.aghielaan22.shambo.appearance.Appearance
import com.aghielaan22.shambo.appearance.AppearanceStore
import com.aghielaan22.shambo.appearance.BackdropStyle
import com.aghielaan22.shambo.appearance.colors
import com.aghielaan22.shambo.appearance.HomeSection
import com.aghielaan22.shambo.appearance.Typeface
import com.aghielaan22.shambo.apps.AndroidAppsRepository
import com.aghielaan22.shambo.apps.AppCatalog
import com.aghielaan22.shambo.apps.AppCatalogRefresh
import com.aghielaan22.shambo.apps.AppLaunchResult
import com.aghielaan22.shambo.apps.AppShortcuts
import com.aghielaan22.shambo.apps.IconPreferences
import com.aghielaan22.shambo.apps.LauncherApp
import com.aghielaan22.shambo.apps.resolveSavedComponent
import com.aghielaan22.shambo.console.ConsoleState
import com.aghielaan22.shambo.console.TerminalCommandEngine
import com.aghielaan22.shambo.console.TerminalCommandResult
import com.aghielaan22.shambo.features.FeatureController
import com.aghielaan22.shambo.features.WorkspaceData
import com.aghielaan22.shambo.folders.FolderController
import com.aghielaan22.shambo.folders.FolderEntry
import com.aghielaan22.shambo.system.AndroidDeviceRepository
import com.aghielaan22.shambo.widgets.HomeWidgetController
import com.aghielaan22.shambo.widgets.HomeWidget
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.collectLatest
import kotlinx.coroutines.launch

internal enum class CommandDisposition {
    SHOW_OUTPUT,
    DISMISS
}

internal class LauncherViewModel(application: Application) : AndroidViewModel(application) {
    val features = FeatureController(application, viewModelScope)
    private val appsRepository = AndroidAppsRepository(application)
    val appShortcuts = AppShortcuts(application)
    val appFolders = FolderController(application)
    private val deviceRepository = AndroidDeviceRepository(application)
    private val dockStore = DockFavoritesStore(application)
    val appearanceStore = AppearanceStore(application)
    val homeWidgets = HomeWidgetController(application)
    private var lastAppScanAt: Long? = null
    private var consoleJob: Job? = null

    var appearance by mutableStateOf(appearanceStore.read())
        private set
    private val theme get() = appearance.palette
    var appearanceOpen by mutableStateOf(false)
        private set
    var wallpaperRevision by mutableIntStateOf(0)
        private set
    var wallpaperBusy by mutableStateOf(false)
        private set
    var wallpaperMessage by mutableStateOf<String?>(null)
        private set
    var fontRevision by mutableIntStateOf(0)
        private set
    var fontBusy by mutableStateOf(false)
        private set
    var fontMessage by mutableStateOf<String?>(null)
        private set

    var overlay by mutableStateOf<LauncherOverlay?>(null)
    var homeReset by mutableIntStateOf(0)
        private set

    fun returnHome() {
        features.showLauncher()
        appearanceOpen = false
        overlay = null
        selectPanel(LauncherPanel.HOME)
        clearAppSearch()
        homeReset++
    }

    var activePanel by mutableStateOf(LauncherPanel.HOME)
        private set

    var catalog by mutableStateOf<AppCatalog>(AppCatalog.Loading)
        private set

    var appSearchQuery by mutableStateOf("")
        private set

    var appLaunchError by mutableStateOf<String?>(null)
        private set

    private var sharedDockFavorites by mutableStateOf(dockStore.read())

    fun dockFavorites(data: WorkspaceData?): List<String> {
        val favorites = data?.active?.home?.takeIf { it.useWorkspaceDock }?.dockFavorites ?: sharedDockFavorites
        return favorites.resolveDockComponents((catalog as? AppCatalog.Ready)?.apps)
    }

    private fun List<String>.resolveDockComponents(installed: List<LauncherApp>?): List<String> =
        if (installed == null) this else map { installed.resolveSavedComponent(it)?.component ?: it }.distinct()

    fun setWorkspaceDock(workspaceId: String, enabled: Boolean) {
        val shared = sharedDockFavorites
        features.updateWorkspaceHome(workspaceId) { profile ->
            profile.copy(
                useWorkspaceDock = enabled,
                dockFavorites = profile.dockFavorites ?: shared.takeIf { enabled }
            )
        }
    }

    fun toggleDockFavorite(app: LauncherApp, feedback: (String) -> Unit) {
        val workspace = features.data.value?.active?.takeIf { it.home.useWorkspaceDock }
        val apps = (catalog as? AppCatalog.Ready)?.apps
        val installed = apps?.mapTo(mutableSetOf()) { it.component }
        val shared = sharedDockFavorites.resolveDockComponents(apps)
        val full = "Dock is full. Hold an app in the dock to remove it."

        fun message(next: List<String>): String =
            if (app.component in next) "${app.label} added to dock." else "${app.label} removed from dock."

        if (workspace == null) {
            val next = toggleDockComponent(shared, app.component, installed)
            if (next == null) {
                feedback(full)
                return
            }
            dockStore.write(next)
            sharedDockFavorites = next
            feedback(message(next))
            return
        }

        var result = full
        features.updateWorkspaceHome(workspace.id, onFailure = feedback, onSaved = { feedback(result) }) { profile ->
            val current = profile.dockFavorites?.resolveDockComponents(apps) ?: shared
            val next = toggleDockComponent(current, app.component, installed)
            if (next == null) profile else {
                result = message(next)
                profile.copy(dockFavorites = next)
            }
        }
    }

    var console by mutableStateOf(ConsoleState())
        private set

    private val appCatalogRefresh = AppCatalogRefresh(viewModelScope) {
        if (catalog !is AppCatalog.Ready) catalog = AppCatalog.Loading
        val updated = appsRepository.loadCatalog()
        if (updated is AppCatalog.Ready || catalog !is AppCatalog.Ready) catalog = updated
        lastAppScanAt = SystemClock.elapsedRealtime()
    }

    init {
        Gestures.load(application)
        IconPreferences.load(application)
        scanApps()
        viewModelScope.launch {
            appsRepository.catalogChanges().collectLatest {
                // Package installs and updates can dispatch several callbacks in one batch.
                delay(250)
                scanApps()
            }
        }
    }

    fun scanApps() = appCatalogRefresh.request()

    fun refreshAppsOnForeground() {
        val lastScan = lastAppScanAt ?: return
        if (catalog is AppCatalog.Failed || SystemClock.elapsedRealtime() - lastScan >= 30_000L) {
            scanApps()
        }
    }

    fun selectPanel(panel: LauncherPanel) {
        if (panel != activePanel) {
            appSearchQuery = ""
            appLaunchError = null
        }
        activePanel = panel
    }

    fun searchApps(query: String) {
        appSearchQuery = query
    }

    fun clearAppSearch() {
        appSearchQuery = ""
        appLaunchError = null
    }

    fun openAppearance() {
        appearanceOpen = true
    }

    /** Runs a gesture action. Returns a short notice when the action could not run, otherwise null. */
    fun runGesture(action: GestureAction): String? = when (action) {
        GestureAction.NONE -> null
        GestureAction.SEARCH -> { overlay = LauncherOverlay.PALETTE; null }
        GestureAction.CONSOLE -> { overlay = LauncherOverlay.CONSOLE; null }
        GestureAction.APPS -> { selectPanel(LauncherPanel.APPS); null }
        GestureAction.DECK -> { openDeck(); null }
        GestureAction.LOCK_SCREEN -> systemGesture { it.lockScreen() }
        GestureAction.NOTIFICATIONS -> systemGesture { it.openNotifications() }
    }

    private fun systemGesture(perform: (ShamboAccessibilityService) -> Boolean): String? {
        val service = ShamboAccessibilityService.instance
            ?: return "Turn on SHAMBO in Accessibility settings first (Features > Launcher settings > Gestures)."
        return if (perform(service)) null else "This gesture is not available on this device."
    }

    fun closeAppearance() {
        appearanceOpen = false
    }

    fun openDeck() {
        features.clearNotice()
        overlay = LauncherOverlay.DECK
    }

    fun updateAppearance(settings: Appearance) {
        if (settings == appearance) return
        appearance = settings
        appearanceStore.write(settings)
    }

    fun showWidgetsSection() {
        updateAppearance(appearance.copy(hidden = appearance.hidden - HomeSection.WIDGETS))
    }

    fun pinHomeWidget(widget: HomeWidget): Boolean {
        val added = homeWidgets.pin(widget)
        if (added) showWidgetsSection()
        return added
    }

    fun importWallpaper(uri: Uri) {
        if (wallpaperBusy) return
        wallpaperBusy = true
        wallpaperMessage = null
        viewModelScope.launch {
            try {
                appearanceStore.importWallpaper(uri)
                wallpaperRevision++
                updateAppearance(appearance.copy(backdrop = BackdropStyle.IMAGE))
            } catch (failure: CancellationException) {
                throw failure
            } catch (_: Exception) {
                wallpaperMessage = "Could not use this image. Choose another."
            } finally {
                wallpaperBusy = false
            }
        }
    }

    fun importFont(uri: Uri) {
        if (fontBusy) return
        fontBusy = true
        fontMessage = null
        viewModelScope.launch {
            try {
                appearanceStore.customFont.import(uri)
                fontRevision++
                updateAppearance(appearance.copy(font = Typeface.CUSTOM))
            } catch (failure: CancellationException) {
                throw failure
            } catch (_: Exception) {
                fontMessage = "Could not use this font. Choose a TTF or OTF file under 12 MB."
            } finally {
                fontBusy = false
            }
        }
    }

    fun editCommand(input: String) {
        console = console.edit(input)
    }

    fun recallPreviousCommand() {
        console = console.recallPrevious()
    }

    fun recallNextCommand() {
        console = console.recallNext()
    }

    fun submitInput(): CommandDisposition = executeCommand(console.input)

    fun executeCommand(input: String): CommandDisposition {
        consoleJob?.cancel()
        console = console.submit(input)
        when (val result = TerminalCommandEngine.execute(input, catalog, theme, console.history)) {
            is TerminalCommandResult.Message -> showOutput(result.text)
            is TerminalCommandResult.Navigate -> {
                if (result.panel == LauncherPanel.HOME) {
                    returnHome()
                } else {
                    if (features.page != null) features.showLauncher()
                    selectPanel(result.panel)
                }
                showOutput("${result.panel} PANEL OPENED")
                return CommandDisposition.DISMISS
            }
            is TerminalCommandResult.Search -> {
                if (features.page != null) features.showLauncher()
                selectPanel(LauncherPanel.APPS)
                searchApps(result.query)
                showOutput("SEARCHING APPLICATIONS: ${result.query}")
                return CommandDisposition.DISMISS
            }
            is TerminalCommandResult.Launch -> {
                val error = openApp(result.app)
                showOutput(error ?: "LAUNCHING ${result.app.label}...")
                if (error == null) return CommandDisposition.DISMISS
            }
            is TerminalCommandResult.ChangeTheme -> {
                updateAppearance(appearance.copy(palette = result.profile, accent = ""))
                showOutput("THEME CHANGED // ${result.profile.title}")
                return CommandDisposition.DISMISS
            }
            TerminalCommandResult.OpenAppearance -> {
                openAppearance()
                return CommandDisposition.DISMISS
            }
            TerminalCommandResult.OpenDeck -> {
                openDeck()
                return CommandDisposition.DISMISS
            }
            is TerminalCommandResult.Feature -> {
                features.handle(result.request)
                return CommandDisposition.DISMISS
            }
            TerminalCommandResult.Battery -> showBattery()
            TerminalCommandResult.Clear -> showOutput("")
        }
        return CommandDisposition.SHOW_OUTPUT
    }

    suspend fun loadAppIcon(app: LauncherApp) = appsRepository.loadIcon(app, appearance.colors().primary.toArgb())

    suspend fun loadSystem() = deviceRepository.loadSystem()

    suspend fun loadHomeReadings() = deviceRepository.loadSystem(includeDetails = false)

    fun openApp(app: LauncherApp): String? {
        val result = appsRepository.launch(app)
        val error = result.errorFor(app.label)
        appLaunchError = error
        if (result == AppLaunchResult.UNAVAILABLE) scanApps()
        return error
    }

    fun openFolderEntry(entry: FolderEntry): String? = when (entry) {
        is FolderEntry.App -> {
            val installed = (catalog as? AppCatalog.Ready)?.apps
            val app = installed?.resolveSavedComponent(entry.component)
            when {
                app != null -> openApp(app)
                installed == null -> "The app list is still unavailable. Try again."
                else -> "${entry.label} is unavailable on this device."
            }
        }
        is FolderEntry.Shortcut -> appShortcuts.open(entry.action).errorFor(entry.label)
    }

    private fun showBattery() {
        showOutput("READING BATTERY STATUS...")
        consoleJob = viewModelScope.launch {
            showOutput(deviceRepository.loadBattery()?.consoleOutput() ?: "BATTERY INFORMATION UNAVAILABLE")
        }
    }

    private fun showOutput(output: String) {
        console = console.copy(output = output)
    }
}
