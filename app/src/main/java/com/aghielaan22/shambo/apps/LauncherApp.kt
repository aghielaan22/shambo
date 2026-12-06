package com.aghielaan22.shambo.apps

internal data class LauncherApp(
    val label: String,
    val packageName: String,
    val activityName: String
) {
    val component = "$packageName/$activityName"

    fun matches(query: String): Boolean =
        label.contains(query, ignoreCase = true) ||
            component.contains(query, ignoreCase = true)
}

internal sealed interface AppCatalog {
    data object Loading : AppCatalog
    data object Failed : AppCatalog
    data class Ready(val apps: List<LauncherApp>) : AppCatalog
}

internal enum class AppLaunchResult {
    OPENED,
    UNAVAILABLE,
    BLOCKED,
    FAILED;

    fun errorFor(label: String): String? = when (this) {
        OPENED -> null
        UNAVAILABLE -> "$label is no longer available."
        BLOCKED -> "Android blocked access to $label."
        FAILED -> "Could not open $label. Try again."
    }
}
