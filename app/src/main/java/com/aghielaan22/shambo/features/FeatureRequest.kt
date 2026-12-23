package com.aghielaan22.shambo.features

internal sealed interface FeatureRequest {
    data class BigBrother(val section: String = "", val query: String = "") : FeatureRequest
    data class Workspaces(val name: String = "", val resume: Boolean = false) : FeatureRequest
    data class Recipes(val name: String = "", val run: Boolean = false) : FeatureRequest
    data class Focus(val minutes: Int) : FeatureRequest
    data class Find(val query: String) : FeatureRequest
    data object Guide : FeatureRequest
    data object Briefing : FeatureRequest
    data object Money : FeatureRequest
    data object Tools : FeatureRequest
    data object Settings : FeatureRequest
    data object SplitBill : FeatureRequest
    data object Calculator : FeatureRequest
    data class Invalid(val usage: String) : FeatureRequest
    data object Pet : FeatureRequest

    companion object {
        val keywords = listOf("guide", "big brother", "workspace", "resume", "recipe", "run", "focus", "brief", "find", "money", "tools", "settings", "split", "calc", "pet")

        fun parse(keyword: String, argument: String): FeatureRequest? = when (keyword) {
            "guide" -> if (argument.isBlank()) Guide else Invalid("guide")
            "big brother" -> when {
                argument.isBlank() -> BigBrother()
                argument.equals("scan", true) -> BigBrother("scan")
                argument.equals("library", true) -> BigBrother("library")
                argument.equals("find", true) -> BigBrother("library")
                argument.startsWith("find ", true) -> BigBrother("library", argument.substringAfter(' ').trim())
                else -> Invalid("big brother [scan|library|find <term>]")
            }
            "workspace" -> Workspaces(argument)
            "resume" -> Workspaces(argument, resume = true)
            "recipe" -> Recipes(argument)
            "run" -> if (argument.isBlank()) Invalid("run <recipe>") else Recipes(argument, run = true)
            "focus" -> {
                val minutes = argument.toIntOrNull() ?: if (argument.isBlank()) 25 else 0
                if (minutes in 1..180) Focus(minutes) else Invalid("focus <1–180 minutes>")
            }
            "brief" -> if (argument.isBlank()) Briefing else Invalid("brief")
            "money" -> if (argument.isBlank()) Money else Invalid("money")
            "tools" -> if (argument.isBlank()) Tools else Invalid("tools")
            "settings" -> if (argument.isBlank()) Settings else Invalid("settings")
            "split" -> if (argument.isBlank()) SplitBill else Invalid("split")
            "calc" -> if (argument.isBlank()) Calculator else Invalid("calc")
            "find" -> if (argument.isNotBlank()) Find(argument) else Invalid("find <term>")
            "pet" -> if (argument.isBlank()) Pet else Invalid("pet")
            else -> null
        }
    }
}
