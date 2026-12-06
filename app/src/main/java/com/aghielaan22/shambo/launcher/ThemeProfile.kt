package com.aghielaan22.shambo.launcher

internal enum class ThemeProfile(val title: String, val keyword: String, val preferenceValue: Int) {
    GREEN("PHOSPHOR GREEN", "green", 0),
    AMBER("RETRO AMBER", "amber", 1),
    CYAN("CYBER CYAN", "cyan", 2),
    PURPLE("NEON PURPLE", "purple", 3);

    fun next(): ThemeProfile = entries[(ordinal + 1) % entries.size]
}
