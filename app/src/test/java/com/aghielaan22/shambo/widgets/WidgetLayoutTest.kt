package com.aghielaan22.shambo.widgets

import java.time.LocalDate
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class WidgetLayoutTest {
    private val native = HomeWidget.Android(42, "example/.CalendarWidget", 0, "Agenda", heightDp = 140, widthDp = 270)
    private val reminder = HomeWidget.Reminder("task")
    private val event = HomeWidget.Event("event-demo", "photo", "Talk", LocalDate.of(2028, 1, 3), null, "Hall A")

    @Test
    fun movesAndroidAndHandoffWidgetsTogetherAndProtectsBothEdges() {
        val layout = WidgetLayout(listOf(native, reminder, event))
        val updated = layout.move(event.key, -1)
        assertEquals(listOf(native, event, reminder), updated.widgets)
        assertEquals(updated, updated.move(native.key, -1))
        assertEquals(updated, updated.move(reminder.key, 1))
    }

    @Test
    fun repinningAChangedEventUpdatesItsDetailsInPlace() {
        val layout = WidgetLayout(listOf(native, event, reminder))
        val changed = event.copy(title = "Workshop")
        assertEquals(listOf(native, changed, reminder), layout.pin(changed).widgets)
        assertEquals(layout, layout.pin(reminder))
    }

    @Test
    fun aLiveWidgetOccupiesOneSurfaceAndKeepsItsIdentityAndSizeWhenMoved() {
        val layout = WidgetLayout(listOf(native, event)).place(native.key, WidgetPlacement.Deck)
        assertEquals(listOf(event), layout.visible(false, "study", setOf("study")))
        assertEquals(listOf(native), layout.visible(true, "study", setOf("study")))
        val moved = layout.place(native.key, WidgetPlacement.Workspace("study"))
        assertEquals(listOf(native, event), moved.visible(false, "study", setOf("study")))
        assertEquals(listOf(event), moved.visible(false, "home", setOf("study", "home")))
        assertEquals(emptyList<HomeWidget>(), moved.visible(true, "study", setOf("study")))
        assertTrue(moved.remove(native.key).placements.isEmpty())
    }

    @Test
    fun workspaceWidgetsReturnToHomeIfTheirWorkspaceIsDeletedAfterLoading() {
        val layout = WidgetLayout(listOf(native)).place(native.key, WidgetPlacement.Workspace("old"))
        assertTrue(layout.visible(false, null, null).isEmpty())
        assertEquals(listOf(native), layout.visible(false, null, emptySet()))
    }

    @Test
    fun movingBetweenVisibleWidgetsSkipsWidgetsOnAnotherSurface() {
        val layout = WidgetLayout(listOf(native, event, reminder)).place(event.key, WidgetPlacement.Deck)
        val visible = layout.visible(false, null, emptySet())
        assertEquals(layout, layout.move(native.key, -1, visible))
        val reordered = layout.move(native.key, 1, visible)
        assertEquals(listOf(reminder, native), reordered.visible(false, null, emptySet()))
        assertEquals(listOf(event), reordered.visible(true, null, emptySet()))
    }

    @Test
    fun stackFollowsItsWorkspaceAndRemovingMembershipKeepsTheWidgetConfigured() {
        val workspaces = setOf("study", "travel")
        val card = HomeWidget.AppCard("music", AppCardKind.LABEL)
        val layout = WidgetLayout(listOf(native, event))
            .addAppCard(card, WidgetPlacement.Workspace("study"))
            .stack(card.key, "study").stack(native.key, "study").stack(event.key, "travel")
        val study = layout.visible(false, "study", workspaces)
        assertEquals(listOf(card, native), layout.stackMembers("study", study))
        assertEquals(listOf(event), layout.visible(false, "travel", workspaces))
        assertEquals(listOf(native, card), layout.moveStackEntry("study", native.key, -1).stackMembers("study", study))
        assertEquals(native.key, currentStackKey(study, native.key))
        assertEquals(event.key, currentStackKey(listOf(event), native.key))
        val unstacked = layout.withoutStackEntry(native.key)
        assertEquals(WidgetPlacement.Workspace("study"), unstacked.placement(native.key))
        assertEquals(native, unstacked.widgets.first())
        assertEquals(listOf(card), unstacked.stackMembers("study", study))
        assertEquals(emptyMap<String, List<String>>(), layout.place(native.key, WidgetPlacement.Deck)
            .remove(card.key).remove(event.key).stacks)
    }

    @Test
    fun identicalAppCardsCanBeAddedToDifferentWorkspaces() {
        val first = HomeWidget.AppCard("first", AppCardKind.ZARCHIVER)
        val second = first.copy(id = "second")
        val layout = WidgetLayout().addAppCard(first, WidgetPlacement.Workspace("study"))
        assertEquals(layout, layout.addAppCard(second, WidgetPlacement.Workspace("study")))
        assertEquals(listOf(first, second), layout.addAppCard(second, WidgetPlacement.Home).widgets)
    }

    @Test
    fun pendingWidgetIsCommittedOnlyOnCompletionAndNeverAddedTwice() {
        val setup = WidgetLayout(listOf(reminder), PendingWidget(native, WidgetSetup.CONFIGURE))
        assertEquals(listOf(reminder), setup.widgets)
        val complete = setup.finishSetup()
        assertNull(complete.pending)
        assertEquals(listOf(reminder, native), complete.widgets)
        assertEquals(complete, complete.finishSetup())
    }

    @Test
    fun reconfiguringDoesNotDiscardMoreRecentSizingAndRemovingDoesNotTouchOtherCards() {
        val setup = WidgetLayout(listOf(reminder, native, event), PendingWidget(native, WidgetSetup.RECONFIGURE))
        val resized = setup.resize(native, widthDp = 200, heightDp = 190).finishSetup()
        assertEquals(listOf(reminder, native.copy(widthDp = 200, heightDp = 190), event), resized.widgets)
        assertEquals(listOf(reminder, event), resized.remove(native.key).widgets)
    }

    @Test
    fun sizeIsClampedToProviderLimitsAndCurrentAvailableSpace() {
        val axis = widgetAxis(190, 110, 230, 200, resizable = true)
        assertTrue(axis.resizable)
        assertEquals(190, axis.size(0))
        assertEquals(110, axis.size(80))
        assertEquals(200, axis.size(250))
        val compactDevice = widgetAxis(190, 170, 150, 120, resizable = true)
        assertEquals(120, compactDevice.size(300))
        assertFalse(compactDevice.resizable)
        val fixed = widgetAxis(190, 100, 280, 330, resizable = false)
        assertEquals(190, fixed.size(250))
    }

    @Test
    fun countdownUsesCalendarDatesAcrossMonthAndYearBoundaries() {
        assertEquals(3, daysUntil(event.date, LocalDate.of(2027, 12, 31)))
        assertEquals(0, daysUntil(event.date, event.date))
        assertEquals(-1, daysUntil(event.date, event.date.plusDays(1)))
    }

    @Test
    fun handoffSizesSurviveUpdatesAndReorderingAndAreClearedWhenUnpinned() {
        val base = WidgetLayout(listOf(native, event, reminder))
        val sized = base.resizeCard(event.key, CardSize.COMPACT)
            .move(event.key, -1).pin(event.copy(title = "Updated"))
        assertEquals(CardSize.COMPACT, sized.cardSizes[event.key])
        assertEquals(sized, sized.resizeCard(native.key, CardSize.COMPACT))
        assertTrue(sized.resizeCard(event.key, CardSize.FULL).cardSizes.isEmpty())
        assertTrue(sized.remove(event.key).cardSizes.isEmpty())
    }
}
