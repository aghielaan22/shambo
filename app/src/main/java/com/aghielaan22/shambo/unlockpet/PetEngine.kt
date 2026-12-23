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
 * - Events are deduplicated strictly so overlapping polls never count an event twice.
 */
object PetEngine {
    const val UNLOCK_OVER_GOAL_PENALTY = 2
    const val SCREEN_OFF_BLOCK_MS = 30L * 60L * 1000L
    const val SCREEN_OFF_BONUS = 3
    const val MAX_SCREEN_OFF_GAIN_PER_DAY = 30

    fun moodFor(health: Int, isAsleep: Boolean): PetMood = when {
        isAsleep -> PetMood.ASLEEP
        health >= 70 -> PetMood.HAPPY
        health >= 40 -> PetMood.OKAY
        else -> PetMood.SAD
    }

    /**
     * Checks whether [hour] (0..23) falls inside [startHour, endHour).
     * Properly handles overnight windows such as 23..7, daytime windows such as 13..15,
     * and treats startHour == endHour as disabled (never asleep).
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

    /**
     * Advances [previous] through [events] up to [nowMs] using [settings] and [zone].
     *
     * Events must not be counted twice even when [events] overlaps with a previous query window:
     * any event with timestamp < [previous.lastProcessedTimestampMs], or with the same timestamp
     * whose [PhoneEvent.dedupKey] is in [previous.lastProcessedKeys], is skipped.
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
        var unlocksToday = if (sameDay) {
            previous.unlocksToday.coerceAtLeast(0)
        } else {
            0
        }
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
            if (currentDayKey != key) {
                currentDayKey = key
                unlocksToday = 0
                screenOffGainToday = 0
            }
        }

        fun creditScreenOffUntil(endMs: Long) {
            val startMs = lastScreenOffAt ?: return
            if (endMs <= startMs) return
            val awakeMs = awakeDurationMs(startMs, endMs, clean, zone)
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

        // Handle day rollover if no events occurred since midnight.
        handleDayRollover(today)

        // Credit ongoing screen-off time up to nowMs without clearing lastScreenOffAt.
        if (lastScreenOffAt != null && nowMs > lastScreenOffAt) {
            creditScreenOffUntil(nowMs)
            lastScreenOffAt = nowMs
        }

        val asleepNow = isAsleep(nowMs, clean, zone)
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
            lastUpdatedMs = nowMs
        )
    }

    /**
     * Computes milliseconds inside [startMs, endMs) that fall outside sleep hours.
     * Steps cleanly across hour boundaries so sleep transitions are never double-counted.
     */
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
}
