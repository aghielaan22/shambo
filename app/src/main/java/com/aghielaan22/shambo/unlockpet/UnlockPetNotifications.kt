package com.aghielaan22.shambo.unlockpet

import android.Manifest
import android.app.NotificationChannel
import android.app.NotificationManager
import android.content.Context
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import com.aghielaan22.shambo.R

/**
 * Optional local-only notifications for Unlock Pet (off by default).
 * Respects runtime POST_NOTIFICATIONS permission on Android 13+.
 */
internal object UnlockPetNotifications {
    private const val CHANNEL_ID = "unlock_pet_reminders"
    private const val ID_GOAL_80 = 9001
    private const val ID_EVENING = 9002

    fun hasPermission(context: Context): Boolean {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) return true
        return ContextCompat.checkSelfPermission(
            context,
            Manifest.permission.POST_NOTIFICATIONS
        ) == PackageManager.PERMISSION_GRANTED
    }

    fun showGoal80Reminder(context: Context, petName: String, unlocksToday: Int, goal: Int): Boolean {
        if (!hasPermission(context)) return false
        ensureChannel(context)
        val remaining = (goal - unlocksToday).coerceAtLeast(0)
        val body = if (remaining > 0) {
            "$unlocksToday / $goal unlocks used — $remaining free left today."
        } else {
            "$unlocksToday / $goal unlocks used today."
        }
        return notify(context, ID_GOAL_80, "$petName · Almost at your goal", body)
    }

    fun showEveningSummary(
        context: Context,
        petName: String,
        health: Int,
        unlocksToday: Int,
        goal: Int,
        coins: Int
    ): Boolean {
        if (!hasPermission(context)) return false
        ensureChannel(context)
        val body = "Health $health/100 · $unlocksToday/$goal unlocks · $coins coins."
        return notify(context, ID_EVENING, "$petName · Evening summary", body)
    }

    private fun ensureChannel(context: Context) {
        val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager ?: return
        if (manager.getNotificationChannel(CHANNEL_ID) != null) return
        val channel = NotificationChannel(
            CHANNEL_ID,
            "Unlock Pet reminders",
            NotificationManager.IMPORTANCE_DEFAULT
        ).apply {
            description = "Optional 80% unlock goal reminder and evening summary."
        }
        manager.createNotificationChannel(channel)
    }

    private fun notify(context: Context, id: Int, title: String, text: String): Boolean {
        return try {
            val notification = NotificationCompat.Builder(context, CHANNEL_ID)
                .setSmallIcon(R.mipmap.ic_launcher)
                .setContentTitle(title)
                .setContentText(text)
                .setAutoCancel(true)
                .build()
            NotificationManagerCompat.from(context).notify(id, notification)
            true
        } catch (_: SecurityException) {
            false
        }
    }
}
