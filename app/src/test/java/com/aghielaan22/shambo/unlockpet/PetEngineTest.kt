package com.aghielaan22.shambo.unlockpet

import java.time.LocalDateTime
import java.time.ZoneId
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class PetEngineTest {
    private val zone = ZoneId.of("Asia/Kuala_Lumpur")
    private val settings = PetSettings(
        petName = "Mochi",
        dailyUnlockGoal = 40,
        sleepStartHour = 23,
        sleepEndHour = 7
    )

    private fun ms(year: Int, month: Int, day: Int, hour: Int, minute: Int = 0): Long =
        LocalDateTime.of(year, month, day, hour, minute).atZone(zone).toInstant().toEpochMilli()

    @Test
    fun moodThresholdsAndSleepOverrideWork() {
        assertEquals(PetMood.HAPPY, PetEngine.moodFor(100, isAsleep = false))
        assertEquals(PetMood.HAPPY, PetEngine.moodFor(70, isAsleep = false))
        assertEquals(PetMood.OKAY, PetEngine.moodFor(69, isAsleep = false))
        assertEquals(PetMood.OKAY, PetEngine.moodFor(40, isAsleep = false))
        assertEquals(PetMood.SAD, PetEngine.moodFor(39, isAsleep = false))
        assertEquals(PetMood.SAD, PetEngine.moodFor(1, isAsleep = false))
        assertEquals(PetMood.SAD, PetEngine.moodFor(0, isAsleep = false))
        assertEquals(PetMood.ASLEEP, PetEngine.moodFor(95, isAsleep = true))
        assertEquals(PetMood.ASLEEP, PetEngine.moodFor(10, isAsleep = true))
    }

    @Test
    fun sleepHoursHandleOvernightDaytimeAndDisabledWindows() {
        assertTrue(PetEngine.isSleepHour(23, 23, 7))
        assertTrue(PetEngine.isSleepHour(0, 23, 7))
        assertTrue(PetEngine.isSleepHour(6, 23, 7))
        assertFalse(PetEngine.isSleepHour(7, 23, 7))
        assertFalse(PetEngine.isSleepHour(22, 23, 7))

        assertTrue(PetEngine.isSleepHour(13, 13, 15))
        assertFalse(PetEngine.isSleepHour(15, 13, 15))
        assertFalse(PetEngine.isSleepHour(0, 22, 22))
    }

    @Test
    fun unlocksWithinGoalDoNotReduceHealthAndOverGoalLoseTwoEach() {
        val start = PetState(health = 80, unlocksToday = 39, dayKey = "2026-12-23")
        val events = listOf(
            PhoneEvent(ms(2026, 12, 23, 10, 0), PhoneEventType.KEYGUARD_HIDDEN), // 40th (at goal)
            PhoneEvent(ms(2026, 12, 23, 10, 5), PhoneEventType.KEYGUARD_HIDDEN), // 41st (-2)
            PhoneEvent(ms(2026, 12, 23, 10, 10), PhoneEventType.KEYGUARD_HIDDEN) // 42nd (-2)
        )

        val next = PetEngine.evaluate(start, events, ms(2026, 12, 23, 10, 15), settings, zone)
        assertEquals(42, next.unlocksToday)
        assertEquals(76, next.health)
        assertEquals(PetMood.HAPPY, next.mood)
    }

    @Test
    fun eventsAreNeverCountedTwiceAcrossOverlappingPolls() {
        val e1 = PhoneEvent(ms(2026, 12, 23, 12, 0), PhoneEventType.KEYGUARD_HIDDEN)
        val e2 = PhoneEvent(ms(2026, 12, 23, 12, 1), PhoneEventType.KEYGUARD_HIDDEN)

        val first = PetEngine.evaluate(
            PetState(health = 80, unlocksToday = 40, dayKey = "2026-12-23"),
            listOf(e1, e2),
            ms(2026, 12, 23, 12, 5),
            settings,
            zone
        )
        assertEquals(42, first.unlocksToday)
        assertEquals(76, first.health)

        // Re-pass exact same events + duplicate inside the same batch
        val second = PetEngine.evaluate(
            first,
            listOf(e1, e2, e2),
            ms(2026, 12, 23, 12, 10),
            settings,
            zone
        )
        assertEquals(42, second.unlocksToday)
        assertEquals(76, second.health)
    }

    @Test
    fun screenOffGrantsThreeHealthPerFullThirtyMinutesAndCarriesRemainder() {
        val base = PetState(health = 50, dayKey = "2026-12-23")

        // 20 minutes off -> no full block yet, 20 min carried over
        val after20 = PetEngine.evaluate(
            base,
            listOf(PhoneEvent(ms(2026, 12, 23, 14, 0), PhoneEventType.SCREEN_NON_INTERACTIVE)),
            ms(2026, 12, 23, 14, 20),
            settings,
            zone
        )
        assertEquals(50, after20.health)
        assertEquals(0, after20.screenOffGainToday)
        assertEquals(20L * 60_000L, after20.uncreditedScreenOffMs)

        // Another 25 minutes off -> 45 min total -> +3 health, 15 min carried over
        val after45 = PetEngine.evaluate(
            after20,
            listOf(PhoneEvent(ms(2026, 12, 23, 14, 45), PhoneEventType.SCREEN_INTERACTIVE)),
            ms(2026, 12, 23, 14, 50),
            settings,
            zone
        )
        assertEquals(53, after45.health)
        assertEquals(3, after45.screenOffGainToday)
        assertEquals(15L * 60_000L, after45.uncreditedScreenOffMs)
        assertNull(after45.lastScreenOffAtMs)
    }

    @Test
    fun screenOffHealthGainIsCappedAtThirtyPerDay() {
        val base = PetState(health = 20, screenOffGainToday = 27, dayKey = "2026-12-23")

        // 2 full hours off (4 blocks = +12 raw) should only add +3 to hit the 30/day cap.
        val afterTwoHours = PetEngine.evaluate(
            base,
            listOf(PhoneEvent(ms(2026, 12, 23, 9, 0), PhoneEventType.SCREEN_NON_INTERACTIVE)),
            ms(2026, 12, 23, 11, 0),
            settings,
            zone
        )
        assertEquals(23, afterTwoHours.health)
        assertEquals(PetEngine.MAX_SCREEN_OFF_GAIN_PER_DAY, afterTwoHours.screenOffGainToday)

        // Further screen-off time on the same day grants no additional health.
        val laterSameDay = PetEngine.evaluate(
            afterTwoHours,
            emptyList(),
            ms(2026, 12, 23, 13, 0),
            settings,
            zone
        )
        assertEquals(23, laterSameDay.health)
        assertEquals(PetEngine.MAX_SCREEN_OFF_GAIN_PER_DAY, laterSameDay.screenOffGainToday)
    }

    @Test
    fun screenOffDailyCapResetsOnNewDay() {
        val cappedYesterday = PetState(
            health = 50,
            screenOffGainToday = PetEngine.MAX_SCREEN_OFF_GAIN_PER_DAY,
            dayKey = "2026-12-23",
            lastScreenOffAtMs = null
        )

        val nextDay = PetEngine.evaluate(
            cappedYesterday,
            listOf(PhoneEvent(ms(2026, 12, 24, 9, 0), PhoneEventType.SCREEN_NON_INTERACTIVE)),
            ms(2026, 12, 24, 10, 0),
            settings,
            zone
        )
        assertEquals("2026-12-24", nextDay.dayKey)
        assertEquals(56, nextDay.health)
        assertEquals(6, nextDay.screenOffGainToday)
    }

    @Test
    fun sleepWindowPreventsUnlockPenaltyAndScreenOffGain() {
        val start = PetState(health = 60, unlocksToday = 45, dayKey = "2026-12-23")
        val events = listOf(
            PhoneEvent(ms(2026, 12, 23, 23, 15), PhoneEventType.KEYGUARD_HIDDEN),
            PhoneEvent(ms(2026, 12, 23, 23, 20), PhoneEventType.SCREEN_NON_INTERACTIVE),
            PhoneEvent(ms(2026, 12, 24, 6, 50), PhoneEventType.SCREEN_INTERACTIVE)
        )
        val next = PetEngine.evaluate(start, events, ms(2026, 12, 24, 6, 55), settings, zone)
        assertEquals(60, next.health)
        assertEquals(0, next.unlocksToday)
        assertEquals(0, next.screenOffGainToday)
        assertEquals(PetMood.ASLEEP, next.mood)
    }

    @Test
    fun healthIsClampedToZeroAndOneHundred() {
        val high = PetEngine.evaluate(
            PetState(health = 99, dayKey = "2026-12-23"),
            listOf(PhoneEvent(ms(2026, 12, 23, 9, 0), PhoneEventType.SCREEN_NON_INTERACTIVE)),
            ms(2026, 12, 23, 10, 0),
            settings,
            zone
        )
        assertEquals(100, high.health)

        val low = PetEngine.evaluate(
            PetState(health = 1, unlocksToday = 50, dayKey = "2026-12-23"),
            listOf(PhoneEvent(ms(2026, 12, 23, 9, 0), PhoneEventType.KEYGUARD_HIDDEN)),
            ms(2026, 12, 23, 9, 5),
            settings,
            zone
        )
        assertEquals(0, low.health)
        assertEquals(PetMood.SAD, low.mood)
    }
}
