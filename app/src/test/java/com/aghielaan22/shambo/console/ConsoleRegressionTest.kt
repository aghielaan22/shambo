package com.aghielaan22.shambo.console

import com.aghielaan22.shambo.apps.AppCatalog
import com.aghielaan22.shambo.apps.LauncherApp
import com.aghielaan22.shambo.launcher.LauncherPanel
import com.aghielaan22.shambo.launcher.ThemeProfile
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class ConsoleRegressionTest {
    private val camera = LauncherApp("Camera", "com.example.camera", "com.example.camera.Main")
    private val otherCamera = LauncherApp("Camera", "com.example.other", "com.example.other.Main")
    private val catalog = AppCatalog.Ready(listOf(camera, otherCamera))

    @Test
    fun exactPackageDisambiguatesDuplicateAppLabels() {
        assertEquals(TerminalCommandResult.Launch(camera), execute("OPEN   com.example.camera"))
    }

    @Test
    fun openAcceptsCompactAppNames() {
        val wallet = LauncherApp("Touch ’n Go eWallet", "com.example.wallet", "WalletActivity")
        assertEquals(
            TerminalCommandResult.Launch(wallet),
            execute("open touchngo", AppCatalog.Ready(listOf(wallet)))
        )
    }

    @Test
    fun ambiguousAppLabelsProduceRunnableComponentSuggestions() {
        val message = execute("open Camera") as TerminalCommandResult.Message
        val suggestions = TerminalCommandEngine.suggestions("open Cam", catalog)

        assertEquals(listOf("open ${camera.component}", "open ${otherCamera.component}"), suggestions)
        assertTrue(suggestions.all { it in message.text })
        assertEquals(TerminalCommandResult.Launch(camera), execute(suggestions[0]))
        assertEquals(TerminalCommandResult.Launch(otherCamera), execute(suggestions[1]))
    }

    @Test
    fun failedLoadingAndEmptyCatalogsTellTheUserDifferentThings() {
        assertEquals(
            TerminalCommandResult.Message("APP INDEX IS LOADING"),
            execute("open Camera", AppCatalog.Loading)
        )
        assertEquals(
            TerminalCommandResult.Message("OPEN APPS TO RETRY APP DISCOVERY"),
            execute("open Camera", AppCatalog.Failed)
        )
        assertEquals(
            TerminalCommandResult.Message("APPLICATION NOT FOUND: Camera"),
            execute("open Camera", AppCatalog.Ready(emptyList()))
        )
    }

    @Test
    fun themeAliasesAndPanelCommandsStillResolve() {
        assertEquals(TerminalCommandResult.ChangeTheme(ThemeProfile.GREEN), execute("theme phosphor"))
        assertEquals(TerminalCommandResult.ChangeTheme(ThemeProfile.AMBER), execute("theme next"))
        assertEquals(TerminalCommandResult.Navigate(LauncherPanel.SYSTEM), execute("system"))
        assertEquals(TerminalCommandResult.Search("Camera"), execute("search Camera"))
        assertEquals(TerminalCommandResult.OpenDeck, execute("deck"))
        assertEquals(TerminalCommandResult.Message("USAGE: DECK"), execute("deck extra"))
    }

    @Test
    fun historyNavigationRestoresDraftAndEditingStartsFresh() {
        val state = ConsoleState(history = listOf("apps", "battery"), input = "he")

        val latest = state.recallPrevious()
        assertEquals("battery", latest.input)
        assertEquals("apps", latest.recallPrevious().input)
        assertEquals(state, latest.recallNext())
        assertEquals(
            "battery",
            latest.edit("batt").recallPrevious().input
        )
        assertEquals("batt", latest.edit("batt").recallPrevious().recallNext().input)
    }

    @Test
    fun historyKeepsTwentyNonblankCommands() {
        val state = (1..25).fold(ConsoleState()) { session, index -> session.submit("  $index  ") }
        assertEquals("6", state.history.first())
        assertEquals("25", state.history.last())
        assertEquals(20, state.history.size)
        assertEquals(state.history, state.submit(" ").history)
    }

    private fun execute(input: String, apps: AppCatalog = catalog): TerminalCommandResult =
        TerminalCommandEngine.execute(input, apps, ThemeProfile.GREEN, emptyList())
}
