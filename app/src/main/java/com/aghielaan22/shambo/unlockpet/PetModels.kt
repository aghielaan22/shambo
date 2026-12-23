package com.aghielaan22.shambo.unlockpet

/**
 * Pure Kotlin models for Unlock Pet.
 * No Android framework imports so [PetEngine] runs directly in JVM unit tests.
 */
enum class PetMood(val label: String) {
    HAPPY("Happy"),
    OKAY("Okay"),
    SAD("Sad"),
    ASLEEP("Asleep")
}

enum class PhoneEventType {
    KEYGUARD_HIDDEN,
    SCREEN_INTERACTIVE,
    SCREEN_NON_INTERACTIVE
}

data class PhoneEvent(
    val timestampMs: Long,
    val type: PhoneEventType
) {
    /** Stable key used to prevent double-counting events sharing the same timestamp. */
    val dedupKey: String get() = "${timestampMs}:${type.name}"
}

data class PetSettings(
    val petName: String = DEFAULT_PET_NAME,
    val dailyUnlockGoal: Int = DEFAULT_DAILY_UNLOCK_GOAL,
    val sleepStartHour: Int = DEFAULT_SLEEP_START_HOUR,
    val sleepEndHour: Int = DEFAULT_SLEEP_END_HOUR
) {
    fun sanitized(): PetSettings = copy(
        petName = petName.trim().ifBlank { DEFAULT_PET_NAME }.take(MAX_PET_NAME_LENGTH),
        dailyUnlockGoal = dailyUnlockGoal.coerceIn(MIN_DAILY_GOAL, MAX_DAILY_GOAL),
        sleepStartHour = sleepStartHour.coerceIn(0, 23),
        sleepEndHour = sleepEndHour.coerceIn(0, 23)
    )

    companion object {
        const val DEFAULT_PET_NAME = "Mochi"
        const val DEFAULT_DAILY_UNLOCK_GOAL = 40
        const val DEFAULT_SLEEP_START_HOUR = 23
        const val DEFAULT_SLEEP_END_HOUR = 7
        const val MIN_DAILY_GOAL = 1
        const val MAX_DAILY_GOAL = 500
        const val MAX_PET_NAME_LENGTH = 24
    }
}

data class PetState(
    val health: Int = INITIAL_HEALTH,
    val unlocksToday: Int = 0,
    val screenOffGainToday: Int = 0,
    val mood: PetMood = PetMood.HAPPY,
    val dayKey: String = "",
    val lastProcessedTimestampMs: Long = 0L,
    /** Dedup keys of events already processed exactly at [lastProcessedTimestampMs]. */
    val lastProcessedKeys: Set<String> = emptySet(),
    /** Timestamp of the most recent screen-off event if the screen is currently off. */
    val lastScreenOffAtMs: Long? = null,
    /** Remainder of screen-off duration (< 30 min) carried across refresh intervals. */
    val uncreditedScreenOffMs: Long = 0L,
    val lastUpdatedMs: Long = 0L
) {
    companion object {
        const val MIN_HEALTH = 0
        const val MAX_HEALTH = 100
        const val INITIAL_HEALTH = 80
    }
}
