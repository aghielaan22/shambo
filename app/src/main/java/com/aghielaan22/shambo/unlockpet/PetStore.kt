package com.aghielaan22.shambo.unlockpet

import android.content.Context
import androidx.datastore.core.DataStore
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.booleanPreferencesKey
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.floatPreferencesKey
import androidx.datastore.preferences.core.intPreferencesKey
import androidx.datastore.preferences.core.longPreferencesKey
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.core.stringSetPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.map
import org.json.JSONArray
import org.json.JSONObject

private val Context.unlockPetDataStore: DataStore<Preferences> by preferencesDataStore(name = "unlock_pet")

data class PetSnapshot(
    val state: PetState,
    val settings: PetSettings
)

/**
 * DataStore-backed persistence for Unlock Pet state, 30-day history, coins, unlocked items,
 * focus session, notifications, and SHAMBO backup/restore JSON export/import.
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
            prefs[KEY_HISTORY] = encodeHistory(state.history.takeLast(PetState.MAX_HISTORY_DAYS))
            prefs[KEY_BEST_STREAK] = state.bestStreak.coerceAtLeast(0)
            prefs[KEY_CROWN_UNLOCKED] = state.crownUnlocked
            prefs[KEY_COINS] = state.coins.coerceAtLeast(0)
            prefs[KEY_OWNED_ACCESSORIES] = (state.ownedAccessories + PetAccessory.NONE).map { it.name }.toSet()
            prefs[KEY_OWNED_SCENES] = (state.ownedScenes + PetScene.NONE).map { it.name }.toSet()
            prefs[KEY_FOCUS_START_MS] = state.focusStartMs ?: NO_TIMESTAMP
            prefs[KEY_FOCUS_END_MS] = state.focusEndMs ?: NO_TIMESTAMP
            prefs[KEY_FOCUS_DURATION_MIN] = state.focusDurationMin.coerceAtLeast(0)
            prefs[KEY_LAST_FOCUS_OUTCOME] = state.lastFocusOutcome
            prefs[KEY_LAST_GOAL80_DAY] = state.lastGoal80NotifiedDay
            prefs[KEY_LAST_EVENING_DAY] = state.lastEveningNotifiedDay
            prefs[KEY_TOTAL_FOCUS_SESSIONS] = state.totalFocusSessions
            prefs[KEY_FOCUS_COMPLETED_TODAY] = state.focusCompletedToday
            prefs[KEY_SCREEN_OFF_MS_TODAY] = state.screenOffMsToday
            prefs[KEY_CLAIMED_QUESTS] = state.claimedQuestsToday.joinToString(",") { it.name }
            prefs[KEY_LAST_WIDGET_PAT] = state.lastWidgetPatMs
        }
    }

    suspend fun saveSettings(settings: PetSettings) {
        val clean = settings.sanitized()
        dataStore.edit { prefs ->
            prefs[KEY_PET_NAME] = clean.petName
            prefs[KEY_DAILY_GOAL] = clean.dailyUnlockGoal
            prefs[KEY_SLEEP_START_HOUR] = clean.sleepStartHour
            prefs[KEY_SLEEP_END_HOUR] = clean.sleepEndHour
            prefs[KEY_PET_STYLE] = clean.petStyle.name
            prefs[KEY_PIXEL_SPECIES] = clean.pixelSpecies.name
            prefs[KEY_PET_COLOR] = clean.petColor.name
            prefs[KEY_PET_ACCESSORY] = clean.petAccessory.name
            prefs[KEY_PET_SCENE] = clean.petScene.name
            prefs[KEY_WIDGET_OPACITY] = clean.widgetOpacity
            prefs[KEY_NOTIFY_80] = clean.notifyAt80Percent
            prefs[KEY_NOTIFY_EVENING] = clean.notifyEveningSummary
            prefs[KEY_HAPTICS_ENABLED] = clean.hapticsEnabled
            prefs[KEY_SETUP_COMPLETED] = clean.setupCompleted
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
            prefs[KEY_FOCUS_START_MS] = NO_TIMESTAMP
            prefs[KEY_FOCUS_END_MS] = NO_TIMESTAMP
            prefs[KEY_FOCUS_DURATION_MIN] = 0
        }
    }

    /** Serializes settings, coins, streak history, and unlocked items for SHAMBO backup. */
    suspend fun exportBackupJson(): String {
        val snap = read()
        val s = snap.settings
        val st = snap.state
        val settingsObj = JSONObject()
            .put("petName", s.petName)
            .put("dailyUnlockGoal", s.dailyUnlockGoal)
            .put("sleepStartHour", s.sleepStartHour)
            .put("sleepEndHour", s.sleepEndHour)
            .put("petStyle", s.petStyle.name)
            .put("pixelSpecies", s.pixelSpecies.name)
            .put("petColor", s.petColor.name)
            .put("petAccessory", s.petAccessory.name)
            .put("petScene", s.petScene.name)
            .put("widgetOpacity", s.widgetOpacity.toDouble())
            .put("notifyAt80Percent", s.notifyAt80Percent)
            .put("notifyEveningSummary", s.notifyEveningSummary)
            .put("hapticsEnabled", s.hapticsEnabled)
            .put("setupCompleted", s.setupCompleted)

        val historyArr = JSONArray()
        st.history.forEach { rec ->
            historyArr.put(
                JSONObject()
                    .put("dayKey", rec.dayKey)
                    .put("unlocks", rec.unlocks)
                    .put("goal", rec.goal)
                    .put("health", rec.health)
            )
        }

        return JSONObject()
            .put("version", 1)
            .put("settings", settingsObj)
            .put("coins", st.coins)
            .put("bestStreak", st.bestStreak)
            .put("crownUnlocked", st.crownUnlocked)
            .put("ownedAccessories", JSONArray(st.ownedAccessories.map { it.name }))
            .put("ownedScenes", JSONArray(st.ownedScenes.map { it.name }))
            .put("totalFocusSessions", st.totalFocusSessions)
            .put("focusCompletedToday", st.focusCompletedToday)
            .put("screenOffMsToday", st.screenOffMsToday)
            .put("claimedQuestsToday", JSONArray(st.claimedQuestsToday.map { it.name }))
            .put("history", historyArr)
            .toString()
    }

    /** Restores Unlock Pet data from a SHAMBO backup JSON payload. */
    suspend fun restoreBackupJson(raw: String) {
        val root = JSONObject(raw)
        val s = root.optJSONObject("settings")
        if (s != null) {
            val restoredSettings = PetSettings(
                petName = s.optString("petName", PetSettings.DEFAULT_PET_NAME),
                dailyUnlockGoal = s.optInt("dailyUnlockGoal", PetSettings.DEFAULT_DAILY_UNLOCK_GOAL),
                sleepStartHour = s.optInt("sleepStartHour", PetSettings.DEFAULT_SLEEP_START_HOUR),
                sleepEndHour = s.optInt("sleepEndHour", PetSettings.DEFAULT_SLEEP_END_HOUR),
                petStyle = PetStyle.entries.firstOrNull { it.name == s.optString("petStyle") }
                    ?: PetSettings.DEFAULT_PET_STYLE,
                pixelSpecies = PixelSpecies.entries.firstOrNull { it.name == s.optString("pixelSpecies") }
                    ?: PetSettings.DEFAULT_PIXEL_SPECIES,
                petColor = PetColorOption.entries.firstOrNull { it.name == s.optString("petColor") }
                    ?: PetSettings.DEFAULT_PET_COLOR,
                petAccessory = PetAccessory.entries.firstOrNull { it.name == s.optString("petAccessory") }
                    ?: PetSettings.DEFAULT_PET_ACCESSORY,
                petScene = PetScene.entries.firstOrNull { it.name == s.optString("petScene") }
                    ?: PetSettings.DEFAULT_PET_SCENE,
                widgetOpacity = s.optDouble("widgetOpacity", PetSettings.DEFAULT_WIDGET_OPACITY.toDouble()).toFloat(),
                notifyAt80Percent = s.optBoolean("notifyAt80Percent", false),
                notifyEveningSummary = s.optBoolean("notifyEveningSummary", false),
                hapticsEnabled = s.optBoolean("hapticsEnabled", true),
                setupCompleted = s.optBoolean("setupCompleted", true)
            ).sanitized()
            saveSettings(restoredSettings)
        }

        val current = read().state
        val ownedAcc = mutableSetOf(PetAccessory.NONE)
        root.optJSONArray("ownedAccessories")?.let { arr ->
            for (i in 0 until arr.length()) {
                PetAccessory.entries.firstOrNull { it.name == arr.optString(i) }?.let(ownedAcc::add)
            }
        }
        val ownedScenes = mutableSetOf(PetScene.NONE)
        root.optJSONArray("ownedScenes")?.let { arr ->
            for (i in 0 until arr.length()) {
                PetScene.entries.firstOrNull { it.name == arr.optString(i) }?.let(ownedScenes::add)
            }
        }
        val history = mutableListOf<DailyPetRecord>()
        root.optJSONArray("history")?.let { arr ->
            for (i in 0 until arr.length()) {
                val obj = arr.optJSONObject(i) ?: continue
                val dayKey = obj.optString("dayKey")
                if (dayKey.isNotEmpty()) {
                    history.add(
                        DailyPetRecord(
                            dayKey = dayKey,
                            unlocks = obj.optInt("unlocks", 0).coerceAtLeast(0),
                            goal = obj.optInt("goal", PetSettings.DEFAULT_DAILY_UNLOCK_GOAL).coerceAtLeast(1),
                            health = obj.optInt("health", PetState.INITIAL_HEALTH).coerceIn(0, 100)
                        )
                    )
                }
            }
        }
        val best = root.optInt("bestStreak", current.bestStreak).coerceAtLeast(0)
        val crown = root.optBoolean("crownUnlocked", false) || best >= PetState.CROWN_STREAK_REQUIREMENT

        saveState(
            current.copy(
                coins = root.optInt("coins", current.coins).coerceAtLeast(0),
                bestStreak = best,
                crownUnlocked = crown,
                ownedAccessories = ownedAcc,
                ownedScenes = ownedScenes,
                totalFocusSessions = root.optInt("totalFocusSessions", 0),
                focusCompletedToday = root.optBoolean("focusCompletedToday", false),
                screenOffMsToday = root.optLong("screenOffMsToday", 0L),
                claimedQuestsToday = root.optJSONArray("claimedQuestsToday")?.let { arr ->
                    (0 until arr.length()).mapNotNull { i ->
                        DailyQuestId.entries.firstOrNull { it.name == arr.optString(i) }
                    }.toSet()
                } ?: emptySet(),
                history = history.sortedBy { it.dayKey }.takeLast(PetState.MAX_HISTORY_DAYS)
            )
        )
    }

    private fun decode(prefs: Preferences): PetSnapshot {
        val settings = PetSettings(
            petName = prefs[KEY_PET_NAME] ?: PetSettings.DEFAULT_PET_NAME,
            dailyUnlockGoal = prefs[KEY_DAILY_GOAL] ?: PetSettings.DEFAULT_DAILY_UNLOCK_GOAL,
            sleepStartHour = prefs[KEY_SLEEP_START_HOUR] ?: PetSettings.DEFAULT_SLEEP_START_HOUR,
            sleepEndHour = prefs[KEY_SLEEP_END_HOUR] ?: PetSettings.DEFAULT_SLEEP_END_HOUR,
            petStyle = prefs[KEY_PET_STYLE]?.let { raw ->
                PetStyle.entries.firstOrNull { it.name == raw }
            } ?: PetSettings.DEFAULT_PET_STYLE,
            pixelSpecies = prefs[KEY_PIXEL_SPECIES]?.let { raw ->
                PixelSpecies.entries.firstOrNull { it.name == raw }
            } ?: PetSettings.DEFAULT_PIXEL_SPECIES,
            petColor = prefs[KEY_PET_COLOR]?.let { raw ->
                PetColorOption.entries.firstOrNull { it.name == raw }
            } ?: PetSettings.DEFAULT_PET_COLOR,
            petAccessory = prefs[KEY_PET_ACCESSORY]?.let { raw ->
                PetAccessory.entries.firstOrNull { it.name == raw }
            } ?: PetSettings.DEFAULT_PET_ACCESSORY,
            petScene = prefs[KEY_PET_SCENE]?.let { raw ->
                PetScene.entries.firstOrNull { it.name == raw }
            } ?: PetSettings.DEFAULT_PET_SCENE,
            widgetOpacity = prefs[KEY_WIDGET_OPACITY] ?: PetSettings.DEFAULT_WIDGET_OPACITY,
            notifyAt80Percent = prefs[KEY_NOTIFY_80] ?: false,
            notifyEveningSummary = prefs[KEY_NOTIFY_EVENING] ?: false,
            hapticsEnabled = prefs[KEY_HAPTICS_ENABLED] ?: true,
            setupCompleted = prefs[KEY_SETUP_COMPLETED] ?: (prefs[KEY_LAST_UPDATED_MS] != null || prefs[KEY_DAY_KEY] != null)
        ).sanitized()

        val savedMood = prefs[KEY_MOOD]?.let { raw ->
            PetMood.entries.firstOrNull { it.name == raw }
        }
        val health = (prefs[KEY_HEALTH] ?: PetState.INITIAL_HEALTH)
            .coerceIn(PetState.MIN_HEALTH, PetState.MAX_HEALTH)
        val rawScreenOff = prefs[KEY_LAST_SCREEN_OFF_TS] ?: NO_TIMESTAMP
        val rawFocusStart = prefs[KEY_FOCUS_START_MS] ?: NO_TIMESTAMP
        val rawFocusEnd = prefs[KEY_FOCUS_END_MS] ?: NO_TIMESTAMP
        val history = decodeHistory(prefs[KEY_HISTORY].orEmpty())
        val bestStreak = (prefs[KEY_BEST_STREAK] ?: 0).coerceAtLeast(0)
        val crownUnlocked = (prefs[KEY_CROWN_UNLOCKED] ?: false) ||
            bestStreak >= PetState.CROWN_STREAK_REQUIREMENT

        // Items already in use stay free (grandfathered into owned sets).
        val ownedAcc = mutableSetOf(PetAccessory.NONE)
        prefs[KEY_OWNED_ACCESSORIES]?.forEach { raw ->
            PetAccessory.entries.firstOrNull { it.name == raw }?.let(ownedAcc::add)
        }
        if (settings.petAccessory != PetAccessory.CROWN && settings.petAccessory != PetAccessory.NONE) {
            ownedAcc.add(settings.petAccessory)
        }

        val ownedScenes = mutableSetOf(PetScene.NONE)
        prefs[KEY_OWNED_SCENES]?.forEach { raw ->
            PetScene.entries.firstOrNull { it.name == raw }?.let(ownedScenes::add)
        }
        if (settings.petScene != PetScene.NONE) {
            ownedScenes.add(settings.petScene)
        }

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
            lastUpdatedMs = prefs[KEY_LAST_UPDATED_MS] ?: 0L,
            history = history,
            bestStreak = bestStreak,
            crownUnlocked = crownUnlocked,
            coins = (prefs[KEY_COINS] ?: 0).coerceAtLeast(0),
            ownedAccessories = ownedAcc,
            ownedScenes = ownedScenes,
            focusStartMs = rawFocusStart.takeIf { it >= 0L },
            focusEndMs = rawFocusEnd.takeIf { it >= 0L },
            focusDurationMin = (prefs[KEY_FOCUS_DURATION_MIN] ?: 0).coerceAtLeast(0),
            lastFocusOutcome = prefs[KEY_LAST_FOCUS_OUTCOME].orEmpty(),
            lastGoal80NotifiedDay = prefs[KEY_LAST_GOAL80_DAY].orEmpty(),
            lastEveningNotifiedDay = prefs[KEY_LAST_EVENING_DAY].orEmpty(),
            totalFocusSessions = prefs[KEY_TOTAL_FOCUS_SESSIONS] ?: 0,
            focusCompletedToday = prefs[KEY_FOCUS_COMPLETED_TODAY] ?: false,
            screenOffMsToday = prefs[KEY_SCREEN_OFF_MS_TODAY] ?: 0L,
            claimedQuestsToday = prefs[KEY_CLAIMED_QUESTS]
                ?.split(",")
                ?.mapNotNull { token -> DailyQuestId.entries.firstOrNull { it.name == token } }
                ?.toSet()
                ?: emptySet(),
            lastWidgetPatMs = prefs[KEY_LAST_WIDGET_PAT] ?: 0L
        )
        return PetSnapshot(state, settings)
    }

    private fun encodeHistory(history: List<DailyPetRecord>): String =
        history.joinToString(separator = ";") { "${it.dayKey},${it.unlocks},${it.goal},${it.health}" }

    private fun decodeHistory(raw: String): List<DailyPetRecord> {
        if (raw.isBlank()) return emptyList()
        return raw.split(";")
            .mapNotNull { entry ->
                val parts = entry.split(",")
                if (parts.size != 4) return@mapNotNull null
                val dayKey = parts[0].trim()
                val unlocks = parts[1].toIntOrNull() ?: return@mapNotNull null
                val goal = parts[2].toIntOrNull() ?: return@mapNotNull null
                val health = parts[3].toIntOrNull() ?: return@mapNotNull null
                if (dayKey.isEmpty()) null
                else DailyPetRecord(dayKey, unlocks.coerceAtLeast(0), goal.coerceAtLeast(1), health.coerceIn(0, 100))
            }
            .sortedBy { it.dayKey }
            .takeLast(PetState.MAX_HISTORY_DAYS)
    }


    suspend fun saveWidgetConfig(widgetId: Int, config: WidgetInstanceConfig) {
        val clean = config.sanitized()
        dataStore.edit { prefs ->
            val root = runCatching {
                JSONObject(prefs[KEY_WIDGET_CONFIGS_JSON].orEmpty())
            }.getOrDefault(JSONObject())
            root.put(
                widgetId.toString(),
                JSONObject()
                    .put("layout", clean.layout.name)
                    .put("showName", clean.showName)
                    .put("showMood", clean.showMood)
                    .put("showHealth", clean.showHealth)
                    .put("showUnlocks", clean.showUnlocks)
                    .put("showStreak", clean.showStreak)
                    .put("showCoins", clean.showCoins)
                    .put("sceneBackground", clean.sceneBackground.name)
                    .put("textColor", clean.textColor.name)
                    .put("cornerRadiusDp", clean.cornerRadiusDp)
                    .put("opacity", clean.opacity.toDouble())
                    .put("tapAction", clean.tapAction.name)
            )
            prefs[KEY_WIDGET_CONFIGS_JSON] = root.toString()
        }
    }

    suspend fun loadWidgetConfig(widgetId: Int): WidgetInstanceConfig {
        val snap = snapshot.first()
        val fallback = WidgetInstanceConfig(
            sceneBackground = snap.settings.petScene,
            opacity = snap.settings.widgetOpacity
        )
        val raw = runCatching {
            dataStore.data.first()[KEY_WIDGET_CONFIGS_JSON]
        }.getOrNull() ?: return fallback
        val obj = runCatching { JSONObject(raw).optJSONObject(widgetId.toString()) }.getOrNull()
            ?: return fallback
        return WidgetInstanceConfig(
            layout = WidgetLayout.entries.firstOrNull { it.name == obj.optString("layout") } ?: fallback.layout,
            showName = obj.optBoolean("showName", true),
            showMood = obj.optBoolean("showMood", true),
            showHealth = obj.optBoolean("showHealth", true),
            showUnlocks = obj.optBoolean("showUnlocks", true),
            showStreak = obj.optBoolean("showStreak", false),
            showCoins = obj.optBoolean("showCoins", false),
            sceneBackground = PetScene.entries.firstOrNull { it.name == obj.optString("sceneBackground") } ?: fallback.sceneBackground,
            textColor = WidgetTextColor.entries.firstOrNull { it.name == obj.optString("textColor") } ?: WidgetTextColor.AUTO,
            cornerRadiusDp = obj.optInt("cornerRadiusDp", 20),
            opacity = obj.optDouble("opacity", fallback.opacity.toDouble()).toFloat(),
            tapAction = WidgetTapAction.entries.firstOrNull { it.name == obj.optString("tapAction") } ?: WidgetTapAction.OPEN_PET
        ).sanitized()
    }

    suspend fun loadWidgetConfigsMap(): Map<Int, WidgetInstanceConfig> {
        val raw = runCatching {
            dataStore.data.first()[KEY_WIDGET_CONFIGS_JSON]
        }.getOrNull() ?: return emptyMap()
        val root = runCatching { JSONObject(raw) }.getOrNull() ?: return emptyMap()
        val out = mutableMapOf<Int, WidgetInstanceConfig>()
        val keys = root.keys()
        while (keys.hasNext()) {
            val k = keys.next()
            val id = k.toIntOrNull() ?: continue
            out[id] = loadWidgetConfig(id)
        }
        return out
    }

    private companion object {
        const val NO_TIMESTAMP = -1L

        val KEY_PET_NAME = stringPreferencesKey("pet_name")
        val KEY_DAILY_GOAL = intPreferencesKey("daily_unlock_goal")
        val KEY_SLEEP_START_HOUR = intPreferencesKey("sleep_start_hour")
        val KEY_SLEEP_END_HOUR = intPreferencesKey("sleep_end_hour")
        val KEY_PET_STYLE = stringPreferencesKey("pet_style")
        val KEY_PIXEL_SPECIES = stringPreferencesKey("pixel_species")
        val KEY_PET_COLOR = stringPreferencesKey("pet_color")
        val KEY_PET_ACCESSORY = stringPreferencesKey("pet_accessory")
        val KEY_PET_SCENE = stringPreferencesKey("pet_scene")
        val KEY_WIDGET_OPACITY = floatPreferencesKey("widget_opacity")
        val KEY_NOTIFY_80 = booleanPreferencesKey("notify_at_80")
        val KEY_NOTIFY_EVENING = booleanPreferencesKey("notify_evening_summary")
        val KEY_HAPTICS_ENABLED = booleanPreferencesKey("haptics_enabled")
        val KEY_SETUP_COMPLETED = booleanPreferencesKey("setup_completed")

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
        val KEY_HISTORY = stringPreferencesKey("history_30d")
        val KEY_BEST_STREAK = intPreferencesKey("best_streak")
        val KEY_CROWN_UNLOCKED = booleanPreferencesKey("crown_unlocked")
        val KEY_COINS = intPreferencesKey("coins")
        val KEY_OWNED_ACCESSORIES = stringSetPreferencesKey("owned_accessories")
        val KEY_OWNED_SCENES = stringSetPreferencesKey("owned_scenes")
        val KEY_FOCUS_START_MS = longPreferencesKey("focus_start_ms")
        val KEY_FOCUS_END_MS = longPreferencesKey("focus_end_ms")
        val KEY_FOCUS_DURATION_MIN = intPreferencesKey("focus_duration_min")
        val KEY_LAST_FOCUS_OUTCOME = stringPreferencesKey("last_focus_outcome")
        val KEY_LAST_GOAL80_DAY = stringPreferencesKey("last_goal80_day")
        val KEY_LAST_EVENING_DAY = stringPreferencesKey("last_evening_day")
        val KEY_TOTAL_FOCUS_SESSIONS = intPreferencesKey("total_focus_sessions")
        val KEY_FOCUS_COMPLETED_TODAY = booleanPreferencesKey("focus_completed_today")
        val KEY_SCREEN_OFF_MS_TODAY = longPreferencesKey("screen_off_ms_today")
        val KEY_CLAIMED_QUESTS = stringPreferencesKey("claimed_quests_today")
        val KEY_LAST_WIDGET_PAT = longPreferencesKey("last_widget_pat_ms")
        val KEY_WIDGET_CONFIGS_JSON = stringPreferencesKey("widget_configs_json")
    }
}
