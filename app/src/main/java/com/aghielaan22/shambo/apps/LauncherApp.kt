package com.aghielaan22.shambo.apps

import java.text.Normalizer

private val latinAccents = Regex("([A-Za-z])\\p{M}+")
private val labelSeparators = Regex("[\\p{P}\\p{Z}\\s]+")

private fun String.appSearchKey(): String {
    val decomposed = Normalizer.normalize(this, Normalizer.Form.NFD)
    val compact = decomposed.replace(latinAccents, "$1").replace(labelSeparators, "")
    return Normalizer.normalize(compact, Normalizer.Form.NFC)
}

internal data class LauncherApp(
    val label: String,
    val packageName: String,
    val activityName: String
) {
    val component = "$packageName/$activityName"
    private val searchKey by lazy { label.appSearchKey() }

    fun matches(query: String): Boolean {
        if (label.contains(query, ignoreCase = true) ||
            component.contains(query, ignoreCase = true)
        ) return true

        val queryKey = query.appSearchKey()
        return queryKey.isNotEmpty() && searchKey.contains(queryKey, ignoreCase = true)
    }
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
