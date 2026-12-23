package com.aghielaan22.shambo.unlockpet

import android.content.Context
import android.os.Build
import java.time.Instant
import java.time.ZoneId
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.withContext

/**
 * Coordinates [PetStore], [UsageEventsReader], [PetEngine], notifications, and widget updates.
 */
internal class PetRepository(context: Context) {
    private val appContext = context.applicationContext
    val store = PetStore(appContext)
    val usageReader = UsageEventsReader(appContext)

    val snapshot: Flow<PetSnapshot> = store.snapshot

    fun hasUsageAccess(): Boolean = usageReader.hasUsageAccess()

    /**
     * Pulls new UsageStatsManager events, advances [PetEngine], evaluates optional notifications,
     * saves the updated state, and refreshes the Glance home screen widget.
     */
    suspend fun refresh(
        nowMs: Long = System.currentTimeMillis(),
        zone: ZoneId = ZoneId.systemDefault()
    ): PetSnapshot = withContext(Dispatchers.IO) {
        val current = store.read()
        val hasAccess = usageReader.hasUsageAccess()
        if (!hasAccess) {
            // Do not credit phantom screen-off health or send reminders when Usage Access is revoked.
            return@withContext current
        }
        val startOfDayMs = Instant.ofEpochMilli(nowMs)
            .atZone(zone)
            .toLocalDate()
            .atStartOfDay(zone)
            .toInstant()
            .toEpochMilli()

        // Slight overlap (2s) ensures boundary events are never dropped; PetEngine deduplicates strictly.
        val queryStartMs = if (current.state.lastProcessedTimestampMs > 0L) {
            maxOf(startOfDayMs - OVERLAP_LOOKBACK_MS, current.state.lastProcessedTimestampMs - OVERLAP_MS)
        } else {
            startOfDayMs
        }

        val events = if (hasAccess && Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            usageReader.readEvents(queryStartMs, nowMs)
        } else {
            emptyList()
        }

        var updatedState = PetEngine.evaluate(
            previous = current.state,
            events = events,
            nowMs = nowMs,
            settings = current.settings,
            zone = zone
        )

        // Dispatch optional local notifications (off by default, respects sleep hours).
        if (PetEngine.shouldSendGoal80Notification(updatedState, current.settings, nowMs, zone)) {
            if (UnlockPetNotifications.showGoal80Reminder(
                    appContext,
                    current.settings.petName,
                    updatedState.unlocksToday,
                    current.settings.dailyUnlockGoal
                )
            ) {
                updatedState = updatedState.copy(lastGoal80NotifiedDay = updatedState.dayKey)
            }
        }
        if (PetEngine.shouldSendEveningNotification(updatedState, current.settings, nowMs, zone)) {
            if (UnlockPetNotifications.showEveningSummary(
                    appContext,
                    current.settings.petName,
                    updatedState.health,
                    updatedState.unlocksToday,
                    current.settings.dailyUnlockGoal,
                    updatedState.coins
                )
            ) {
                updatedState = updatedState.copy(lastEveningNotifiedDay = updatedState.dayKey)
            }
        }

        val visibleChanged =
            updatedState.health != current.state.health ||
            updatedState.unlocksToday != current.state.unlocksToday ||
            updatedState.mood != current.state.mood ||
            updatedState.coins != current.state.coins ||
            updatedState.dayKey != current.state.dayKey ||
            updatedState.focusEndMs != current.state.focusEndMs ||
            updatedState.bestStreak != current.state.bestStreak
        store.saveState(updatedState)
        if (visibleChanged) {
            UnlockPetWidget.refreshAll(appContext)
        }
        PetSnapshot(updatedState, current.settings)
    }

    suspend fun startFocus(minutes: Int, nowMs: Long = System.currentTimeMillis()): PetSnapshot =
        withContext(Dispatchers.IO) {
            val cleanMinutes = minutes.takeIf { it in PetState.FOCUS_DURATIONS_MIN } ?: 25
            val current = store.read()
            val updatedState = current.state.copy(
                focusStartMs = nowMs,
                focusEndMs = nowMs + cleanMinutes * 60_000L,
                focusDurationMin = cleanMinutes,
                mood = PetMood.ASLEEP,
                lastFocusOutcome = "",
                lastUpdatedMs = nowMs
            )
            store.saveState(updatedState)
            UnlockPetWidget.refreshAll(appContext)
            PetSnapshot(updatedState, current.settings)
        }

    suspend fun cancelFocus(nowMs: Long = System.currentTimeMillis()): PetSnapshot =
        withContext(Dispatchers.IO) {
            val current = store.read()
            val asleep = PetEngine.isAsleep(nowMs, current.settings, ZoneId.systemDefault())
            val updatedState = current.state.copy(
                focusStartMs = null,
                focusEndMs = null,
                focusDurationMin = 0,
                mood = PetEngine.moodFor(current.state.health, asleep),
                lastFocusOutcome = "cancelled",
                lastUpdatedMs = nowMs
            )
            store.saveState(updatedState)
            UnlockPetWidget.refreshAll(appContext)
            PetSnapshot(updatedState, current.settings)
        }

    suspend fun buyAccessory(accessory: PetAccessory): Boolean = withContext(Dispatchers.IO) {
        if (accessory.isMilestoneOnly) return@withContext false
        val current = store.read()
        if (current.state.isAccessoryOwned(accessory)) return@withContext true
        if (current.state.coins < accessory.priceCoins) return@withContext false
        val updatedState = current.state.copy(
            coins = current.state.coins - accessory.priceCoins,
            ownedAccessories = current.state.ownedAccessories + accessory
        )
        val updatedSettings = current.settings.copy(petAccessory = accessory)
        store.saveState(updatedState)
        store.saveSettings(updatedSettings)
        UnlockPetWidget.refreshAll(appContext)
        true
    }

    suspend fun buyScene(scene: PetScene): Boolean = withContext(Dispatchers.IO) {
        val current = store.read()
        if (current.state.isSceneOwned(scene)) return@withContext true
        if (current.state.coins < scene.priceCoins) return@withContext false
        val updatedState = current.state.copy(
            coins = current.state.coins - scene.priceCoins,
            ownedScenes = current.state.ownedScenes + scene
        )
        val updatedSettings = current.settings.copy(petScene = scene)
        store.saveState(updatedState)
        store.saveSettings(updatedSettings)
        UnlockPetWidget.refreshAll(appContext)
        true
    }

    suspend fun updateSettings(settings: PetSettings): PetSnapshot = withContext(Dispatchers.IO) {
        val clean = settings.sanitized()
        store.saveSettings(clean)
        val current = store.read()
        val nowMs = System.currentTimeMillis()
        val zone = ZoneId.systemDefault()
        val napping = current.state.focusEndMs?.let { nowMs < it } ?: false
        val updatedState = current.state.copy(
            mood = PetEngine.moodFor(current.state.health, PetEngine.isAsleep(nowMs, clean, zone) || napping),
            lastUpdatedMs = nowMs
        )
        store.saveState(updatedState)
        UnlockPetWidget.refreshAll(appContext)
        PetSnapshot(updatedState, clean)
    }

    suspend fun resetHealth(): PetSnapshot = withContext(Dispatchers.IO) {
        val nowMs = System.currentTimeMillis()
        val dayKey = Instant.ofEpochMilli(nowMs).atZone(ZoneId.systemDefault()).toLocalDate().toString()
        store.resetHealth(nowMs, dayKey)
        UnlockPetWidget.refreshAll(appContext)
        store.read()
    }


    suspend fun claimQuest(quest: DailyQuestId): PetSnapshot = withContext(Dispatchers.IO) {
        val current = store.read()
        val updated = PetEngine.claimDailyQuest(current.state, current.settings, quest)
        if (updated != current.state) {
            store.saveState(updated)
            UnlockPetWidget.refreshAll(appContext)
        }
        PetSnapshot(updated, current.settings)
    }

    suspend fun patFromWidget(): PetSnapshot = withContext(Dispatchers.IO) {
        val current = store.read()
        val updated = current.state.copy(lastWidgetPatMs = System.currentTimeMillis())
        store.saveState(updated)
        UnlockPetWidget.refreshAll(appContext)
        PetSnapshot(updated, current.settings)
    }

    suspend fun saveWidgetConfig(widgetId: Int, config: WidgetInstanceConfig) = withContext(Dispatchers.IO) {
        store.saveWidgetConfig(widgetId, config)
        UnlockPetWidget.refreshAll(appContext)
    }


    suspend fun suggestGoalFromLast7Days(
        nowMs: Long = System.currentTimeMillis(),
        zone: ZoneId = ZoneId.systemDefault()
    ): Int? = withContext(Dispatchers.IO) {
        if (!usageReader.hasUsageAccess() || Build.VERSION.SDK_INT < Build.VERSION_CODES.P) {
            return@withContext null
        }
        val sevenDaysAgo = nowMs - 7L * 24L * 60L * 60L * 1000L
        val events = usageReader.readEvents(sevenDaysAgo, nowMs)
        PetEngine.suggestGoalFromEvents(events, zone)
    }

    private companion object {
        const val OVERLAP_MS = 2_000L
        const val OVERLAP_LOOKBACK_MS = 24L * 60L * 60L * 1000L
    }
}
