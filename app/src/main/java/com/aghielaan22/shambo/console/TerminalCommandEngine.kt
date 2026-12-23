package com.aghielaan22.shambo.console

import com.aghielaan22.shambo.apps.AppCatalog
import com.aghielaan22.shambo.apps.LauncherApp
import com.aghielaan22.shambo.apps.resolveSavedComponent
import com.aghielaan22.shambo.features.FeatureRequest
import com.aghielaan22.shambo.launcher.LauncherPanel
import com.aghielaan22.shambo.launcher.ThemeProfile
import java.util.Locale

internal sealed interface TerminalCommandResult {
    data class Message(val text: String) : TerminalCommandResult
    data class Navigate(val panel: LauncherPanel) : TerminalCommandResult
    data class Search(val query: String) : TerminalCommandResult
    data class Launch(val app: LauncherApp) : TerminalCommandResult
    data class ChangeTheme(val profile: ThemeProfile) : TerminalCommandResult
    data object OpenAppearance : TerminalCommandResult
    data object OpenDeck : TerminalCommandResult
    data class Feature(val request: FeatureRequest) : TerminalCommandResult
    data object Battery : TerminalCommandResult
    data object Clear : TerminalCommandResult
}

internal object TerminalCommandEngine {
    private const val BIG_BROTHER = "big brother"
    private val commandSeparator = Regex("\\s+")

    private enum class Command(val usage: String, val description: String) {
        HELP("help", "Show commands"),
        HOME("home", "Open home panel"),
        APPS("apps", "Open app index"),
        FEATURES("features", "Open SHAMBO features"),
        SYSTEM("system", "Open system panel"),
        OPEN("open <app>", "Launch an app by name, package, or component"),
        SEARCH("search <app>", "Search applications"),
        BATTERY("battery", "Show battery information"),
        THEME("theme <colour|next>", "Change or cycle the theme"),
        APPEARANCE("appearance", "Customize how SHAMBO looks"),
        DECK("deck", "Open Control Deck"),
        HISTORY("history", "Show previous commands"),
        CLEAR("clear", "Clear console");


        val keyword = usage.substringBefore(' ')
    }

    fun execute(
        input: String,
        catalog: AppCatalog,
        theme: ThemeProfile,
        history: List<String>
    ): TerminalCommandResult {
        val (keyword, argument) = parse(input.trim())
        if (keyword.isEmpty()) return TerminalCommandResult.Message("EMPTY COMMAND")

        FeatureRequest.parse(keyword, argument)?.let { request ->
            return if (request is FeatureRequest.Invalid) TerminalCommandResult.Message("USAGE: ${request.usage}")
            else TerminalCommandResult.Feature(request)
        }

        return when (Command.entries.firstOrNull { it.keyword == keyword }) {
            Command.HELP -> TerminalCommandResult.Message(
                Command.entries.joinToString(separator = "\n", prefix = "AVAILABLE COMMANDS\n\n") {
                    "${it.usage.padEnd(20)} ${it.description}"
                } + "\n\nbig brother [scan|library|find <term>]\nworkspace [name]   resume [name]" +
                        "\nrecipe [name]      run <recipe>\nfocus [minutes]    brief\nfind <term>         guide" +
                        "\nmoney              tools\nsplit              calc\nsettings           pet"
            )
            Command.FEATURES -> TerminalCommandResult.Navigate(LauncherPanel.FEATURES)
            Command.HOME -> TerminalCommandResult.Navigate(LauncherPanel.HOME)
            Command.APPS -> TerminalCommandResult.Navigate(LauncherPanel.APPS)
            Command.SYSTEM -> TerminalCommandResult.Navigate(LauncherPanel.SYSTEM)
            Command.OPEN -> open(argument, catalog)
            Command.SEARCH -> if (argument.isEmpty()) {
                TerminalCommandResult.Message("USAGE: SEARCH <APPLICATION NAME>")
            } else {
                TerminalCommandResult.Search(argument)
            }
            Command.BATTERY -> TerminalCommandResult.Battery
            Command.THEME -> changeTheme(argument, theme)
            Command.APPEARANCE -> if (argument.isBlank()) TerminalCommandResult.OpenAppearance
                else TerminalCommandResult.Message("USAGE: APPEARANCE")
            Command.DECK -> if (argument.isBlank()) TerminalCommandResult.OpenDeck
                else TerminalCommandResult.Message("USAGE: DECK")
            Command.HISTORY -> TerminalCommandResult.Message(
                if (history.isEmpty()) "NO COMMAND HISTORY"
                else history.takeLast(10).joinToString("\n") { "> $it" }
            )
            Command.CLEAR -> TerminalCommandResult.Clear
            null -> TerminalCommandResult.Message("UNKNOWN COMMAND: $keyword // TYPE HELP")
        }
    }

    fun suggestions(input: String, catalog: AppCatalog): List<String> {
        val trimmed = input.trimStart()
        if (trimmed.isEmpty()) return emptyList()
        val (keyword, argument) = parse(trimmed)

        if (trimmed.none { it.isWhitespace() }) {
            return (Command.entries.map { it.keyword } + FeatureRequest.keywords).filter { it.startsWith(keyword) }
        }

        if (keyword == "big" && "brother".startsWith(argument, ignoreCase = true)) {
            return listOf(BIG_BROTHER)
        }

        return when (keyword) {
            BIG_BROTHER -> listOf("scan", "library", "find")
                .filter { it.startsWith(argument, ignoreCase = true) }.map { "$BIG_BROTHER $it" }
            "theme" -> (ThemeProfile.entries.map { it.keyword } + "next")
                .filter { it.startsWith(argument, ignoreCase = true) }
                .map { "theme $it" }

            "open", "search" -> {
                val apps = (catalog as? AppCatalog.Ready)?.apps.orEmpty()
                apps.asSequence()
                    .filter { it.matches(argument) }
                    .map { app ->
                        val target = if (keyword == "open" && findApps(app.label, apps).size > 1) {
                            app.component
                        } else {
                            app.label
                        }
                        "$keyword $target"
                    }
                    .distinct()
                    .take(4)
                    .toList()
            }

            else -> emptyList()
        }
    }

    fun canRun(input: String): Boolean {
        val (keyword, argument) = parse(input.trim())
        FeatureRequest.parse(keyword, argument)?.let { return it !is FeatureRequest.Invalid }
        return when (Command.entries.firstOrNull { it.keyword == keyword }) {
            Command.OPEN, Command.SEARCH -> argument.isNotEmpty()
            Command.THEME -> true
            null -> false
            else -> argument.isEmpty()
        }
    }

    fun parse(input: String): Pair<String, String> {
        val parts = input.split(commandSeparator, limit = 2)
        val keyword = parts.first().lowercase(Locale.ROOT)
        val argument = parts.getOrNull(1).orEmpty().trim()
        if (keyword == "big") {
            val tail = argument.split(commandSeparator, limit = 2)
            if (tail.first().equals("brother", ignoreCase = true)) {
                return BIG_BROTHER to tail.getOrNull(1).orEmpty().trim()
            }
        }
        return keyword to argument
    }


    private fun open(argument: String, catalog: AppCatalog): TerminalCommandResult {
        if (argument.isEmpty()) {
            return TerminalCommandResult.Message("USAGE: OPEN <APPLICATION NAME>")
        }

        val apps = when (catalog) {
            AppCatalog.Loading -> return TerminalCommandResult.Message("APP INDEX IS LOADING")
            AppCatalog.Failed -> return TerminalCommandResult.Message("OPEN APPS TO RETRY APP DISCOVERY")
            is AppCatalog.Ready -> catalog.apps
        }

        val matches = findApps(argument, apps)
        return when (matches.size) {
            0 -> TerminalCommandResult.Message("APPLICATION NOT FOUND: $argument")
            1 -> TerminalCommandResult.Launch(matches.first())
            else -> TerminalCommandResult.Message(
                matches.take(5).joinToString(separator = "\n", prefix = "MULTIPLE MATCHES\n") {
                    "${it.label} → open ${it.component}"
                }
            )
        }
    }

    private fun findApps(argument: String, apps: List<LauncherApp>): List<LauncherApp> {
        apps.resolveSavedComponent(argument)?.let { return listOf(it) }
        val exact = apps.filter {
            it.label.equals(argument, ignoreCase = true) ||
                it.packageName.equals(argument, ignoreCase = true) ||
                it.component.equals(argument, ignoreCase = true)
        }
        return exact.ifEmpty { apps.filter { it.matches(argument) } }
    }

    private fun changeTheme(argument: String, current: ThemeProfile): TerminalCommandResult {
        if (argument.isBlank() || argument.equals("next", ignoreCase = true)) {
            return TerminalCommandResult.ChangeTheme(current.next())
        }

        val profile = ThemeProfile.entries.firstOrNull {
            it.keyword.equals(argument, ignoreCase = true) ||
                it.title.equals(argument, ignoreCase = true)
        } ?: ThemeProfile.GREEN.takeIf { argument.equals("phosphor", ignoreCase = true) }

        return if (profile == null) TerminalCommandResult.Message("UNKNOWN THEME: $argument")
        else TerminalCommandResult.ChangeTheme(profile)
    }
}
