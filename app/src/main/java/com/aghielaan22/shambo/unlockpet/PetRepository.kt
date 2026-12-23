package com.aghielaan22.shambo.unlockpet

import android.content.Context
import android.os.Build
import java.time.Instant
import java.time.ZoneId
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.withContext

/**
 * Coordinates [PetStore], [UsageEventsReader], [PetEngine], and widget updates.
 */
internal class PetRepository(context: Context) {
    private val appContext = context.applicationContext
    val store = PetStore(appContext)
    val usageReader = UsageEventsReader(appContext)

    val snapshot: Flow<PetSnapshot> = store.snapshot

    fun hasUsageAccess(): Boolean = usageReader.hasUsageAccess()

    /**
     * Pulls new UsageStatsManager events, advances [PetEngine], saves the updated state,
     * and refreshes the Glance home screen widget.
     */
    suspend fun refresh(
        nowMs: Long = System.currentTimeMillis(),
        zone: ZoneId = ZoneId.systemDefault()
    ): PetSnapshot = withContext(Dispatchers.IO) {
        val current = store.read()
        val hasAccess = usageReader.hasUsageAccess()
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

        val updatedState = PetEngine.evaluate(
            previous = current.state,
            events = events,
            nowMs = nowMs,
            settings = current.settings,
            zone = zone
        )
        store.saveState(updatedState)
        UnlockPetWidget.refreshAll(appContext)
        PetSnapshot(updatedState, current.settings)
    }

    suspend fun updateSettings(settings: PetSettings): PetSnapshot = withContext(Dispatchers.IO) {
        val clean = settings.sanitized()
        store.saveSettings(clean)
        val current = store.read()
        val nowMs = System.currentTimeMillis()
        val zone = ZoneId.systemDefault()
        val updatedState = current.state.copy(
            mood = PetEngine.moodFor(current.state.health, PetEngine.isAsleep(nowMs, clean, zone)),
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

    private companion object {
        const val OVERLAP_MS = 2_000L
        const val OVERLAP_LOOKBACK_MS = 24L * 60L * 60L * 1000L
    }
}
