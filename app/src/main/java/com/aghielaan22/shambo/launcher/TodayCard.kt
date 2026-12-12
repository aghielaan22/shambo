package com.aghielaan22.shambo.launcher

import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.produceState
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.compose.LocalLifecycleOwner
import androidx.lifecycle.repeatOnLifecycle
import com.aghielaan22.shambo.features.FeatureController
import com.aghielaan22.shambo.features.WorkspaceData
import com.aghielaan22.shambo.features.todayReminders
import com.aghielaan22.shambo.ui.components.TerminalCard
import com.aghielaan22.shambo.ui.theme.TerminalPalette
import java.time.Instant
import java.time.ZoneId
import kotlinx.coroutines.delay

@Composable
internal fun TodayCard(
    palette: TerminalPalette,
    data: WorkspaceData,
    controller: FeatureController,
    onCommand: (String) -> Unit
) {
    val lifecycle = LocalLifecycleOwner.current.lifecycle
    val timerEndsAt = data.timerEndsAt
    val now by produceState(System.currentTimeMillis(), lifecycle, timerEndsAt) {
        lifecycle.repeatOnLifecycle(Lifecycle.State.STARTED) {
            while (true) {
                value = System.currentTimeMillis()
                val untilTimerEnds = timerEndsAt - value
                delay(if (untilTimerEnds > 0) minOf(1_000L, untilTimerEnds) else 60_000L)
            }
        }
    }
    val today = Instant.ofEpochMilli(now).atZone(ZoneId.systemDefault()).toLocalDate()
    val due = remember(data.items, data.activeId, today) { data.todayReminders(today) }
    val active = data.active
    if (active == null && due.isEmpty() && timerEndsAt <= 0L) return

    TerminalCard("Today", palette) {
        active?.let { workspace ->
            Text(workspace.name, style = MaterialTheme.typography.titleMedium)
            if (workspace.next.isNotBlank()) Text(workspace.next)
            val next = data.items.firstOrNull { it.id == workspace.nextItemId && it.workspaceId == workspace.id }
            OutlinedButton(onClick = {
                if (next != null) controller.openHomeItem(next.id) else onCommand("resume")
            }) { Text(if (next != null) "Open next item" else "Resume workspace") }
        }

        if (timerEndsAt > 0L) {
            val remaining = (timerEndsAt - now).coerceAtLeast(0L).let { it / 1000 + if (it % 1000 > 0) 1 else 0 }
            val seconds = (remaining % 60).toString().padStart(2, '0')
            val label = if (remaining > 0L) "Focus timer · ${remaining / 60}:$seconds" else "Focus timer finished"
            TextButton(onClick = { onCommand("brief") }) { Text(label) }
        }

        if (due.isNotEmpty()) {
            Text("Due reminders", style = MaterialTheme.typography.titleSmall)
            due.take(3).forEach { item ->
                OutlinedButton(
                    onClick = { controller.openHomeItem(item.id) },
                    modifier = Modifier.fillMaxWidth()
                ) { Text(item.title) }
            }
            if (due.size > 3) {
                TextButton(onClick = { onCommand("brief") }) { Text("See all due reminders") }
            }
        }
    }
}
