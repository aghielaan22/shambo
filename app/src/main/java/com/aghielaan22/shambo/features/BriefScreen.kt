package com.aghielaan22.shambo.features

import android.app.ActivityOptions
import android.content.Intent
import android.os.Build
import android.provider.Settings
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Row
import androidx.compose.material3.Button
import androidx.compose.material3.Checkbox
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import com.aghielaan22.shambo.apps.AppCatalog
import com.aghielaan22.shambo.ui.theme.TerminalPalette
import java.time.LocalDate
import kotlinx.coroutines.delay

@Composable
internal fun BriefScreen(
    data: WorkspaceData,
    controller: FeatureController,
    catalog: AppCatalog,
    palette: TerminalPalette
) {
    val context = LocalContext.current
    val notifications by BriefNotificationService.notifications.collectAsState()
    var chooseApps by remember { mutableStateOf(false) }
    var later by remember { mutableStateOf(false) }
    var now by remember(data.timerEndsAt) { mutableLongStateOf(System.currentTimeMillis()) }
    LaunchedEffect(data.timerEndsAt) {
        while (now < data.timerEndsAt) {
            delay(500)
            now = System.currentTimeMillis()
        }
    }

    data.active?.let { active ->
        Text("Next · ${active.next.ifBlank { active.name }}", color = palette.primary)
        OutlinedButton(onClick = { controller.show(FeaturePage.Workspaces()) }) { Text("Continue ${active.name}") }
    }
    val remaining = ((data.timerEndsAt - now).coerceAtLeast(0) + 999) / 1000
    if (data.timerEndsAt > 0L) {
        Text(if (remaining == 0L) "Focus timer finished" else {
            val seconds = (remaining % 60).toString().padStart(2, '0')
            "Focus timer · ${remaining / 60}:$seconds"
        })
        OutlinedButton(onClick = controller::clearTimer) {
            Text(if (remaining == 0L) "Clear timer" else "Stop timer")
        }
    } else {
        Button(onClick = { controller.startTimer(25) }) { Text("Start 25-minute timer") }
    }

    val today = LocalDate.now().toString()
    val due = data.items.filter { it.dueOn.isNotBlank() && it.dueOn <= today }.sortedBy { it.dueOn }
    if (due.isNotEmpty()) {
        Text("Due reminders", color = palette.primary)
        SavedItems(due, controller::openItem)
    }

    Text("Notifications", color = palette.primary)
    OutlinedButton(onClick = {
        try {
            context.startActivity(Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS))
        } catch (_: RuntimeException) {
            controller.notice("Open Notification access in Android settings.")
        }
    }) { Text("Manage Android notification access") }
    OutlinedButton(onClick = { chooseApps = !chooseApps }) {
        Text(if (chooseApps) "Done choosing apps" else "Choose apps")
    }
    val apps = (catalog as? AppCatalog.Ready)?.apps.orEmpty().distinctBy { it.packageName }
    if (chooseApps) {
        apps.forEach { app ->
            Row(verticalAlignment = Alignment.CenterVertically) {
                Checkbox(
                    checked = app.packageName in data.notificationApps,
                    onCheckedChange = { controller.toggleNotificationApp(app.packageName) }
                )
                Text(app.label)
            }
        }
    }
    OutlinedButton(onClick = { later = !later }) {
        Text(if (later) "Show current updates" else "Show later")
    }

    val visible = notifications.filter {
        it.packageName in data.notificationApps && (it.key in data.later) == later
    }
    if (visible.isEmpty()) Text(if (later) "No deferred updates." else "No active updates from selected apps.")
    visible.forEach { entry ->
        val appName = apps.firstOrNull { it.packageName == entry.packageName }?.label ?: entry.packageName
        Text("$appName · ${entry.title.ifBlank { "Update" }}")
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            entry.target?.let { target ->
                OutlinedButton(onClick = {
                    try {
                        if (Build.VERSION.SDK_INT >= 34) {
                            @Suppress("DEPRECATION")
                            val mode = if (Build.VERSION.SDK_INT >= 36) {
                                ActivityOptions.MODE_BACKGROUND_ACTIVITY_START_ALLOW_IF_VISIBLE
                            } else {
                                ActivityOptions.MODE_BACKGROUND_ACTIVITY_START_ALLOWED
                            }
                            val options = ActivityOptions.makeBasic().setPendingIntentBackgroundActivityStartMode(mode)
                            target.send(options.toBundle())
                        } else {
                            target.send()
                        }
                    } catch (_: Exception) {
                        controller.notice("This notification can no longer be opened.")
                    }
                }) { Text("Open") }
            }
            OutlinedButton(onClick = { controller.toggleLater(entry.key) }) {
                Text(if (later) "Move back" else "Later")
            }
        }
    }
}
