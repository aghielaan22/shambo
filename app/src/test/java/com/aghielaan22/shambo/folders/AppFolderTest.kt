package com.aghielaan22.shambo.folders

import com.aghielaan22.shambo.apps.PublishedShortcut
import org.junit.Assert.assertEquals
import org.junit.Test

class AppFolderTest {
    private val app = FolderEntry.App("example/example.Main", "Example")
    private val shortcut = FolderEntry.Shortcut(PublishedShortcut("example", "compose", "New message"))
    private val sameIdOtherApp = FolderEntry.Shortcut(PublishedShortcut("other", "compose", "New note"))

    @Test
    fun sameAppAndSameShortcutCannotBeAddedTwiceButIdsAreScopedByPublisher() {
        val folder = AppFolder("study", "Study").add(listOf(app, app.copy(label = "Renamed"), shortcut, shortcut, sameIdOtherApp))
        assertEquals(listOf(app, shortcut, sameIdOtherApp), folder.entries)
    }

    @Test
    fun reordersAndRemovesEntriesWithoutAffectingOtherItems() {
        val folder = AppFolder("study", "Study", listOf(app, shortcut, sameIdOtherApp))
        assertEquals(folder, folder.move(app.key, -1))
        assertEquals(folder, folder.move("missing", 1))
        val moved = folder.move(shortcut.key, -1)
        assertEquals(listOf(shortcut, app, sameIdOtherApp), moved.entries)
        assertEquals(listOf(shortcut, sameIdOtherApp), moved.remove(app.key).entries)
    }
}
