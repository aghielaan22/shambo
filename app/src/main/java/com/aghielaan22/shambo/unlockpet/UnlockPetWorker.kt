package com.aghielaan22.shambo.unlockpet

import android.content.Context
import androidx.work.CoroutineWorker
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import java.util.concurrent.TimeUnit

/**
 * Periodic WorkManager job that refreshes Unlock Pet every 15 minutes
 * (the minimum interval supported by Android PeriodicWorkRequest).
 * No network constraints are set because Unlock Pet runs fully offline.
 */
internal class UnlockPetWorker(
    context: Context,
    params: WorkerParameters
) : CoroutineWorker(context, params) {

    override suspend fun doWork(): Result {
        return try {
            PetRepository(applicationContext).refresh()
            Result.success()
        } catch (_: SecurityException) {
            // Usage Access may have been revoked; do not loop-retry.
            Result.success()
        } catch (_: Exception) {
            Result.retry()
        }
    }
}

internal object UnlockPetScheduler {
    private const val UNIQUE_WORK_NAME = "unlock_pet_refresh"
    private const val INTERVAL_MINUTES = 15L

    fun ensureScheduled(context: Context) {
        val request = PeriodicWorkRequestBuilder<UnlockPetWorker>(
            INTERVAL_MINUTES,
            TimeUnit.MINUTES
        ).build()

        WorkManager.getInstance(context.applicationContext).enqueueUniquePeriodicWork(
            UNIQUE_WORK_NAME,
            ExistingPeriodicWorkPolicy.KEEP,
            request
        )
    }
}
