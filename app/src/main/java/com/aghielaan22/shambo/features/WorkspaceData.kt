package com.aghielaan22.shambo.features

import java.time.LocalDate
import java.util.Locale
import java.util.UUID

internal data class Workspace(
    val id: String = UUID.randomUUID().toString(),
    val name: String,
    val next: String = "",
    val nextItemId: String = "",
    val home: WorkspaceHomeProfile = WorkspaceHomeProfile()
)

internal data class WorkspaceHomeProfile(
    val useWorkspaceDock: Boolean = false,
    val dockFavorites: List<String>? = null,
    val includeSharedPins: Boolean = true
)

internal enum class ItemKind { PHOTO, SCAN, LINK, NOTE, ACTION }

internal data class SavedItem(
    val id: String = UUID.randomUUID().toString(),
    val kind: ItemKind,
    val title: String,
    val body: String = "",
    val category: String = "",
    val workspaceId: String = "",
    val suggestion: String = "",
    val dueOn: String = "",
    val createdAt: Long = System.currentTimeMillis(),
    val tags: List<String> = emptyList(),
    val suggestedTags: List<String> = emptyList(),
    val sourceItemId: String = ""
)

internal data class Recipe(
    val id: String = UUID.randomUUID().toString(),
    val name: String,
    val workspaceId: String = "",
    val minutes: Int = 0,
    val next: String = ""
)

internal data class WorkspaceData(
    val spaces: List<Workspace> = emptyList(),
    val items: List<SavedItem> = emptyList(),
    val recipes: List<Recipe> = emptyList(),
    val activeId: String = "",
    val timerEndsAt: Long = 0,
    val notificationApps: Set<String> = emptySet(),
    val later: Set<String> = emptySet()
) {
    val active: Workspace? get() = spaces.firstOrNull { it.id == activeId }
}

internal fun WorkspaceData.homePins(): List<SavedItem> {
    val workspace = active
    return items.filter { item ->
        item.kind == ItemKind.ACTION && if (item.workspaceId.isBlank()) {
            workspace?.home?.includeSharedPins != false
        } else {
            item.workspaceId == workspace?.id
        }
    }
}

internal fun WorkspaceData.todayReminders(today: LocalDate): List<SavedItem> {
    val date = today.toString()
    val workspaceId = active?.id
    return items.filter { item ->
        item.dueOn.isNotBlank() && item.dueOn <= date &&
            (item.workspaceId.isBlank() || item.workspaceId == workspaceId)
    }.sortedBy { it.dueOn }
}

internal fun WorkspaceData.moveSavedItem(itemId: String, workspaceId: String): WorkspaceData {
    val item = items.first { it.id == itemId }
    require(workspaceId.isEmpty() || spaces.any { it.id == workspaceId })
    if (item.workspaceId == workspaceId) return this
    require(item.kind != ItemKind.ACTION || items.none {
        it.kind == ItemKind.ACTION && it.workspaceId == workspaceId && it.body == item.body
    })
    return copy(
        items = items.map { if (it.id == itemId) it.copy(workspaceId = workspaceId) else it },
        spaces = spaces.map {
            if (it.nextItemId == itemId && it.id != workspaceId) it.copy(next = "", nextItemId = "") else it
        }
    )
}

internal fun SavedItem.matches(query: String): Boolean =
    title.contains(query, true) || category.contains(query, true) || suggestion.contains(query, true) ||
        body.contains(query, true) || tags.any { it.contains(query, true) } || suggestedTags.any { it.contains(query, true) }

internal fun normalizeTags(values: Iterable<String>): List<String> = values
    .map { it.trim().take(32).trimEnd() }
    .filter(String::isNotEmpty)
    .distinctBy { it.lowercase(Locale.ROOT) }
    .take(16)
