package com.aghielaan22.shambo.apps

import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.content.res.Resources
import android.graphics.drawable.Drawable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.core.content.edit
import org.xmlpull.v1.XmlPullParser
import org.xmlpull.v1.XmlPullParserFactory

internal enum class IconStyle(val label: String) {
    SYSTEM("System icons"),
    THEMED("Themed icons"),
    PACK("Icon pack");

    fun next(): IconStyle = entries[(ordinal + 1) % entries.size]

    companion object {
        fun fromName(name: String?): IconStyle = entries.firstOrNull { it.name == name } ?: SYSTEM
    }
}

internal data class IconSettings(val style: IconStyle = IconStyle.SYSTEM, val pack: String = "") {
    /** Changes whenever the rendered icons would change. */
    val cacheKey: String get() = "${style.name}|${if (style == IconStyle.PACK) pack else ""}"
}

/** Process-wide icon settings. Reading [settings] inside Compose observes changes. */
internal object IconPreferences {
    private const val FILE = "shambo_icons"

    var settings by mutableStateOf(IconSettings())
        private set

    private var loaded = false

    fun load(context: Context) {
        if (loaded) return
        loaded = true
        val saved = context.applicationContext.getSharedPreferences(FILE, Context.MODE_PRIVATE).all
        settings = IconSettings(
            style = IconStyle.fromName(saved["style"] as? String),
            pack = (saved["pack"] as? String).orEmpty()
        )
    }

    fun update(context: Context, next: IconSettings) {
        loaded = true
        settings = next
        context.applicationContext.getSharedPreferences(FILE, Context.MODE_PRIVATE).edit {
            putString("style", next.style.name)
            putString("pack", next.pack)
        }
    }
}

internal data class IconPackInfo(val packageName: String, val label: String)

internal object IconPacks {
    private val launcherActions = listOf(
        "org.adw.launcher.THEMES",
        "com.novalauncher.THEME",
        "com.anddoes.launcher.THEME"
    )
    private val cuscon = listOf("com.froxot.cuscon", "com.froxot.cuscon.foss")

    fun installed(context: Context): List<IconPackInfo> {
        val packageManager = context.packageManager
        val found = linkedMapOf<String, String>()
        launcherActions.forEach { action ->
            val matches = try {
                packageManager.queryIntentActivities(Intent(action), 0)
            } catch (_: RuntimeException) {
                emptyList()
            }
            matches.forEach { match ->
                val app = match.activityInfo?.applicationInfo ?: return@forEach
                if (app.packageName !in found) found[app.packageName] = app.loadLabel(packageManager).toString()
            }
        }
        cuscon.forEach { name ->
            if (name !in found) {
                try {
                    found[name] = packageManager.getApplicationInfo(name, 0).loadLabel(packageManager).toString()
                } catch (_: PackageManager.NameNotFoundException) {
                    // Not installed.
                }
            }
        }
        return found.map { IconPackInfo(it.key, it.value) }
            .sortedWith(compareBy({ it.packageName !in cuscon }, { it.label.lowercase() }))
    }
}

/**
 * Reads an installed icon pack (the common appfilter.xml format used by Cuscon and most packs).
 * Icons are read from the pack app at run time and are never copied into SHAMBO.
 */
internal class IconPack private constructor(
    private val resources: Resources,
    private val packageName: String,
    private val byComponent: Map<String, String>,
    private val byPackage: Map<String, String>
) {
    fun drawableFor(app: LauncherApp): Drawable? {
        val name = byComponent[app.component] ?: byPackage[app.packageName] ?: return null
        val id = resources.getIdentifier(name, "drawable", packageName)
        if (id == 0) return null
        return try {
            resources.getDrawable(id, null)
        } catch (_: Resources.NotFoundException) {
            null
        }
    }

    companion object {
        fun load(context: Context, packageName: String): IconPack? = try {
            val resources = context.packageManager.getResourcesForApplication(packageName)
            val byComponent = LinkedHashMap<String, String>()
            val byPackage = LinkedHashMap<String, String>()
            readAppFilter(resources, packageName, byComponent, byPackage)
            if (byComponent.isEmpty()) null else IconPack(resources, packageName, byComponent, byPackage)
        } catch (_: Exception) {
            null
        }

        private fun readAppFilter(
            resources: Resources,
            packageName: String,
            byComponent: MutableMap<String, String>,
            byPackage: MutableMap<String, String>
        ) {
            fun scan(parser: XmlPullParser) {
                var event = parser.eventType
                while (event != XmlPullParser.END_DOCUMENT) {
                    if (event == XmlPullParser.START_TAG && parser.name == "item") {
                        val key = parser.getAttributeValue(null, "component")?.let(::normalizeComponent)
                        val drawable = parser.getAttributeValue(null, "drawable")
                        if (key != null && !drawable.isNullOrBlank()) {
                            if (key !in byComponent) byComponent[key] = drawable
                            val owner = key.substringBefore('/')
                            if (owner !in byPackage) byPackage[owner] = drawable
                        }
                    }
                    event = parser.next()
                }
            }

            val xmlId = resources.getIdentifier("appfilter", "xml", packageName)
            if (xmlId != 0) {
                val parser = resources.getXml(xmlId)
                try {
                    scan(parser)
                } finally {
                    parser.close()
                }
            } else {
                resources.assets.open("appfilter.xml").use { stream ->
                    val parser = XmlPullParserFactory.newInstance().newPullParser()
                    parser.setInput(stream, null)
                    scan(parser)
                }
            }
        }
    }
}

/** Turns "ComponentInfo{pkg/pkg.Activity}" (or "pkg/.Activity") into "pkg/pkg.Activity". */
internal fun normalizeComponent(raw: String): String? {
    val inner = if ('{' in raw) raw.substringAfter('{').substringBefore('}') else raw
    val parts = inner.trim().split('/')
    if (parts.size != 2) return null
    val owner = parts[0].trim()
    var activity = parts[1].trim()
    if (owner.isEmpty() || activity.isEmpty()) return null
    if (activity.startsWith('.')) activity = owner + activity
    return "$owner/$activity"
}
