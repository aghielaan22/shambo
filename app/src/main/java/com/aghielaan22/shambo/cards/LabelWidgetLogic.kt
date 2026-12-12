package com.aghielaan22.shambo.cards

import java.util.Locale

internal enum class LabelLayout(val label: String) {
    CARD("Card"), POSTER("Poster"), VINYL("Vinyl"), MINI("Mini")
}

internal enum class LabelBackdrop(val label: String) {
    ART("Album art"), GRADIENT("Gradient"), GLASS("Glass"), SOLID("Solid")
}

internal enum class LabelColors(val label: String) {
    ART("From album art"), THEME("Theme"), CUSTOM("Custom")
}

internal enum class LabelArtShape(val label: String) {
    ROUNDED("Rounded"), CIRCLE("Circle"), SHARP("Sharp")
}

internal enum class LabelControlsStyle(val label: String) {
    ROUND("Round"), PILL("Pill"), MINIMAL("Minimal")
}

private inline fun <reified T : Enum<T>> enumOr(name: String?, fallback: T): T =
    enumValues<T>().firstOrNull { it.name == name } ?: fallback

/** Everything the person can change about the LAbel widget. */
internal data class LabelWidgetStyle(
    val layout: LabelLayout = LabelLayout.CARD,
    val backdrop: LabelBackdrop = LabelBackdrop.ART,
    val colors: LabelColors = LabelColors.ART,
    val artShape: LabelArtShape = LabelArtShape.ROUNDED,
    val controls: LabelControlsStyle = LabelControlsStyle.ROUND,
    val customHue: Float = 265f,
    val cornerDp: Int = 28,
    val blur: Float = 0.6f,
    val darkness: Float = 0.45f,
    val textScale: Float = 1f,
    val showProgress: Boolean = true,
    val showTimes: Boolean = true,
    val showAlbum: Boolean = true,
    val spinVinyl: Boolean = true
) {
    fun sanitized(): LabelWidgetStyle = copy(
        customHue = customHue.coerceIn(0f, 360f),
        cornerDp = cornerDp.coerceIn(0, 40),
        blur = blur.coerceIn(0f, 1f),
        darkness = darkness.coerceIn(0f, 0.9f),
        textScale = textScale.coerceIn(0.8f, 1.3f)
    )

    fun toValues(): Map<String, String> = mapOf(
        "layout" to layout.name,
        "backdrop" to backdrop.name,
        "colors" to colors.name,
        "artShape" to artShape.name,
        "controls" to controls.name,
        "customHue" to customHue.toString(),
        "cornerDp" to cornerDp.toString(),
        "blur" to blur.toString(),
        "darkness" to darkness.toString(),
        "textScale" to textScale.toString(),
        "showProgress" to showProgress.toString(),
        "showTimes" to showTimes.toString(),
        "showAlbum" to showAlbum.toString(),
        "spinVinyl" to spinVinyl.toString()
    )

    companion object {
        fun fromValues(read: (String) -> String?): LabelWidgetStyle {
            val d = LabelWidgetStyle()
            return LabelWidgetStyle(
                layout = enumOr(read("layout"), d.layout),
                backdrop = enumOr(read("backdrop"), d.backdrop),
                colors = enumOr(read("colors"), d.colors),
                artShape = enumOr(read("artShape"), d.artShape),
                controls = enumOr(read("controls"), d.controls),
                customHue = read("customHue")?.toFloatOrNull() ?: d.customHue,
                cornerDp = read("cornerDp")?.toIntOrNull() ?: d.cornerDp,
                blur = read("blur")?.toFloatOrNull() ?: d.blur,
                darkness = read("darkness")?.toFloatOrNull() ?: d.darkness,
                textScale = read("textScale")?.toFloatOrNull() ?: d.textScale,
                showProgress = read("showProgress")?.toBooleanStrictOrNull() ?: d.showProgress,
                showTimes = read("showTimes")?.toBooleanStrictOrNull() ?: d.showTimes,
                showAlbum = read("showAlbum")?.toBooleanStrictOrNull() ?: d.showAlbum,
                spinVinyl = read("spinVinyl")?.toBooleanStrictOrNull() ?: d.spinVinyl
            ).sanitized()
        }
    }
}

/** Where the song is now, given when the player last reported its position. */
internal fun extrapolatePosition(
    position: Long,
    updatedAt: Long,
    now: Long,
    speed: Float,
    playing: Boolean,
    duration: Long
): Long {
    val moved = if (playing && updatedAt > 0L) ((now - updatedAt).coerceAtLeast(0L) * speed).toLong() else 0L
    val raw = (position + moved).coerceAtLeast(0L)
    return if (duration > 0L) raw.coerceAtMost(duration) else raw
}

internal fun progressOf(position: Long, duration: Long): Float =
    if (duration <= 0L) 0f else (position.toFloat() / duration).coerceIn(0f, 1f)

internal fun formatTime(ms: Long): String {
    val total = ms.coerceAtLeast(0L) / 1000L
    val hours = total / 3600
    val minutes = (total % 3600) / 60
    val seconds = total % 60
    return if (hours > 0) "%d:%02d:%02d".format(Locale.ROOT, hours, minutes, seconds)
    else "%d:%02d".format(Locale.ROOT, minutes, seconds)
}

/** A dark base tone and a bright accent, both ARGB ints. */
internal data class ArtColors(val base: Int, val accent: Int)

internal fun hsvToArgb(h: Float, s: Float, v: Float): Int {
    val sector = (((h % 360f) + 360f) % 360f) / 60f
    val i = sector.toInt()
    val f = sector - i
    val p = v * (1f - s)
    val q = v * (1f - s * f)
    val t = v * (1f - s * (1f - f))
    val (r, g, b) = when (i % 6) {
        0 -> Triple(v, t, p)
        1 -> Triple(q, v, p)
        2 -> Triple(p, v, t)
        3 -> Triple(p, q, v)
        4 -> Triple(t, p, v)
        else -> Triple(v, p, q)
    }
    return (0xFF shl 24) or ((r * 255f + 0.5f).toInt() shl 16) or
        ((g * 255f + 0.5f).toInt() shl 8) or (b * 255f + 0.5f).toInt()
}

/** Returns hue (0..360), saturation (0..1) and value (0..1). */
internal fun rgbToHsv(r: Int, g: Int, b: Int): FloatArray {
    val rf = r / 255f
    val gf = g / 255f
    val bf = b / 255f
    val max = maxOf(rf, gf, bf)
    val min = minOf(rf, gf, bf)
    val d = max - min
    val raw = when {
        d == 0f -> 0f
        max == rf -> 60f * (((gf - bf) / d) % 6f)
        max == gf -> 60f * ((bf - rf) / d + 2f)
        else -> 60f * ((rf - gf) / d + 4f)
    }
    val hue = if (raw < 0f) raw + 360f else raw
    val saturation = if (max == 0f) 0f else d / max
    return floatArrayOf(hue, saturation, max)
}

private const val NEUTRAL_ACCENT = 0xFFEDEDED.toInt()

/** Builds a dark base tone that suits [accent]. */
internal fun colorsFromAccent(accent: Int): ArtColors {
    val hsv = rgbToHsv((accent shr 16) and 0xFF, (accent shr 8) and 0xFF, accent and 0xFF)
    val base = hsvToArgb(hsv[0], (hsv[1] * 0.7f).coerceIn(0.2f, 0.7f), 0.17f)
    return ArtColors(base, accent)
}

/** Picks the most prominent colorful hue in the artwork as the accent. [pixels] are ARGB ints. */
internal fun artColorsFrom(pixels: IntArray, fallbackHue: Float = 265f): ArtColors {
    val bins = 24
    val weight = FloatArray(bins)
    val saturation = FloatArray(bins)
    val value = FloatArray(bins)
    var red = 0L
    var green = 0L
    var blue = 0L
    var count = 0
    for (pixel in pixels) {
        if ((pixel ushr 24) < 128) continue
        val r = (pixel shr 16) and 0xFF
        val g = (pixel shr 8) and 0xFF
        val b = pixel and 0xFF
        red += r
        green += g
        blue += b
        count++
        val hsv = rgbToHsv(r, g, b)
        val w = hsv[1] * hsv[2]
        if (w < 0.08f) continue
        val bin = (hsv[0] / 15f).toInt().coerceIn(0, bins - 1)
        weight[bin] += w
        saturation[bin] += hsv[1] * w
        value[bin] += hsv[2] * w
    }
    if (count == 0) {
        return colorsFromAccent(hsvToArgb(fallbackHue, 0.55f, 1f))
    }
    var best = -1
    var bestWeight = 0f
    for (i in 0 until bins) {
        if (weight[i] > bestWeight) {
            best = i
            bestWeight = weight[i]
        }
    }
    val average = rgbToHsv((red / count).toInt(), (green / count).toInt(), (blue / count).toInt())
    if (best < 0 || bestWeight < count * 0.02f) {
        return ArtColors(hsvToArgb(average[0], 0f, 0.17f), NEUTRAL_ACCENT)
    }
    val hue = best * 15f + 7.5f
    val accent = hsvToArgb(
        hue,
        (saturation[best] / bestWeight).coerceIn(0.45f, 1f),
        (value[best] / bestWeight).coerceIn(0.8f, 1f)
    )
    val base = hsvToArgb(hue, (average[1] * 0.9f).coerceIn(0.3f, 0.75f), 0.17f)
    return ArtColors(base, accent)
}
