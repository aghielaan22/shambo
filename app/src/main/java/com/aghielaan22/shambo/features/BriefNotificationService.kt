package com.aghielaan22.shambo.features

import android.app.Notification
import android.app.PendingIntent
import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

internal data class BriefNotification(
    val key: String,
    val packageName: String,
    val title: String,
    val target: PendingIntent?
)

class BriefNotificationService : NotificationListenerService() {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main.immediate)
    private var selectionJob: Job? = null
    private var selectedApps: Set<String> = emptySet()

    private fun refresh() {
        val active = try {
            if (selectedApps.isEmpty()) emptyArray() else activeNotifications.orEmpty()
        } catch (_: SecurityException) {
            emptyArray()
        }
        current.value = active
            .filter {
                it.packageName in selectedApps && !it.isOngoing &&
                    it.notification.flags and Notification.FLAG_GROUP_SUMMARY == 0
            }
            .sortedByDescending { it.postTime }
            .take(100)
            .map {
                BriefNotification(
                    key = it.key,
                    packageName = it.packageName,
                    title = it.notification.extras.getCharSequence(Notification.EXTRA_TITLE)?.toString().orEmpty().take(160),
                    target = it.notification.contentIntent
                )
            }
    }

    override fun onListenerConnected() {
        selectionJob?.cancel()
        selectionJob = scope.launch {
            val store = WorkspaceStore.get(this@BriefNotificationService)
            try {
                store.load()
                store.data.collect { data ->
                    val next = data?.notificationApps.orEmpty()
                    if (next != selectedApps) {
                        selectedApps = next
                        refresh()
                    }
                }
            } catch (error: CancellationException) {
                throw error
            } catch (_: Exception) {
                reset()
            }
        }
    }

    override fun onNotificationPosted(sbn: StatusBarNotification) {
        if (sbn.packageName in selectedApps) refresh()
    }

    override fun onNotificationRemoved(sbn: StatusBarNotification) {
        if (sbn.packageName in selectedApps) refresh()
    }

    override fun onListenerDisconnected() {
        selectionJob?.cancel()
        reset()
    }

    override fun onDestroy() {
        scope.cancel()
        reset()
        super.onDestroy()
    }

    private fun reset() {
        selectedApps = emptySet()
        current.value = emptyList()
    }

    companion object {
        private val current = MutableStateFlow<List<BriefNotification>>(emptyList())
        internal val notifications = current.asStateFlow()
    }
}
