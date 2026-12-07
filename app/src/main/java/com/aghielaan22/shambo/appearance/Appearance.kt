package com.aghielaan22.shambo.appearance

import androidx.compose.runtime.Immutable
import androidx.compose.ui.text.font.FontFamily
import com.aghielaan22.shambo.launcher.ThemeProfile

internal interface AppearanceOption {
    val label: String
}

internal enum class BackdropStyle(override val label: String) : AppearanceOption {
    PRISM("Prism"), AURORA("Aurora"), GRID("Terminal grid"), SOLID("Solid"), IMAGE("My image")
}

internal enum class ClockStyle(override val label: String) : AppearanceOption {
    DISPLAY("Digital"), STACKED("Stacked"), DIAL("Analog"), SEGMENTS("Seven-segment"), MINIMAL("Minimal")
}

internal enum class TimeFormat(override val label: String) : AppearanceOption {
    SYSTEM("System"), TWELVE("12-hour"), TWENTY_FOUR("24-hour")
}

internal enum class ClockPosition(override val label: String) : AppearanceOption {
    START("Start"), CENTER("Center"), END("End")
}

internal enum class Typeface(override val label: String, val family: FontFamily) : AppearanceOption {
    SYSTEM("System", FontFamily.Default),
    MONO("Terminal", FontFamily.Monospace),
    SANS("Sans", FontFamily.SansSerif),
    SERIF("Serif", FontFamily.Serif),
    HAND("Handwritten", FontFamily.Cursive),
    CUSTOM("My font", FontFamily.Default)
}

internal enum class HomeSection(override val label: String) : AppearanceOption {
    FOLDERS("Folders"), CLOCK("Clock"), WIDGETS("Widgets"), READINGS("System readings"),
    RESUME("Resume workspace"), PINS("Pinned actions"), COMMANDS("Quick commands")
}

internal enum class DockStyle(override val label: String) : AppearanceOption {
    FLOATING("Floating"), FULL("Full width"), COMPACT("Compact")
}

internal enum class AppIndexStyle(override val label: String) : AppearanceOption {
    LIST("Icon list"), GRID("Icon grid"), LABELS("Text list")
}

@Immutable
internal data class GlassSettings(
    val enabled: Boolean = true,
    val opacity: Float = .56f,
    val blur: Float = .31f,
    val refraction: Float = .60f,
    val dispersion: Float = .30f,
    val lensDepth: Float = .46f,
    val reflection: Float = .65f,
    val reflectionWidth: Float = .37f,
    val lightDirection: Float = .13f,
    val rim: Float = .72f,
    val rimWidth: Float = .33f,
    val tint: Float = .20f,
    val shadow: Float = .48f,
    val corners: Float = .62f,
    val optical: Boolean = false
) {
    val cornerDp: Float get() = corners * 36f
}

@Immutable
internal data class ClockSettings(
    val style: ClockStyle = ClockStyle.DISPLAY,
    val format: TimeFormat = TimeFormat.SYSTEM,
    val position: ClockPosition = ClockPosition.START,
    val face: Typeface = Typeface.MONO,
    val size: Float = .68f,
    val weight: Float = .76f,
    val glow: Float = .24f,
    val showDate: Boolean = true,
    val showSeconds: Boolean = true
)

internal data class Appearance(
    val palette: ThemeProfile = ThemeProfile.GREEN,
    val accent: String = "",
    val backdrop: BackdropStyle = BackdropStyle.PRISM,
    val backdropDim: Float = .29f,
    val backdropZoom: Float = 0f,
    val grain: Float = .17f,
    val scanlines: Float = 0f,
    val glass: GlassSettings = GlassSettings(),
    val clock: ClockSettings = ClockSettings(),
    val font: Typeface = Typeface.SANS,
    val textScale: Float = .41f,
    val textWeight: Float = .45f,
    val tracking: Float = .22f,
    val spacing: Float = .46f,
    val dock: DockStyle = DockStyle.FLOATING,
    val dockOnTop: Boolean = true,
    val showBrand: Boolean = true,
    val appIndex: AppIndexStyle = AppIndexStyle.LIST,
    val showPackages: Boolean = false,
    val order: List<HomeSection> = HomeSection.entries,
    val hidden: Set<HomeSection> = emptySet()
) {
    val textMultiplier: Float get() = .84f + textScale * .39f
    val horizontalGutter: Float get() = 12f + spacing * 12f
    val sectionGap: Float get() = 6f + spacing * 14f
    val cardPadding: Float get() = 10f + spacing * 10f

    fun move(section: HomeSection, offset: Int): Appearance {
        val index = order.indexOf(section)
        val destination = index + offset
        if (index < 0 || destination !in order.indices) return this
        val updated = order.toMutableList()
        updated.add(destination, updated.removeAt(index))
        return copy(order = updated)
    }
}

internal enum class AppearancePreset(override val label: String) : AppearanceOption {
    PRISM("Prism"), NOCTURNE("Nocturne"), EMBER("Ember"), TERMINAL("Terminal");

    fun settings(): Appearance = when (this) {
        PRISM -> Appearance()
        NOCTURNE -> Appearance(
            palette = ThemeProfile.PURPLE, backdrop = BackdropStyle.AURORA, backdropDim = .42f,
            glass = GlassSettings(opacity = .69f, dispersion = .46f, corners = .82f),
            clock = ClockSettings(style = ClockStyle.STACKED, face = Typeface.SERIF,
                position = ClockPosition.CENTER, size = .62f, showSeconds = false)
        )
        EMBER -> Appearance(
            palette = ThemeProfile.AMBER, backdrop = BackdropStyle.AURORA, backdropDim = .33f,
            glass = GlassSettings(opacity = .70f, dispersion = .15f, reflection = .37f, corners = .55f),
            clock = ClockSettings(style = ClockStyle.DIAL, position = ClockPosition.CENTER, showSeconds = false)
        )
        TERMINAL -> Appearance(
            backdrop = BackdropStyle.GRID, backdropDim = .55f, scanlines = .27f, grain = .25f,
            glass = GlassSettings(enabled = false, corners = .08f, shadow = 0f),
            clock = ClockSettings(style = ClockStyle.SEGMENTS, size = .72f),
            font = Typeface.MONO, tracking = .34f, spacing = .22f, dock = DockStyle.FULL
        )
    }
}

internal fun validAccent(value: String): String? {
    val digits = value.trim().removePrefix("#")
    return if (digits.length == 6 && digits.all { it in "0123456789abcdefABCDEF" }) {
        "#" + digits.uppercase(java.util.Locale.ROOT)
    } else null
}
