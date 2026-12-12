package com.aghielaan22.shambo.features

import java.time.LocalDate
import org.junit.Assert.assertEquals
import org.junit.Assert.assertThrows
import org.junit.Test

class WorkspaceHomeTest {
    private val work = Workspace(id = "work", name = "Work")
    private val study = Workspace(id = "study", name = "Study")

    @Test
    fun sharedPinsCanBeHiddenForOnlyOneWorkspace() {
        val shared = SavedItem(kind = ItemKind.ACTION, title = "Battery", body = "battery")
        val local = SavedItem(kind = ItemKind.ACTION, title = "Calculator", body = "calc", workspaceId = work.id)
        val hidden = work.copy(home = WorkspaceHomeProfile(includeSharedPins = false))
        val data = WorkspaceData(listOf(hidden, study), listOf(shared, local), activeId = work.id)

        assertEquals(listOf(local), data.homePins())
        assertEquals(listOf(shared), data.copy(activeId = study.id).homePins())
        assertEquals(listOf(shared, local), data.copy(spaces = listOf(work, study)).homePins())
    }

    @Test
    fun todayShowsDueItemsFromActiveWorkspaceAndInboxInDateOrder() {
        val today = LocalDate.of(2026, 12, 12)
        val due = SavedItem(kind = ItemKind.NOTE, title = "Today", workspaceId = work.id, dueOn = today.toString())
        val overdue = due.copy(id = "overdue", title = "Overdue", workspaceId = "", dueOn = today.minusDays(1).toString())
        val future = due.copy(id = "future", dueOn = today.plusDays(1).toString())
        val other = due.copy(id = "other", workspaceId = study.id)
        val data = WorkspaceData(listOf(work, study), listOf(due, future, other, overdue), activeId = work.id)

        assertEquals(listOf(overdue, due), data.todayReminders(today))
        assertEquals(listOf(overdue, other), data.copy(activeId = study.id).todayReminders(today))
        assertEquals(listOf(overdue), data.copy(activeId = "").todayReminders(today))
    }

    @Test
    fun movingAWorkspaceNextItemPreservesItsContentsAndClearsTheOldNextAction() {
        val item = SavedItem(kind = ItemKind.NOTE, title = "Outline", workspaceId = work.id, tags = listOf("school"))
        val source = work.copy(next = item.title, nextItemId = item.id)
        val data = WorkspaceData(listOf(source, study), listOf(item), activeId = work.id)

        val moved = data.moveSavedItem(item.id, study.id)

        assertEquals(listOf(item.copy(workspaceId = study.id)), moved.items)
        assertEquals(listOf(work, study), moved.spaces)
        assertEquals(work.id, moved.activeId)
        assertThrows(IllegalArgumentException::class.java) { data.moveSavedItem(item.id, "missing") }
    }

    @Test
    fun duplicatePinsInDestinationArePreservedWithoutMovingEither() {
        val pin = SavedItem(kind = ItemKind.ACTION, title = "Battery", body = "battery", workspaceId = work.id)
        val existing = pin.copy(id = "existing", workspaceId = study.id)
        val data = WorkspaceData(listOf(work, study), listOf(pin, existing))
        assertThrows(IllegalArgumentException::class.java) { data.moveSavedItem(pin.id, study.id) }
    }
}
