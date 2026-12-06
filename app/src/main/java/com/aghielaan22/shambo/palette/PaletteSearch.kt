package com.aghielaan22.shambo.palette

import com.aghielaan22.shambo.apps.AppCatalog
import com.aghielaan22.shambo.apps.LauncherApp
import com.aghielaan22.shambo.console.TerminalCommandEngine

internal sealed interface PaletteAction {
    data class App(val app: LauncherApp) : PaletteAction
    data class Command(val input: String) : PaletteAction
    data class Complete(val input: String) : PaletteAction
}

internal data class PaletteCommand(val text: String, val action: PaletteAction)

internal data class PaletteResults(
    val apps: List<LauncherApp>,
    val commands: List<PaletteCommand>,
    val submit: PaletteAction?,
    val searchesApps: Boolean
)

internal object PaletteSearch {
    private val quickCommands = listOf("apps", "system", "battery", "help", "features")

    fun find(query: String, catalog: AppCatalog): PaletteResults {
        val input = query.trimStart()
        if (input.isEmpty()) {
            return PaletteResults(
                apps = emptyList(),
                commands = quickCommands.map(::commandAction),
                submit = null,
                searchesApps = false
            )
        }

        val trimmed = input.trimEnd()
        val (keyword, argument) = TerminalCommandEngine.parse(input)
        val isOpenQuery = keyword == "open" && input.any { it.isWhitespace() }
        val appQuery = if (isOpenQuery) argument else trimmed
        val apps = (catalog as? AppCatalog.Ready)?.apps.orEmpty()
            .filter { it.matches(appQuery) }
            .sortedBy { matchRank(it, appQuery) }
        val canRun = TerminalCommandEngine.canRun(trimmed)
        val suggestions = if (isOpenQuery) {
            emptyList()
        } else {
            TerminalCommandEngine.suggestions(input, catalog)
        }
        val commands = suggestions.map(::commandAction)
        val themeCompletion = if (keyword == "theme" && argument.isNotEmpty()) {
            commands.singleOrNull()?.action as? PaletteAction.Command
        } else {
            null
        }
        val submit = when {
            themeCompletion != null -> themeCompletion
            canRun -> PaletteAction.Command(trimmed)
            else -> defaultApp(appQuery, apps, commands)?.let { PaletteAction.App(it) }
        }

        return PaletteResults(
            apps = apps,
            commands = commands,
            submit = submit,
            searchesApps = !canRun || isOpenQuery
        )
    }

    private fun commandAction(text: String): PaletteCommand {
        val action = if (TerminalCommandEngine.canRun(text)) {
            PaletteAction.Command(text)
        } else {
            PaletteAction.Complete("$text ")
        }
        return PaletteCommand(text, action)
    }

    private fun defaultApp(
        query: String,
        apps: List<LauncherApp>,
        commands: List<PaletteCommand>
    ): LauncherApp? {
        if (query.isEmpty()) return null
        apps.firstOrNull { it.component == query }?.let { return it }
        val exact = apps.filter { matchRank(it, query) == 0 }
        if (exact.isNotEmpty()) return exact.singleOrNull()
        return apps.singleOrNull().takeIf { commands.isEmpty() }
    }

    private fun matchRank(app: LauncherApp, query: String): Int = when {
        app.label.equals(query, ignoreCase = true) ||
            app.packageName.equals(query, ignoreCase = true) ||
            app.component.equals(query, ignoreCase = true) -> 0
        app.label.startsWith(query, ignoreCase = true) -> 1
        app.label.contains(query, ignoreCase = true) -> 2
        else -> 3
    }
}
