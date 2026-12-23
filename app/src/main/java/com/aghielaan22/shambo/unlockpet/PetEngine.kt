package com.aghielaan22.shambo.unlockpet

import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId

/**
 * Pure Kotlin state machine for Unlock Pet.
 *
 * Rules:
 * - Health is clamped to 0..100, starting at 80.
 * - Daily unlock goal defaults to 40. Each unlock strictly over the goal costs -2 health.
 * - Each full 30 minutes with the screen off restores +3 health (leftover minutes carry over),
 *   capped at +30 health gain per day.
 * - Sleep window defaults to 23:00..07:00: mood is [PetMood.ASLEEP] and no health or unlock
 *   changes happen during sleep hours.
 * - Focus mode (25/45/60 min): pet naps during the session. Any unlock (KEYGUARD_HIDDEN)
 *   before focusEndMs cancels it with no extra penalty beyond normal rules. Completing it
 *   grants 1 coin per 5 minutes. Judged purely from usage events so restarts never break it.
 * - Rolling 30-day history tracks date, unlocks, goal, and health for streak calculations.
 * - Reaching a 7-day best streak permanently unlocks the Crown accessory.
 */
object PetEngine {
    const val UNLOCK_OVER_GOAL_PENALTY = 2
    const val SCREEN_OFF_BLOCK_MS = 30L * 60L * 1000L
    const val SCREEN_OFF_BONUS = 3
    const val MAX_SCREEN_OFF_GAIN_PER_DAY = 30
    const val EVENING_SUMMARY_HOUR = 20

    fun coinsForFocusMinutes(minutes: Int): Int =
        (minutes.coerceAtLeast(0)) / PetState.MINUTES_PER_COIN

    fun moodFor(health: Int, isAsleep: Boolean): PetMood = when {
        isAsleep -> PetMood.ASLEEP
        health >= 70 -> PetMood.HAPPY
        health >= 40 -> PetMood.OKAY
        else -> PetMood.SAD
    }

    /**
     * Checks whether [hour] (0..23) falls inside [startHour, endHour).
     */
    fun isSleepHour(hour: Int, startHour: Int, endHour: Int): Boolean {
        val h = hour.coerceIn(0, 23)
        val start = startHour.coerceIn(0, 23)
        val end = endHour.coerceIn(0, 23)
        return when {
            start == end -> false
            start < end -> h in start until end
            else -> h >= start || h < end
        }
    }

    fun isAsleep(timestampMs: Long, settings: PetSettings, zone: ZoneId): Boolean {
        val hour = Instant.ofEpochMilli(timestampMs).atZone(zone).hour
        return isSleepHour(hour, settings.sleepStartHour, settings.sleepEndHour)
    }

    fun shouldSendGoal80Notification(
        state: PetState,
        settings: PetSettings,
        nowMs: Long,
        zone: ZoneId
    ): Boolean {
        if (!settings.notifyAt80Percent) return false
        if (isAsleep(nowMs, settings, zone)) return false
        if (state.dayKey.isEmpty() || state.lastGoal80NotifiedDay == state.dayKey) return false
        val goal = settings.sanitized().dailyUnlockGoal
        return state.unlocksToday * 5 >= goal * 4
    }

    fun shouldSendEveningNotification(
        state: PetState,
        settings: PetSettings,
        nowMs: Long,
        zone: ZoneId
    ): Boolean {
        if (!settings.notifyEveningSummary) return false
        if (isAsleep(nowMs, settings, zone)) return false
        if (state.dayKey.isEmpty() || state.lastEveningNotifiedDay == state.dayKey) return false
        val hour = Instant.ofEpochMilli(nowMs).atZone(zone).hour
        return hour >= EVENING_SUMMARY_HOUR
    }

    /**
     * Counts consecutive recorded days (newest to oldest) where unlocks stayed within goal.
     * Days with no data are skipped rather than breaking the streak.
     */
    fun currentStreak(history: List<DailyPetRecord>): Int {
        val ordered = history.sortedByDescending { it.dayKey }
        var count = 0
        for (record in ordered) {
            if (record.withinGoal) count += 1 else break
        }
        return count
    }

    /**
     * Computes the best streak across [history], preserving any higher [previousBest].
     */
    fun bestStreak(history: List<DailyPetRecord>, previousBest: Int = 0): Int {
        val ordered = history.sortedBy { it.dayKey }
        var best = previousBest.coerceAtLeast(0)
        var run = 0
        for (record in ordered) {
            if (record.withinGoal) {
                run += 1
                if (run > best) best = run
            } else {
                run = 0
            }
        }
        return best
    }

    /**
     * Advances [previous] through [events] up to [nowMs] using [settings] and [zone].
     */
    fun evaluate(
        previous: PetState,
        events: List<PhoneEvent>,
        nowMs: Long,
        settings: PetSettings = PetSettings(),
        zone: ZoneId = ZoneId.systemDefault()
    ): PetState {
        val clean = settings.sanitized()
        val today = Instant.ofEpochMilli(nowMs).atZone(zone).toLocalDate()
        val todayKey = today.toString()

        var health = previous.health.coerceIn(PetState.MIN_HEALTH, PetState.MAX_HEALTH)
        val sameDay = previous.dayKey.isEmpty() || previous.dayKey == todayKey
        var unlocksToday = if (sameDay) previous.unlocksToday.coerceAtLeast(0) else 0
        var screenOffGainToday = if (sameDay) {
            previous.screenOffGainToday.coerceIn(0, MAX_SCREEN_OFF_GAIN_PER_DAY)
        } else {
            0
        }
        var currentDayKey = previous.dayKey.ifEmpty { todayKey }
        var lastProcessedTs = previous.lastProcessedTimestampMs
        var lastProcessedKeys = previous.lastProcessedKeys
        var lastScreenOffAt = previous.lastScreenOffAtMs
        var uncreditedOffMs = previous.uncreditedScreenOffMs.coerceAtLeast(0L)
        val historyByDay = previous.history.associateBy { it.dayKey }.toMutableMap()

        var coins = previous.coins.coerceAtLeast(0)
        var focusStartMs = previous.focusStartMs
        var focusEndMs = previous.focusEndMs
        var focusDurationMin = previous.focusDurationMin
        var lastFocusOutcome = previous.lastFocusOutcome
        var totalFocusSessions = previous.totalFocusSessions
        var focusCompletedToday = previous.focusCompletedToday
        var screenOffMsToday = previous.screenOffMsToday
        var claimedQuestsToday = previous.claimedQuestsToday

        // If we jumped forward across a day boundary before processing events, archive previous day
        // and reset daily counters immediately so empty-event rollovers never carry stale counts.
        if (previous.dayKey.isNotEmpty() && todayKey > previous.dayKey) {
            val previousGoal = historyByDay[previous.dayKey]?.goal ?: clean.dailyUnlockGoal
            historyByDay[previous.dayKey] = DailyPetRecord(
                dayKey = previous.dayKey,
                unlocks = previous.unlocksToday.coerceAtLeast(0),
                goal = previousGoal,
                health = health
            )
            currentDayKey = todayKey
            unlocksToday = 0
            screenOffGainToday = 0
            focusCompletedToday = false
            screenOffMsToday = 0L
            claimedQuestsToday = emptySet()
        }

        // Filter out already-processed events, deduplicate within the batch, and sort chronologically.
        val freshEvents = events
            .asSequence()
            .filter { event -> event.timestampMs <= nowMs }
            .filter { event ->
                event.timestampMs > lastProcessedTs ||
                    (event.timestampMs == lastProcessedTs && event.dedupKey !in lastProcessedKeys)
            }
            .distinctBy { it.dedupKey }
            .sortedWith(compareBy<PhoneEvent> { it.timestampMs }.thenBy { it.type.ordinal })
            .toList()

        fun handleDayRollover(eventDate: LocalDate) {
            val key = eventDate.toString()
            if (key > currentDayKey) {
                historyByDay[currentDayKey] = DailyPetRecord(
                    dayKey = currentDayKey,
                    unlocks = unlocksToday,
                    goal = clean.dailyUnlockGoal,
                    health = health
                )
                currentDayKey = key
                unlocksToday = 0
                screenOffGainToday = 0
                focusCompletedToday = false
                screenOffMsToday = 0L
                claimedQuestsToday = emptySet()
            }
        }

        fun creditScreenOffUntil(endMs: Long) {
            val startMs = lastScreenOffAt ?: return
            if (endMs <= startMs) return
            val awakeMs = awakeDurationMs(startMs, endMs, clean, zone)
            screenOffMsToday += (endMs - startMs).coerceAtLeast(0L)
            val totalOffMs = uncreditedOffMs + awakeMs
            val fullBlocks = totalOffMs / SCREEN_OFF_BLOCK_MS
            if (fullBlocks > 0L) {
                val rawGain = (fullBlocks * SCREEN_OFF_BONUS).toInt()
                val remainingCap = (MAX_SCREEN_OFF_GAIN_PER_DAY - screenOffGainToday).coerceAtLeast(0)
                val appliedGain = minOf(rawGain, remainingCap)
                if (appliedGain > 0) {
                    health = (health + appliedGain).coerceIn(PetState.MIN_HEALTH, PetState.MAX_HEALTH)
                    screenOffGainToday += appliedGain
                }
            }
            uncreditedOffMs = totalOffMs % SCREEN_OFF_BLOCK_MS
        }

        for (event in freshEvents) {
            val eventTime = Instant.ofEpochMilli(event.timestampMs).atZone(zone)
            handleDayRollover(eventTime.toLocalDate())
            val asleep = isSleepHour(eventTime.hour, clean.sleepStartHour, clean.sleepEndHour)

            when (event.type) {
                PhoneEventType.SCREEN_NON_INTERACTIVE -> {
                    if (lastScreenOffAt == null) {
                        lastScreenOffAt = event.timestampMs
                    }
                }

                PhoneEventType.SCREEN_INTERACTIVE -> {
                    if (lastScreenOffAt != null) {
                        creditScreenOffUntil(event.timestampMs)
                        lastScreenOffAt = null
                    }
                }

                PhoneEventType.KEYGUARD_HIDDEN -> {
                    // Cancel active focus session if unlocked before the end (no extra health penalty).
                    val fStart = focusStartMs
                    val fEnd = focusEndMs
                    if (fStart != null && fEnd != null && event.timestampMs > fStart && event.timestampMs < fEnd) {
                        focusStartMs = null
                        focusEndMs = null
                        focusDurationMin = 0
                        lastFocusOutcome = "cancelled"
                    }

                    if (!asleep) {
                        unlocksToday += 1
                        if (unlocksToday > clean.dailyUnlockGoal) {
                            health = (health - UNLOCK_OVER_GOAL_PENALTY)
                                .coerceIn(PetState.MIN_HEALTH, PetState.MAX_HEALTH)
                        }
                    }
                }
            }

            if (event.timestampMs > lastProcessedTs) {
                lastProcessedTs = event.timestampMs
                lastProcessedKeys = setOf(event.dedupKey)
            } else if (event.timestampMs == lastProcessedTs) {
                lastProcessedKeys = lastProcessedKeys + event.dedupKey
            }
        }

        // Guard focus against backward clock jumps or corrupted timestamps (e.g., reboot before NTP sync).
        val fStartCheck = focusStartMs
        val fEndCheck = focusEndMs
        if (fStartCheck != null && fEndCheck != null) {
            val maxExpectedMs = focusDurationMin.coerceAtLeast(1) * 60_000L + 60_000L
            if (nowMs < fStartCheck || (fEndCheck - nowMs) > maxExpectedMs || fEndCheck <= fStartCheck) {
                focusStartMs = null
                focusEndMs = null
                focusDurationMin = 0
                lastFocusOutcome = "cancelled"
            }
        }

        // Complete focus session if time elapsed with no cancelling unlock event.
        val activeEnd = focusEndMs
        if (focusStartMs != null && activeEnd != null && nowMs >= activeEnd) {
            val reward = coinsForFocusMinutes(focusDurationMin)
            coins += reward
            totalFocusSessions += 1
            focusCompletedToday = true
            focusStartMs = null
            focusEndMs = null
            focusDurationMin = 0
            lastFocusOutcome = "completed:+$reward"
        }

        // Handle day rollover if no events occurred since midnight.
        handleDayRollover(today)

        // Credit ongoing screen-off time up to nowMs without clearing lastScreenOffAt.
        if (lastScreenOffAt != null && nowMs > lastScreenOffAt) {
            creditScreenOffUntil(nowMs)
            lastScreenOffAt = nowMs
        }

        // Upsert today's snapshot into the rolling 30-day history.
        historyByDay[currentDayKey] = DailyPetRecord(
            dayKey = currentDayKey,
            unlocks = unlocksToday,
            goal = clean.dailyUnlockGoal,
            health = health
        )
        val trimmedHistory = historyByDay.values
            .sortedBy { it.dayKey }
            .takeLast(PetState.MAX_HISTORY_DAYS)

        val updatedBest = bestStreak(trimmedHistory, previous.bestStreak)
        val crownUnlocked = previous.crownUnlocked || updatedBest >= PetState.CROWN_STREAK_REQUIREMENT
        val nappingForFocus = focusStartMs != null && focusEndMs != null && nowMs < focusEndMs!!
        val asleepNow = isAsleep(nowMs, clean, zone) || nappingForFocus

        return PetState(
            health = health,
            unlocksToday = unlocksToday,
            screenOffGainToday = screenOffGainToday,
            mood = moodFor(health, asleepNow),
            dayKey = currentDayKey,
            lastProcessedTimestampMs = lastProcessedTs,
            lastProcessedKeys = lastProcessedKeys,
            lastScreenOffAtMs = lastScreenOffAt,
            uncreditedScreenOffMs = uncreditedOffMs,
            lastUpdatedMs = nowMs,
            history = trimmedHistory,
            bestStreak = updatedBest,
            crownUnlocked = crownUnlocked,
            coins = coins,
            ownedAccessories = previous.ownedAccessories + PetAccessory.NONE,
            ownedScenes = previous.ownedScenes + PetScene.NONE,
            focusStartMs = focusStartMs,
            focusEndMs = focusEndMs,
            focusDurationMin = focusDurationMin,
            lastFocusOutcome = lastFocusOutcome,
            lastGoal80NotifiedDay = previous.lastGoal80NotifiedDay,
            lastEveningNotifiedDay = previous.lastEveningNotifiedDay,
            totalFocusSessions = totalFocusSessions,
            focusCompletedToday = focusCompletedToday,
            screenOffMsToday = screenOffMsToday,
            claimedQuestsToday = claimedQuestsToday,
            lastWidgetPatMs = previous.lastWidgetPatMs
        )
    }

    internal fun awakeDurationMs(
        startMs: Long,
        endMs: Long,
        settings: PetSettings,
        zone: ZoneId
    ): Long {
        if (endMs <= startMs) return 0L
        var cursor = startMs
        var totalAwake = 0L
        while (cursor < endMs) {
            val zoned = Instant.ofEpochMilli(cursor).atZone(zone)
            val nextHourMs = zoned
                .toLocalDateTime()
                .withMinute(0)
                .withSecond(0)
                .withNano(0)
                .plusHours(1)
                .atZone(zone)
                .toInstant()
                .toEpochMilli()
            val sliceEnd = minOf(endMs, if (nextHourMs > cursor) nextHourMs else endMs)
            if (!isSleepHour(zoned.hour, settings.sleepStartHour, settings.sleepEndHour)) {
                totalAwake += (sliceEnd - cursor)
            }
            cursor = sliceEnd
        }
        return totalAwake
    }

    fun isQuestComplete(state: PetState, settings: PetSettings, quest: DailyQuestId): Boolean = when (quest) {
        DailyQuestId.COMPLETE_FOCUS -> state.focusCompletedToday
        DailyQuestId.STAY_UNDER_GOAL -> state.dayKey.isNotBlank() && state.unlocksToday <= settings.dailyUnlockGoal
        DailyQuestId.SCREEN_OFF_30 -> state.screenOffMsToday >= PetState.SCREEN_OFF_QUEST_MS
    }

    fun claimDailyQuest(state: PetState, settings: PetSettings, quest: DailyQuestId): PetState {
        if (quest in state.claimedQuestsToday) return state
        if (!isQuestComplete(state, settings, quest)) return state
        return state.copy(
            coins = state.coins + quest.rewardCoins,
            claimedQuestsToday = state.claimedQuestsToday + quest
        )
    }

    /** Always returns exactly 7 entries (oldest -> newest) so the chart never shrinks. */
    fun paddedSevenDayRecords(
        history: List<DailyPetRecord>,
        todayKey: String = ""
    ): List<DailyPetRecord?> {
        val byDay = history.associateBy { it.dayKey }
        val anchor = runCatching { LocalDate.parse(todayKey) }.getOrNull()
            ?: history.maxOfOrNull { it.dayKey }?.let { runCatching { LocalDate.parse(it) }.getOrNull() }
            ?: LocalDate.now()
        return (6 downTo 0).map { daysAgo ->
            val key = anchor.minusDays(daysAgo.toLong()).toString()
            byDay[key]
        }
    }

    /** Suggests a daily unlock goal from recent usage events (average/day rounded to nearest 5). */
    fun suggestGoalFromEvents(
        events: List<PhoneEvent>,
        zone: ZoneId = ZoneId.systemDefault()
    ): Int? {
        val unlocksByDay = events
            .asSequence()
            .filter { it.type == PhoneEventType.KEYGUARD_HIDDEN }
            .distinctBy { it.dedupKey }
            .groupBy { Instant.ofEpochMilli(it.timestampMs).atZone(zone).toLocalDate().toString() }
        if (unlocksByDay.isEmpty()) return null
        val avg = unlocksByDay.values.map { it.size }.average()
        val rounded = (((avg + 2.5) / 5.0).toInt() * 5)
        return rounded.coerceIn(15, 120)
    }
}
