package com.aghielaan22.shambo.unlockpet

import java.time.LocalDate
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
            PhoneEvent(ms(2026, 12, 23, 10, 0), PhoneEventType.KEYGUARD_HIDDEN),
            PhoneEvent(ms(2026, 12, 23, 10, 5), PhoneEventType.KEYGUARD_HIDDEN),
            PhoneEvent(ms(2026, 12, 23, 10, 10), PhoneEventType.KEYGUARD_HIDDEN)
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

        val afterTwoHours = PetEngine.evaluate(
            base,
            listOf(PhoneEvent(ms(2026, 12, 23, 9, 0), PhoneEventType.SCREEN_NON_INTERACTIVE)),
            ms(2026, 12, 23, 11, 0),
            settings,
            zone
        )
        assertEquals(23, afterTwoHours.health)
        assertEquals(PetEngine.MAX_SCREEN_OFF_GAIN_PER_DAY, afterTwoHours.screenOffGainToday)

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
    fun dayRolloverArchivesPreviousDayAndTrimsHistoryToThirtyDays() {
        val seedHistory = (1..32).map { day ->
            DailyPetRecord(
                dayKey = LocalDate.of(2026, 11, 20).plusDays(day.toLong()).toString(),
                unlocks = 25,
                goal = 40,
                health = 80
            )
        }
        val state = PetState(
            health = 78,
            unlocksToday = 19,
            dayKey = "2026-12-22",
            history = seedHistory
        )

        val rolled = PetEngine.evaluate(
            state,
            emptyList(),
            ms(2026, 12, 23, 9, 0),
            settings,
            zone
        )
        assertEquals("2026-12-23", rolled.dayKey)
        assertEquals(0, rolled.unlocksToday)
        assertEquals(PetState.MAX_HISTORY_DAYS, rolled.history.size)
        val archived = rolled.history.firstOrNull { it.dayKey == "2026-12-22" }
        assertEquals(19, archived?.unlocks)
    }

    @Test
    fun streaksSkipMissingDaysAndCrownUnlocksPermanentlyAtSeven() {
        val historyWithGap = listOf(
            DailyPetRecord("2026-12-10", unlocks = 20, goal = 40, health = 80),
            DailyPetRecord("2026-12-11", unlocks = 30, goal = 40, health = 80),
            DailyPetRecord("2026-12-13", unlocks = 40, goal = 40, health = 80),
            DailyPetRecord("2026-12-14", unlocks = 15, goal = 40, health = 85),
            DailyPetRecord("2026-12-15", unlocks = 10, goal = 40, health = 90),
            DailyPetRecord("2026-12-16", unlocks = 35, goal = 40, health = 88),
            DailyPetRecord("2026-12-17", unlocks = 22, goal = 40, health = 90)
        )
        assertEquals(7, PetEngine.currentStreak(historyWithGap))
        assertEquals(7, PetEngine.bestStreak(historyWithGap))

        val unlockedState = PetEngine.evaluate(
            PetState(health = 90, unlocksToday = 22, dayKey = "2026-12-17", history = historyWithGap),
            emptyList(),
            ms(2026, 12, 17, 20, 0),
            settings,
            zone
        )
        assertTrue(unlockedState.crownUnlocked)
        assertEquals(7, unlockedState.bestStreak)

        val overGoalDay = PetEngine.evaluate(
            unlockedState.copy(dayKey = "2026-12-18", unlocksToday = 10),
            emptyList(),
            ms(2026, 12, 18, 21, 0),
            settings.copy(dailyUnlockGoal = 1),
            zone
        )
        assertEquals(0, PetEngine.currentStreak(overGoalDay.history))
        assertEquals(7, overGoalDay.bestStreak)
        assertTrue(overGoalDay.crownUnlocked)
    }

    @Test
    fun focusModeCompletesFromElapsedTimeAndGrantsOneCoinPerFiveMinutes() {
        assertEquals(5, PetEngine.coinsForFocusMinutes(25))
        assertEquals(9, PetEngine.coinsForFocusMinutes(45))
        assertEquals(12, PetEngine.coinsForFocusMinutes(60))

        val start = ms(2026, 12, 23, 10, 0)
        val focusing = PetState(
            health = 80,
            dayKey = "2026-12-23",
            focusStartMs = start,
            focusEndMs = start + 25L * 60_000L,
            focusDurationMin = 25,
            coins = 2
        )

        // Mid-session with no unlock: pet naps, no coins yet.
        val mid = PetEngine.evaluate(focusing, emptyList(), start + 10L * 60_000L, settings, zone)
        assertEquals(PetMood.ASLEEP, mid.mood)
        assertTrue(mid.isFocusing)
        assertEquals(2, mid.coins)

        // After end time with no unlock: session completes and awards +5 coins.
        val done = PetEngine.evaluate(mid, emptyList(), start + 26L * 60_000L, settings, zone)
        assertFalse(done.isFocusing)
        assertEquals(7, done.coins)
        assertEquals("completed:+5", done.lastFocusOutcome)
        assertEquals(PetMood.HAPPY, done.mood)
    }

    @Test
    fun focusModeCancelsOnUnlockWithoutExtraHealthPenalty() {
        val start = ms(2026, 12, 23, 14, 0)
        val focusing = PetState(
            health = 80,
            unlocksToday = 10,
            dayKey = "2026-12-23",
            focusStartMs = start,
            focusEndMs = start + 45L * 60_000L,
            focusDurationMin = 45,
            coins = 3
        )

        val cancelled = PetEngine.evaluate(
            focusing,
            listOf(PhoneEvent(start + 12L * 60_000L, PhoneEventType.KEYGUARD_HIDDEN)),
            start + 50L * 60_000L,
            settings,
            zone
        )
        assertFalse(cancelled.isFocusing)
        assertEquals(3, cancelled.coins)
        assertEquals(80, cancelled.health)
        assertEquals(11, cancelled.unlocksToday)
        assertEquals("cancelled", cancelled.lastFocusOutcome)
    }

    @Test
    fun notificationsRespectOptInAndSleepHours() {
        val base = PetState(health = 70, unlocksToday = 32, dayKey = "2026-12-23")
        val off = settings.copy(notifyAt80Percent = false, notifyEveningSummary = false)
        assertFalse(PetEngine.shouldSendGoal80Notification(base, off, ms(2026, 12, 23, 15, 0), zone))
        assertFalse(PetEngine.shouldSendEveningNotification(base, off, ms(2026, 12, 23, 21, 0), zone))

        val on = settings.copy(notifyAt80Percent = true, notifyEveningSummary = true)
        assertTrue(PetEngine.shouldSendGoal80Notification(base, on, ms(2026, 12, 23, 15, 0), zone))
        assertFalse(PetEngine.shouldSendGoal80Notification(base, on, ms(2026, 12, 23, 23, 30), zone))
        assertTrue(PetEngine.shouldSendEveningNotification(base, on, ms(2026, 12, 23, 20, 30), zone))
        assertFalse(PetEngine.shouldSendEveningNotification(base, on, ms(2026, 12, 23, 23, 10), zone))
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

    @Test
    fun allElevenSpeciesBuildValid24x24LayeredSprites() {
        assertEquals(11, PixelSpecies.entries.size)
        for (species in PixelSpecies.entries) {
            for (mood in PetMood.entries) {
                val layered = PixelPetSprites.layered(species = species, mood = mood)
                val allLayers = listOf(
                    layered.tail,
                    layered.body,
                    layered.paws,
                    layered.ears,
                    layered.head,
                    layered.eyes,
                    layered.mouth
                )
                for (layer in allLayers) {
                    assertEquals(PixelPetSprites.GRID_SIZE, layer.size)
                    for (row in layer) {
                        assertEquals(PixelPetSprites.GRID_SIZE, row.length)
                    }
                }
                val flat = layered.flatten()
                assertEquals(24, flat.size)
                assertTrue(flat.any { it.contains('B') || it.contains('E') })
            }
            val anchors = PixelPetSprites.accessoryAnchors(species)
            assertTrue(anchors.bowRow in 0..22 && anchors.bowCol in 1..22)
            assertTrue(anchors.glassesRow in 1..22 && anchors.glassesCol in 0..14)
            assertTrue(anchors.crownRow in 0..21 && anchors.crownCol in 0..17)
        }
    }

    @Test
    fun newSpeciesHaveDistinctFavoriteActionsAndNaturalPalettes() {
        val added = listOf(
            PixelSpecies.DOG,
            PixelSpecies.TIGER,
            PixelSpecies.PANDA,
            PixelSpecies.BUNNY,
            PixelSpecies.FOX,
            PixelSpecies.PENGUIN
        )
        assertEquals(6, added.map { it.favoriteAction }.toSet().size)
        assertTrue(PetColorOption.NATURAL in PetColorOption.entries)
        assertTrue(PetSettings().hapticsEnabled)
        assertEquals(60_000L, PetState.PLAY_FATIGUE_THRESHOLD_MS)
        for (species in PixelSpecies.entries) {
            val palette = PixelPetSprites.naturalPalette(species)
            assertTrue(palette.body != 0 && palette.dark != 0 && palette.light != 0)
        }
    }

    @Test
    fun dailyQuestsPayOncePerDayAndRespectConditions() {
        val settings = PetSettings(dailyUnlockGoal = 20)
        val base = PetState(
            dayKey = "2026-12-23",
            unlocksToday = 5,
            focusCompletedToday = true,
            screenOffMsToday = 30L * 60_000L,
            coins = 0
        )
        assertTrue(PetEngine.isQuestComplete(base, settings, DailyQuestId.COMPLETE_FOCUS))
        assertTrue(PetEngine.isQuestComplete(base, settings, DailyQuestId.STAY_UNDER_GOAL))
        assertTrue(PetEngine.isQuestComplete(base, settings, DailyQuestId.SCREEN_OFF_30))

        val claimed1 = PetEngine.claimDailyQuest(base, settings, DailyQuestId.COMPLETE_FOCUS)
        assertEquals(DailyQuestId.COMPLETE_FOCUS.rewardCoins, claimed1.coins)
        // Second claim on the same day must not double-pay.
        val claimed2 = PetEngine.claimDailyQuest(claimed1, settings, DailyQuestId.COMPLETE_FOCUS)
        assertEquals(DailyQuestId.COMPLETE_FOCUS.rewardCoins, claimed2.coins)
    }

    @Test
    fun paddedSevenDayRecordsAlwaysReturnsSevenDays() {
        val sparse = listOf(DailyPetRecord("2026-12-23", unlocks = 8, goal = 40, health = 90))
        val padded = PetEngine.paddedSevenDayRecords(sparse, todayKey = "2026-12-23")
        assertEquals(7, padded.size)
        assertEquals("2026-12-23", padded.last()?.dayKey)
        assertEquals(6, padded.count { it == null })
    }

    @Test
    fun pluralizationAndShopMilestonesAreCorrect() {
        assertEquals("1 day", formatCount(1, "day"))
        assertEquals("0 days", formatCount(0, "day"))
        assertEquals("3 days", formatCount(3, "day"))
        assertEquals("1 coin", formatCount(1, "coin"))
        assertEquals("5 coins", formatCount(5, "coin"))

        assertTrue(PetAccessory.WIZARD_HAT.isMilestoneOnly)
        assertTrue(PetAccessory.CROWN.isMilestoneOnly)
        assertTrue(PetScene.SPACE.isMilestoneOnly)
        assertTrue(PetScene.SNOW.isMilestoneOnly)
        assertTrue(PetAccessory.entries.filter { !it.isMilestoneOnly && it != PetAccessory.NONE }.all { it.priceCoins in 15..120 })
        assertTrue(PetScene.entries.filter { !it.isMilestoneOnly && it != PetScene.NONE }.all { it.priceCoins in 15..120 })
    }

    @Test
    fun midnightRolloverWithoutEventsResetsAllDailyCounters() {
        val zone = ZoneId.of("UTC")
        val settings = PetSettings(dailyUnlockGoal = 40)
        val prev = PetState(
            health = 75,
            unlocksToday = 14,
            screenOffGainToday = 12,
            focusCompletedToday = true,
            screenOffMsToday = 45L * 60_000L,
            claimedQuestsToday = setOf(DailyQuestId.COMPLETE_FOCUS),
            dayKey = "2026-12-22",
            lastProcessedTimestampMs = ms(2026, 12, 22, 22, 0)
        )
        val next = PetEngine.evaluate(
            previous = prev,
            events = emptyList(),
            nowMs = ms(2026, 12, 23, 8, 0),
            settings = settings,
            zone = zone
        )
        assertEquals("2026-12-23", next.dayKey)
        assertEquals(0, next.unlocksToday)
        assertEquals(0, next.screenOffGainToday)
        assertFalse(next.focusCompletedToday)
        assertEquals(0L, next.screenOffMsToday)
        assertTrue(next.claimedQuestsToday.isEmpty())
        assertEquals(14, next.history.firstOrNull { it.dayKey == "2026-12-22" }?.unlocks)
    }

    @Test
    fun focusSessionCancelsOnBackwardClockJumpOrStaleRebootTimestamp() {
        val zone = ZoneId.of("UTC")
        val settings = PetSettings()
        val startMs = ms(2026, 12, 23, 10, 0)
        val endMs = startMs + 25L * 60_000L
        val active = PetState(
            health = 80,
            dayKey = "2026-12-23",
            focusStartMs = startMs,
            focusEndMs = endMs,
            focusDurationMin = 25
        )
        // Simulate backward clock jump before focusStartMs
        val result = PetEngine.evaluate(
            previous = active,
            events = emptyList(),
            nowMs = startMs - 5L * 60_000L,
            settings = settings,
            zone = zone
        )
        assertNull(result.focusStartMs)
        assertNull(result.focusEndMs)
        assertEquals("cancelled", result.lastFocusOutcome)
        assertEquals(0, result.coins)
    }

    @Test
    fun timezoneShiftBackwardDoesNotCorruptCurrentDayKey() {
        val westZone = ZoneId.of("America/New_York")
        val settings = PetSettings(dailyUnlockGoal = 40)
        val prev = PetState(
            health = 80,
            unlocksToday = 6,
            dayKey = "2026-12-24",
            lastProcessedTimestampMs = ms(2026, 12, 24, 0, 10)
        )
        // Event timestamp is Dec 24 01:00 UTC -> Dec 23 20:00 EST (earlier calendar date in new zone)
        val event = PhoneEvent(ms(2026, 12, 24, 1, 0), PhoneEventType.KEYGUARD_HIDDEN)
        val result = PetEngine.evaluate(
            previous = prev,
            events = listOf(event),
            nowMs = ms(2026, 12, 24, 2, 0),
            settings = settings,
            zone = westZone
        )
        assertEquals("2026-12-24", result.dayKey)
    }

    @Test
    fun suggestGoalFromEventsAveragesAndRoundsToNearestFive() {
        val zone = ZoneId.of("UTC")
        val day1 = (1..18).map { PhoneEvent(ms(2026, 12, 20, 9, it), PhoneEventType.KEYGUARD_HIDDEN) }
        val day2 = (1..24).map { PhoneEvent(ms(2026, 12, 21, 9, it), PhoneEventType.KEYGUARD_HIDDEN) }
        // Average = 21 -> rounded to nearest 5 = 20
        assertEquals(20, PetEngine.suggestGoalFromEvents(day1 + day2, zone))
        assertNull(PetEngine.suggestGoalFromEvents(emptyList(), zone))
    }
}
