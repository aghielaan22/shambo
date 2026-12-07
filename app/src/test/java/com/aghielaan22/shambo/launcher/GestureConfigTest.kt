package com.aghielaan22.shambo.launcher

import org.junit.Assert.assertEquals
import org.junit.Test

class GestureConfigTest {
    @Test
    fun unknownOrMissingNamesFallBack() {
        assertEquals(GestureAction.APPS, GestureAction.fromName("REMOVED_ACTION", GestureAction.APPS))
        assertEquals(GestureAction.DECK, GestureAction.fromName(null, GestureAction.DECK))
    }

    @Test
    fun savedNamesRoundTrip() {
        GestureAction.entries.forEach { action ->
            assertEquals(action, GestureAction.fromName(action.name, GestureAction.NONE))
        }
    }

    @Test
    fun nextCyclesThroughEveryActionAndWraps() {
        var action = GestureAction.NONE
        val seen = mutableListOf<GestureAction>()
        repeat(GestureAction.entries.size) {
            seen += action
            action = action.next()
        }
        assertEquals(GestureAction.entries.toList(), seen)
        assertEquals(GestureAction.NONE, action)
    }

    @Test
    fun defaultsKeepExistingSwipesAndAddDoubleTapLock() {
        val defaults = GestureConfig()
        assertEquals(GestureAction.LOCK_SCREEN, defaults.doubleTapHome)
        assertEquals(GestureAction.DECK, defaults.swipeDownHeader)
        assertEquals(GestureAction.APPS, defaults.swipeUpDock)
    }
}
