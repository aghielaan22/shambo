package com.aghielaan22.shambo.widgets

import android.content.Context
import android.util.AtomicFile
import java.io.File
import java.io.FileNotFoundException
import java.io.IOException
import java.time.LocalDate
import java.time.LocalTime
import org.json.JSONArray
import org.json.JSONObject

internal class WidgetLayoutStore(context: Context) {
    private val file = AtomicFile(File(context.noBackupFilesDir, "home_widgets_v1.json"))

    fun read(): WidgetLayout = try {
        WidgetLayoutJson.decode(file.readFully().decodeToString())
    } catch (_: FileNotFoundException) {
        WidgetLayout()
    }

    fun write(layout: WidgetLayout) {
        val encoded = WidgetLayoutJson.encode(layout).encodeToByteArray()
        val stream = file.startWrite()
        try {
            stream.write(encoded)
            file.finishWrite(stream)
        } catch (error: IOException) {
            file.failWrite(stream)
            throw error
        }
    }
}

internal object WidgetLayoutJson {
    fun encode(layout: WidgetLayout): String = JSONObject().apply {
        put("widgets", JSONArray(layout.widgets.map(::encodeWidget)))
        put("cardSizes", JSONObject().apply { layout.cardSizes.forEach { (key, size) -> put(key, size.name) } })
        put("placements", JSONObject().apply {
            layout.placements.forEach { (key, placement) ->
                when (placement) {
                    WidgetPlacement.Home -> Unit
                    WidgetPlacement.Deck -> put(key, JSONObject().put("surface", "deck"))
                    is WidgetPlacement.Workspace -> put(key, JSONObject().put("workspace", placement.id))
                }
            }
        })
        put("stacks", JSONObject().apply {
            layout.stacks.forEach { (workspace, keys) -> put(workspace, JSONArray(keys)) }
        })
        layout.pending?.let {
            put("pending", JSONObject().put("stage", it.stage.name).put("widget", encodeWidget(it.widget)))
        }
    }.toString()

    fun decode(raw: String): WidgetLayout {
        val root = JSONObject(raw)
        val records = root.getJSONArray("widgets")
        val widgets = (0 until records.length()).mapNotNull { index ->
            records.optJSONObject(index)?.let(::decodeWidget)
        }.distinctBy { it.key }
        val pending = root.optJSONObject("pending")?.let {
            val stage = WidgetSetup.entries.firstOrNull { stage -> stage.name == it.optString("stage") }
            val widget = it.optJSONObject("widget")?.let(::decodeWidget) as? HomeWidget.Android
            if (stage == null || widget == null) null else PendingWidget(widget, stage)
        }
        val sizes = root.optJSONObject("cardSizes")
        val cardSizes = widgets.filterNot { it is HomeWidget.Android }.mapNotNull { card ->
            CardSize.entries.firstOrNull { it.name == sizes?.optString(card.key) }?.let { card.key to it }
        }.toMap()
        val locations = root.optJSONObject("placements")
        val placements = widgets.mapNotNull { widget ->
            val location = locations?.optJSONObject(widget.key) ?: return@mapNotNull null
            val workspace = location.optString("workspace")
            val placement = when {
                location.optString("surface") == "deck" -> WidgetPlacement.Deck
                workspace.isNotBlank() -> WidgetPlacement.Workspace(workspace)
                else -> return@mapNotNull null
            }
            widget.key to placement
        }.toMap()
        val stacks = buildMap {
            val stored = root.optJSONObject("stacks") ?: return@buildMap
            stored.keys().forEach { workspace ->
                val members = stored.optJSONArray(workspace) ?: return@forEach
                val keys = (0 until members.length()).map { members.optString(it) }.distinct()
                    .filter { placements[it] == WidgetPlacement.Workspace(workspace) }
                if (workspace.isNotBlank() && keys.isNotEmpty()) put(workspace, keys)
            }
        }
        return WidgetLayout(widgets, pending, cardSizes, placements, stacks)
    }

    private fun encodeWidget(widget: HomeWidget): JSONObject = JSONObject().apply {
        when (widget) {
            is HomeWidget.Android -> {
                put("type", "android")
                put("id", widget.id)
                put("provider", widget.provider)
                put("profile", widget.profile)
                put("label", widget.label)
                put("heightDp", widget.heightDp)
                put("widthDp", widget.widthDp)
            }
            is HomeWidget.Event -> {
                put("type", "event")
                put("key", widget.key)
                put("source", widget.sourceId)
                put("title", widget.title)
                put("date", widget.date.toString())
                put("time", widget.time?.toString().orEmpty())
                put("location", widget.location)
            }
            is HomeWidget.Reminder -> {
                put("type", "reminder")
                put("item", widget.itemId)
            }
            is HomeWidget.AppCard -> {
                put("type", "appCard")
                put("id", widget.id)
                put("app", widget.app.name)
            }
        }
    }

    private fun decodeWidget(json: JSONObject): HomeWidget? = when (json.optString("type")) {
        "android" -> {
            val id = json.optInt("id", -1)
            val provider = json.optString("provider")
            val profile = json.optLong("profile", -1)
            if (id <= 0 || provider.isBlank() || profile < 0) null else HomeWidget.Android(
                id, provider, profile, json.optString("label"), json.optInt("heightDp").coerceAtLeast(0),
                json.optInt("widthDp").coerceAtLeast(0)
            )
        }
        "event" -> runCatching {
            val key = json.getString("key")
            val title = json.getString("title")
            require(key.startsWith("event-") && title.isNotBlank())
            HomeWidget.Event(
                key, json.getString("source"), title, LocalDate.parse(json.getString("date")),
                json.optString("time").takeIf(String::isNotBlank)?.let(LocalTime::parse), json.optString("location")
            )
        }.getOrNull()
        "reminder" -> json.optString("item").takeIf(String::isNotBlank)?.let(HomeWidget::Reminder)
        "appCard" -> {
            val id = json.optString("id")
            val app = AppCardKind.entries.firstOrNull { it.name == json.optString("app") }
            if (id.isNotBlank() && app != null) HomeWidget.AppCard(id, app) else null
        }
        else -> null
    }
}
