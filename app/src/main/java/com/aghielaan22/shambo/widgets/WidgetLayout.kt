package com.aghielaan22.shambo.widgets

import java.time.LocalDate
import java.time.LocalTime
import java.time.temporal.ChronoUnit

internal sealed interface HomeWidget {
    val key: String

    data class Android(
        val id: Int,
        val provider: String,
        val profile: Long,
        val label: String,
        val heightDp: Int = 0,
        val widthDp: Int = 0
    ) : HomeWidget {
        override val key get() = "android-$id"
    }

    data class Event(
        override val key: String,
        val sourceId: String,
        val title: String,
        val date: LocalDate,
        val time: LocalTime?,
        val location: String
    ) : HomeWidget

    data class Reminder(val itemId: String) : HomeWidget {
        override val key get() = "reminder-$itemId"
    }

    data class AppCard(val id: String, val app: AppCardKind) : HomeWidget {
        override val key get() = "app-card-$id"
    }
}

internal enum class AppCardKind(val title: String) {
    LABEL("LAbel playback"), ZARCHIVER("ZArchiver files")
}

internal enum class WidgetSetup { BIND, CONFIGURE, RECONFIGURE }

internal data class PendingWidget(val widget: HomeWidget.Android, val stage: WidgetSetup)

internal enum class CardSize(val label: String, val width: Float) {
    COMPACT("Compact", .76f), MEDIUM("Medium", .88f), FULL("Full width", 1f)
}

internal sealed interface WidgetPlacement {
    data object Home : WidgetPlacement
    data object Deck : WidgetPlacement
    data class Workspace(val id: String) : WidgetPlacement
}

internal data class WidgetLayout(
    val widgets: List<HomeWidget> = emptyList(),
    val pending: PendingWidget? = null,
    val cardSizes: Map<String, CardSize> = emptyMap(),
    val placements: Map<String, WidgetPlacement> = emptyMap(),
    val stacks: Map<String, List<String>> = emptyMap()
) {
    fun retainedAndroidWidgetIds(): Set<Int> = buildSet {
        widgets.filterIsInstance<HomeWidget.Android>().forEach { add(it.id) }
        pending?.let { add(it.widget.id) }
    }

    fun placement(key: String): WidgetPlacement = placements[key] ?: WidgetPlacement.Home

    fun place(key: String, destination: WidgetPlacement): WidgetLayout {
        if (widgets.none { it.key == key }) return this
        val assigned = if (destination == WidgetPlacement.Home) placements - key else placements + (key to destination)
        return withoutStackEntry(key).copy(placements = assigned)
    }

    fun stack(key: String, workspaceId: String): WidgetLayout {
        if (workspaceId.isBlank() || widgets.none { it.key == key }) return this
        if (key in stacks[workspaceId].orEmpty()) return this
        val updated = place(key, WidgetPlacement.Workspace(workspaceId))
        return updated.copy(stacks = updated.stacks + (workspaceId to (updated.stacks[workspaceId].orEmpty() + key)))
    }

    fun withoutStackEntry(key: String): WidgetLayout {
        if (stacks.values.none { key in it }) return this
        return copy(stacks = stacks.mapValues { (_, keys) -> keys - key }.filterValues { it.isNotEmpty() })
    }

    fun stackMembers(workspaceId: String, visible: List<HomeWidget>): List<HomeWidget> {
        val entries = visible.associateBy { it.key }
        return stacks[workspaceId].orEmpty().mapNotNull(entries::get)
    }

    fun moveStackEntry(workspaceId: String, key: String, offset: Int): WidgetLayout {
        val entries = stacks[workspaceId].orEmpty()
        val from = entries.indexOf(key)
        val to = from + offset
        if (from < 0 || to !in entries.indices) return this
        val updated = entries.toMutableList()
        updated.add(to, updated.removeAt(from))
        return copy(stacks = stacks + (workspaceId to updated))
    }

    fun addAppCard(card: HomeWidget.AppCard, destination: WidgetPlacement): WidgetLayout {
        if (widgets.any { it is HomeWidget.AppCard && it.app == card.app && placement(it.key) == destination }) return this
        return pin(card).place(card.key, destination)
    }

    fun visible(inDeck: Boolean, activeWorkspace: String?, workspaceIds: Set<String>?): List<HomeWidget> =
        widgets.filter { widget ->
            when (val placement = placement(widget.key)) {
                WidgetPlacement.Home -> !inDeck
                WidgetPlacement.Deck -> inDeck
                is WidgetPlacement.Workspace -> !inDeck && (
                    placement.id == activeWorkspace || workspaceIds?.contains(placement.id) == false
                )
            }
        }

    fun move(key: String, offset: Int, visible: List<HomeWidget> = widgets): WidgetLayout {
        val index = visible.indexOfFirst { it.key == key }
        if (index < 0) return this
        val destination = visible.getOrNull(index + offset) ?: return this
        val ordered = widgets.toMutableList()
        val from = ordered.indexOfFirst { it.key == key }
        val to = ordered.indexOfFirst { it.key == destination.key }
        if (from < 0 || to < 0) return this
        ordered.add(to, ordered.removeAt(from))
        return copy(widgets = ordered)
    }

    fun pin(widget: HomeWidget): WidgetLayout {
        val index = widgets.indexOfFirst { it.key == widget.key }
        if (index < 0) return copy(widgets = widgets + widget)
        val updated = widgets.toMutableList()
        updated[index] = widget
        return copy(widgets = updated)
    }

    fun remove(key: String): WidgetLayout = withoutStackEntry(key).copy(
        widgets = widgets.filterNot { it.key == key },
        cardSizes = cardSizes - key,
        placements = placements - key
    )

    fun resizeCard(key: String, size: CardSize): WidgetLayout =
        if (widgets.none { it.key == key && it !is HomeWidget.Android }) this
        else copy(cardSizes = if (size == CardSize.FULL) cardSizes - key else cardSizes + (key to size))

    fun resize(widget: HomeWidget.Android, widthDp: Int, heightDp: Int): WidgetLayout = copy(
        widgets = widgets.map {
            if (it.key == widget.key && it is HomeWidget.Android) {
                it.copy(widthDp = widthDp.coerceAtLeast(0), heightDp = heightDp.coerceAtLeast(0))
            } else it
        }
    )

    fun finishSetup(): WidgetLayout {
        val setup = pending ?: return this
        return if (setup.stage == WidgetSetup.RECONFIGURE || widgets.any { it.key == setup.widget.key }) {
            copy(pending = null)
        } else copy(pending = null).pin(setup.widget)
    }
}

internal fun currentStackKey(entries: List<HomeWidget>, preferred: String?): String? =
    preferred?.takeIf { key -> entries.any { it.key == key } } ?: entries.firstOrNull()?.key

internal fun daysUntil(date: LocalDate, today: LocalDate): Long = ChronoUnit.DAYS.between(today, date)

internal data class WidgetAxis(val initial: Int, val minimum: Int, val maximum: Int, val resizable: Boolean) {
    fun size(saved: Int): Int = if (saved > 0 && resizable) saved.coerceIn(minimum, maximum) else initial
}

internal fun widgetAxis(
    defaultDp: Int, minResizeDp: Int, maxResizeDp: Int, availableDp: Int, resizable: Boolean
): WidgetAxis {
    val limit = availableDp.coerceAtLeast(1)
    val initial = defaultDp.coerceIn(1, limit)
    val min = if (resizable && minResizeDp in 1..initial) minResizeDp else initial
    val max = if (!resizable) initial else if (maxResizeDp >= defaultDp) maxResizeDp.coerceIn(initial, limit) else limit
    return WidgetAxis(initial, min, max, resizable && min < max)
}
