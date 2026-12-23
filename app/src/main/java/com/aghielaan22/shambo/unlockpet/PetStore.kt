package com.aghielaan22.shambo.unlockpet

import android.content.Context
import androidx.datastore.core.DataStore
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.intPreferencesKey
import androidx.datastore.preferences.core.longPreferencesKey
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.core.stringSetPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.map

private val Context.unlockPetDataStore: DataStore<Preferences> by preferencesDataStore(name = "unlock_pet")

data class PetSnapshot(
    val state: PetState,
    val settings: PetSettings
)

/**
 * DataStore-backed persistence for Unlock Pet state and user settings.
 * Lives entirely on-device with zero network access.
 */
internal class PetStore(context: Context) {
    private val dataStore = context.applicationContext.unlockPetDataStore

    val snapshot: Flow<PetSnapshot> = dataStore.data.map(::decode)

    suspend fun read(): PetSnapshot = decode(dataStore.data.first())

    suspend fun saveState(state: PetState) {
        dataStore.edit { prefs ->
            prefs[KEY_HEALTH] = state.health.coerceIn(PetState.MIN_HEALTH, PetState.MAX_HEALTH)
            prefs[KEY_UNLOCKS_TODAY] = state.unlocksToday.coerceAtLeast(0)
            prefs[KEY_SCREEN_OFF_GAIN_TODAY] = state.screenOffGainToday
                .coerceIn(0, PetEngine.MAX_SCREEN_OFF_GAIN_PER_DAY)
            prefs[KEY_MOOD] = state.mood.name
            prefs[KEY_DAY_KEY] = state.dayKey
            prefs[KEY_LAST_PROCESSED_TS] = state.lastProcessedTimestampMs
            prefs[KEY_LAST_PROCESSED_KEYS] = state.lastProcessedKeys
            prefs[KEY_LAST_SCREEN_OFF_TS] = state.lastScreenOffAtMs ?: NO_TIMESTAMP
            prefs[KEY_UNCREDITED_SCREEN_OFF_MS] = state.uncreditedScreenOffMs.coerceAtLeast(0L)
            prefs[KEY_LAST_UPDATED_MS] = state.lastUpdatedMs
        }
    }

    suspend fun saveSettings(settings: PetSettings) {
        val clean = settings.sanitized()
        dataStore.edit { prefs ->
            prefs[KEY_PET_NAME] = clean.petName
            prefs[KEY_DAILY_GOAL] = clean.dailyUnlockGoal
            prefs[KEY_SLEEP_START_HOUR] = clean.sleepStartHour
            prefs[KEY_SLEEP_END_HOUR] = clean.sleepEndHour
        }
    }

    suspend fun resetHealth(nowMs: Long, dayKey: String) {
        dataStore.edit { prefs ->
            prefs[KEY_HEALTH] = PetState.INITIAL_HEALTH
            prefs[KEY_UNLOCKS_TODAY] = 0
            prefs[KEY_SCREEN_OFF_GAIN_TODAY] = 0
            prefs[KEY_MOOD] = PetMood.HAPPY.name
            prefs[KEY_DAY_KEY] = dayKey
            prefs[KEY_LAST_PROCESSED_TS] = nowMs
            prefs[KEY_LAST_PROCESSED_KEYS] = emptySet()
            prefs[KEY_LAST_SCREEN_OFF_TS] = NO_TIMESTAMP
            prefs[KEY_UNCREDITED_SCREEN_OFF_MS] = 0L
            prefs[KEY_LAST_UPDATED_MS] = nowMs
        }
    }

    private fun decode(prefs: Preferences): PetSnapshot {
        val settings = PetSettings(
            petName = prefs[KEY_PET_NAME] ?: PetSettings.DEFAULT_PET_NAME,
            dailyUnlockGoal = prefs[KEY_DAILY_GOAL] ?: PetSettings.DEFAULT_DAILY_UNLOCK_GOAL,
            sleepStartHour = prefs[KEY_SLEEP_START_HOUR] ?: PetSettings.DEFAULT_SLEEP_START_HOUR,
            sleepEndHour = prefs[KEY_SLEEP_END_HOUR] ?: PetSettings.DEFAULT_SLEEP_END_HOUR
        ).sanitized()

        val savedMood = prefs[KEY_MOOD]?.let { raw ->
            PetMood.entries.firstOrNull { it.name == raw }
        }
        val health = (prefs[KEY_HEALTH] ?: PetState.INITIAL_HEALTH)
            .coerceIn(PetState.MIN_HEALTH, PetState.MAX_HEALTH)
        val rawScreenOff = prefs[KEY_LAST_SCREEN_OFF_TS] ?: NO_TIMESTAMP

        val state = PetState(
            health = health,
            unlocksToday = (prefs[KEY_UNLOCKS_TODAY] ?: 0).coerceAtLeast(0),
            screenOffGainToday = (prefs[KEY_SCREEN_OFF_GAIN_TODAY] ?: 0)
                .coerceIn(0, PetEngine.MAX_SCREEN_OFF_GAIN_PER_DAY),
            mood = savedMood ?: PetEngine.moodFor(health, isAsleep = false),
            dayKey = prefs[KEY_DAY_KEY].orEmpty(),
            lastProcessedTimestampMs = prefs[KEY_LAST_PROCESSED_TS] ?: 0L,
            lastProcessedKeys = prefs[KEY_LAST_PROCESSED_KEYS].orEmpty(),
            lastScreenOffAtMs = rawScreenOff.takeIf { it >= 0L },
            uncreditedScreenOffMs = (prefs[KEY_UNCREDITED_SCREEN_OFF_MS] ?: 0L).coerceAtLeast(0L),
            lastUpdatedMs = prefs[KEY_LAST_UPDATED_MS] ?: 0L
        )
        return PetSnapshot(state, settings)
    }

    private companion object {
        const val NO_TIMESTAMP = -1L

        val KEY_PET_NAME = stringPreferencesKey("pet_name")
        val KEY_DAILY_GOAL = intPreferencesKey("daily_unlock_goal")
        val KEY_SLEEP_START_HOUR = intPreferencesKey("sleep_start_hour")
        val KEY_SLEEP_END_HOUR = intPreferencesKey("sleep_end_hour")

        val KEY_HEALTH = intPreferencesKey("health")
        val KEY_UNLOCKS_TODAY = intPreferencesKey("unlocks_today")
        val KEY_SCREEN_OFF_GAIN_TODAY = intPreferencesKey("screen_off_gain_today")
        val KEY_MOOD = stringPreferencesKey("mood")
        val KEY_DAY_KEY = stringPreferencesKey("day_key")
        val KEY_LAST_PROCESSED_TS = longPreferencesKey("last_processed_ts_ms")
        val KEY_LAST_PROCESSED_KEYS = stringSetPreferencesKey("last_processed_keys")
        val KEY_LAST_SCREEN_OFF_TS = longPreferencesKey("last_screen_off_ts_ms")
        val KEY_UNCREDITED_SCREEN_OFF_MS = longPreferencesKey("uncredited_screen_off_ms")
        val KEY_LAST_UPDATED_MS = longPreferencesKey("last_updated_ms")
    }
}
