package com.aghielaan22.shambo.folders

import com.aghielaan22.shambo.apps.LauncherApp
import com.aghielaan22.shambo.apps.PublishedShortcut

internal sealed interface FolderEntry {
    val key: String
    val label: String

    data class App(val component: String, override val label: String) : FolderEntry {
        override val key get() = "app:$component"
    }

    data class Shortcut(val action: PublishedShortcut) : FolderEntry {
        override val key get() = "shortcut:${action.packageName}/${action.id}"
        override val label get() = action.label
    }
}

internal fun LauncherApp.folderEntry() = FolderEntry.App(component, label)

internal const val MAX_FOLDER_NAME_LENGTH = 40

internal data class AppFolder(val id: String, val name: String, val entries: List<FolderEntry> = emptyList()) {
    fun add(newEntries: List<FolderEntry>): AppFolder = copy(entries = (entries + newEntries).distinctBy { it.key })

    fun remove(key: String): AppFolder = copy(entries = entries.filterNot { it.key == key })

    fun move(key: String, offset: Int): AppFolder {
        val from = entries.indexOfFirst { it.key == key }
        val to = from + offset
        if (from < 0 || to !in entries.indices) return this
        val order = entries.toMutableList()
        order.add(to, order.removeAt(from))
        return copy(entries = order)
    }
}
