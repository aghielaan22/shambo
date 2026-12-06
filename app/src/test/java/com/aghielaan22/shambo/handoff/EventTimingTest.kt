package com.aghielaan22.shambo.handoff

import java.time.Instant
import java.time.LocalDate
import java.time.LocalTime
import java.time.ZoneId
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class EventTimingTest {
    private val malaysia = ZoneId.of("Asia/Kuala_Lumpur")

    @Test
    fun allDayUsesAnExclusiveNextDayAtMidnightUtc() {
        val date = LocalDate.of(2026, 12, 31)

        assertEquals(
            EventTiming(utcMillis("2026-12-31T00:00:00Z"), utcMillis("2027-01-01T00:00:00Z"), true),
            eventTiming(date, LocalTime.of(19, 30), allDay = true, malaysia)
        )
    }

    @Test
    fun timedEventUsesTheSelectedLocalDateAndStartTime() {
        assertEquals(
            EventTiming(utcMillis("2026-12-16T11:30:00Z"), null, false),
            eventTiming(LocalDate.of(2026, 12, 16), LocalTime.of(19, 30), allDay = false, malaysia)
        )
    }

    @Test
    fun requiresStartTimeForTimedEvents() {
        assertNull(eventTiming(LocalDate.of(2026, 12, 16), null, allDay = false, malaysia))
    }

    @Test
    fun leavesDaylightSavingGapsAndOverlapsForManualReview() {
        val zone = ZoneId.of("America/New_York")
        assertNull(eventTiming(LocalDate.of(2026, 3, 8), LocalTime.of(2, 30), allDay = false, zone))
        assertNull(eventTiming(LocalDate.of(2026, 11, 1), LocalTime.of(1, 30), allDay = false, zone))
    }

    private fun utcMillis(instant: String) = Instant.parse(instant).toEpochMilli()
}
