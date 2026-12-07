package com.aghielaan22.shambo.appearance

import org.json.JSONArray
import org.json.JSONObject

internal object AppearanceCodec {
    private const val LAYOUT_VERSION = 1

    fun encode(a: Appearance): String = JSONObject().apply {
        put("palette", a.palette.name)
        put("accent", a.accent)
        put("backdrop", a.backdrop.name)
        put("dim", a.backdropDim.toDouble())
        put("zoom", a.backdropZoom.toDouble())
        put("grain", a.grain.toDouble())
        put("scanlines", a.scanlines.toDouble())
        put("font", a.font.name)
        put("textScale", a.textScale.toDouble())
        put("textWeight", a.textWeight.toDouble())
        put("tracking", a.tracking.toDouble())
        put("spacing", a.spacing.toDouble())
        put("dock", a.dock.name)
        put("dockOnTop", a.dockOnTop)
        put("showBrand", a.showBrand)
        put("appIndex", a.appIndex.name)
        put("showPackages", a.showPackages)
        put("layoutVersion", LAYOUT_VERSION)
        put("order", JSONArray(a.order.map { it.name }))
        put("hidden", JSONArray(a.hidden.map { it.name }))
        put("glass", JSONObject().apply {
            val g = a.glass
            put("enabled", g.enabled)
            put("optical", g.optical)
            put("opacity", g.opacity.toDouble())
            put("blur", g.blur.toDouble())
            put("refraction", g.refraction.toDouble())
            put("dispersion", g.dispersion.toDouble())
            put("lensDepth", g.lensDepth.toDouble())
            put("reflection", g.reflection.toDouble())
            put("reflectionWidth", g.reflectionWidth.toDouble())
            put("lightDirection", g.lightDirection.toDouble())
            put("rim", g.rim.toDouble())
            put("rimWidth", g.rimWidth.toDouble())
            put("tint", g.tint.toDouble())
            put("shadow", g.shadow.toDouble())
            put("corners", g.corners.toDouble())
        })
        put("clock", JSONObject().apply {
            val c = a.clock
            put("style", c.style.name)
            put("format", c.format.name)
            put("position", c.position.name)
            put("face", c.face.name)
            put("size", c.size.toDouble())
            put("weight", c.weight.toDouble())
            put("glow", c.glow.toDouble())
            put("showDate", c.showDate)
            put("showSeconds", c.showSeconds)
        })
    }.toString()

    fun decode(value: String, defaults: Appearance = Appearance()): Appearance {
        val json = JSONObject(value)
        val g = json.optJSONObject("glass") ?: JSONObject()
        val c = json.optJSONObject("clock") ?: JSONObject()
        val savedOrder = json.sections("order").distinct().toMutableList()
        if (HomeSection.CLOCK in savedOrder && HomeSection.WIDGETS !in savedOrder) {
            savedOrder.add(savedOrder.indexOf(HomeSection.CLOCK) + 1, HomeSection.WIDGETS)
        }
        val order = (savedOrder + defaults.order).distinct()
        val migratedOrder = if (json.optInt("layoutVersion") < LAYOUT_VERSION) {
            listOf(HomeSection.FOLDERS) + (order - HomeSection.FOLDERS)
        } else order
        return defaults.copy(
            palette = json.option("palette", defaults.palette),
            accent = validAccent(json.optString("accent")).orEmpty(),
            backdrop = json.option("backdrop", defaults.backdrop),
            backdropDim = json.amount("dim", defaults.backdropDim),
            backdropZoom = json.amount("zoom", defaults.backdropZoom),
            grain = json.amount("grain", defaults.grain),
            scanlines = json.amount("scanlines", defaults.scanlines),
            font = json.option("font", defaults.font),
            textScale = json.amount("textScale", defaults.textScale),
            textWeight = json.amount("textWeight", defaults.textWeight),
            tracking = json.amount("tracking", defaults.tracking),
            spacing = json.amount("spacing", defaults.spacing),
            dock = json.option("dock", defaults.dock),
            dockOnTop = json.optBoolean("dockOnTop", defaults.dockOnTop),
            showBrand = json.optBoolean("showBrand", defaults.showBrand),
            appIndex = json.option("appIndex", defaults.appIndex),
            showPackages = json.optBoolean("showPackages", defaults.showPackages),
            order = migratedOrder,
            hidden = if (json.has("hidden")) json.sections("hidden").toSet() else defaults.hidden,
            glass = defaults.glass.run {
                copy(
                    enabled = g.optBoolean("enabled", enabled),
                    optical = g.optBoolean("optical", optical),
                    opacity = g.amount("opacity", opacity),
                    blur = g.amount("blur", blur),
                    refraction = g.amount("refraction", refraction),
                    dispersion = g.amount("dispersion", dispersion),
                    lensDepth = g.amount("lensDepth", lensDepth),
                    reflection = g.amount("reflection", reflection),
                    reflectionWidth = g.amount("reflectionWidth", reflectionWidth),
                    lightDirection = g.amount("lightDirection", lightDirection),
                    rim = g.amount("rim", rim),
                    rimWidth = g.amount("rimWidth", rimWidth),
                    tint = g.amount("tint", tint),
                    shadow = g.amount("shadow", shadow),
                    corners = g.amount("corners", corners)
                )
            },
            clock = defaults.clock.run {
                copy(
                    style = c.option("style", style),
                    format = c.option("format", format),
                    position = c.option("position", position),
                    face = c.option("face", face),
                    size = c.amount("size", size),
                    weight = c.amount("weight", weight),
                    glow = c.amount("glow", glow),
                    showDate = c.optBoolean("showDate", showDate),
                    showSeconds = c.optBoolean("showSeconds", showSeconds)
                )
            }
        )
    }

    private fun JSONObject.amount(key: String, fallback: Float) =
        optDouble(key, fallback.toDouble()).toFloat().takeIf(Float::isFinite)?.coerceIn(0f, 1f) ?: fallback

    private inline fun <reified T : Enum<T>> JSONObject.option(key: String, default: T): T =
        enumValues<T>().firstOrNull { it.name == optString(key) } ?: default

    private fun JSONObject.sections(key: String): List<HomeSection> {
        val array = optJSONArray(key) ?: return emptyList()
        return (0 until minOf(array.length(), 64)).mapNotNull { index ->
            HomeSection.entries.firstOrNull { it.name == array.optString(index) }
        }
    }
}
