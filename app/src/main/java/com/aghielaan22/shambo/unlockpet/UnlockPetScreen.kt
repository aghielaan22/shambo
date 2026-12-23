package com.aghielaan22.shambo.unlockpet

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.compose.LocalLifecycleOwner
import com.aghielaan22.shambo.features.Entry
import com.aghielaan22.shambo.ui.components.TerminalCard
import com.aghielaan22.shambo.ui.theme.TerminalPalette
import kotlinx.coroutines.launch

/**
 * Main Unlock Pet screen, styled to match SHAMBO's TerminalCard / TerminalPalette system.
 * Includes the Usage Access explanation card, pet status dashboard, and settings editor.
 */
@Composable
internal fun UnlockPetScreen(palette: TerminalPalette) {
    val context = LocalContext.current
    val repository = remember(context) { PetRepository(context) }
    val snapshot by repository.snapshot.collectAsState(
        initial = PetSnapshot(PetState(), PetSettings())
    )
    val scope = rememberCoroutineScope()
    val lifecycle = LocalLifecycleOwner.current.lifecycle

    var hasAccess by remember { mutableStateOf(repository.hasUsageAccess()) }
    var busy by remember { mutableStateOf(false) }
    var showSettings by rememberSaveable { mutableStateOf(false) }
    var confirmReset by rememberSaveable { mutableStateOf(false) }
    var notice by rememberSaveable { mutableStateOf<String?>(null) }

    // Ensure the 15-minute WorkManager job is scheduled whenever the screen is opened.
    LaunchedEffect(context) {
        UnlockPetScheduler.ensureScheduled(context)
        if (hasAccess) {
            repository.refresh()
        }
    }

    // Re-check Usage Access permission when the user returns from Android Settings.
    DisposableEffect(lifecycle, repository) {
        val observer = LifecycleEventObserver { _, event ->
            if (event == Lifecycle.Event.ON_RESUME) {
                val granted = repository.hasUsageAccess()
                hasAccess = granted
                if (granted) {
                    scope.launch { repository.refresh() }
                }
            }
        }
        lifecycle.addObserver(observer)
        onDispose { lifecycle.removeObserver(observer) }
    }

    if (!hasAccess) {
        UsageAccessExplanationCard(
            palette = palette,
            onOpenSettings = {
                val opened = runCatching {
                    context.startActivity(repository.usageReader.usageAccessSettingsIntent())
                }.isSuccess
                if (!opened) {
                    notice = "Open Usage access in Android Settings and allow SHAMBO."
                }
            },
            onRecheck = {
                hasAccess = repository.hasUsageAccess()
                if (hasAccess) {
                    scope.launch { repository.refresh() }
                }
            }
        )
        return
    }

    val state = snapshot.state
    val settings = snapshot.settings
    val healthFraction = (state.health / 100f).coerceIn(0f, 1f)
    val unlockProgress = "${state.unlocksToday} / ${settings.dailyUnlockGoal}"
    val goalDelta = settings.dailyUnlockGoal - state.unlocksToday
    val goalStatusLabel = when {
        goalDelta > 0 -> "Free unlocks left"
        goalDelta == 0 -> "Free unlocks left"
        else -> "Over goal"
    }
    val goalStatusValue = when {
        goalDelta >= 0 -> "$goalDelta"
        else -> "${-goalDelta}"
    }

    TerminalCard(title = settings.petName, palette = palette) {
        Column(
            modifier = Modifier.fillMaxWidth(),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            PetAvatar(
                mood = state.mood,
                accent = palette.primary,
                surface = palette.background
            )
            Text(
                text = "Mood · ${state.mood.label}",
                color = palette.primary,
                style = MaterialTheme.typography.titleMedium
            )
            Text(
                text = moodCaption(state.mood, settings.sleepStartHour, settings.sleepEndHour),
                color = palette.muted,
                style = MaterialTheme.typography.bodySmall
            )
        }

        MetricRow(label = "Health", value = "${state.health} / 100")
        LinearProgressIndicator(
            progress = { healthFraction },
            modifier = Modifier.fillMaxWidth()
        )

        MetricRow(label = "Unlocks today", value = unlockProgress)
        MetricRow(label = goalStatusLabel, value = goalStatusValue)

        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            OutlinedButton(onClick = { showSettings = !showSettings }) {
                Text(if (showSettings) "Hide settings" else "Settings")
            }
        }
        notice?.let { Text(it, color = palette.secondary) }
    }

    if (showSettings) {
        PetSettingsCard(
            settings = settings,
            palette = palette,
            busy = busy,
            onSave = { updated ->
                busy = true
                notice = null
                scope.launch {
                    try {
                        repository.updateSettings(updated)
                        notice = "Settings saved."
                    } finally {
                        busy = false
                    }
                }
            },
            onResetHealth = { confirmReset = true }
        )
    }

    if (confirmReset) {
        AlertDialog(
            onDismissRequest = { confirmReset = false },
            title = { Text("Reset ${settings.petName}'s health?") },
            text = { Text("Sets health back to ${PetState.INITIAL_HEALTH} and unlocks today to 0.") },
            confirmButton = {
                TextButton(onClick = {
                    confirmReset = false
                    scope.launch {
                        repository.resetHealth()
                        notice = "Health reset to ${PetState.INITIAL_HEALTH}."
                    }
                }) { Text("Reset") }
            },
            dismissButton = {
                TextButton(onClick = { confirmReset = false }) { Text("Cancel") }
            }
        )
    }
}

@Composable
private fun UsageAccessExplanationCard(
    palette: TerminalPalette,
    onOpenSettings: () -> Unit,
    onRecheck: () -> Unit
) {
    TerminalCard(title = "Usage Access needed", palette = palette) {
        Text(
            "Unlock Pet needs Android Usage Access so it can count phone unlocks and full " +
                "30-minute screen-off breaks using UsageStatsManager.",
            color = palette.text
        )
        Text(
            "It only reads KEYGUARD_HIDDEN, screen on, and screen off timestamps locally on " +
                "your device. Unlock Pet does not use an Accessibility Service and has no internet access.",
            color = palette.muted,
            style = MaterialTheme.typography.bodySmall
        )
        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Button(onClick = onOpenSettings) { Text("Grant Usage Access") }
            OutlinedButton(onClick = onRecheck) { Text("I've enabled it") }
        }
    }
}

@Composable
private fun PetSettingsCard(
    settings: PetSettings,
    palette: TerminalPalette,
    busy: Boolean,
    onSave: (PetSettings) -> Unit,
    onResetHealth: () -> Unit
) {
    var name by rememberSaveable(settings.petName) { mutableStateOf(settings.petName) }
    var goalText by rememberSaveable(settings.dailyUnlockGoal) { mutableStateOf(settings.dailyUnlockGoal.toString()) }
    var sleepStartText by rememberSaveable(settings.sleepStartHour) { mutableStateOf(settings.sleepStartHour.toString()) }
    var sleepEndText by rememberSaveable(settings.sleepEndHour) { mutableStateOf(settings.sleepEndHour.toString()) }

    val goal = goalText.toIntOrNull()?.takeIf { it in PetSettings.MIN_DAILY_GOAL..PetSettings.MAX_DAILY_GOAL }
    val sleepStart = sleepStartText.toIntOrNull()?.takeIf { it in 0..23 }
    val sleepEnd = sleepEndText.toIntOrNull()?.takeIf { it in 0..23 }
    val valid = goal != null && sleepStart != null && sleepEnd != null

    TerminalCard(title = "Pet settings", palette = palette) {
        Entry(name, "Pet name", palette) { name = it.take(PetSettings.MAX_PET_NAME_LENGTH) }
        Entry(goalText, "Daily unlock goal (1–500)", palette) {
            goalText = it.filter(Char::isDigit).take(3)
        }
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            Column(Modifier.weight(1f)) {
                Entry(sleepStartText, "Sleep start hour (0–23)", palette) {
                    sleepStartText = it.filter(Char::isDigit).take(2)
                }
            }
            Column(Modifier.weight(1f)) {
                Entry(sleepEndText, "Sleep end hour (0–23)", palette) {
                    sleepEndText = it.filter(Char::isDigit).take(2)
                }
            }
        }
        if (!valid) {
            Text(
                "Enter a goal from 1–500 and sleep hours from 0–23.",
                color = MaterialTheme.colorScheme.error,
                style = MaterialTheme.typography.bodySmall
            )
        }
        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Button(
                enabled = !busy && valid,
                onClick = {
                    if (goal != null && sleepStart != null && sleepEnd != null) {
                        onSave(
                            PetSettings(
                                petName = name,
                                dailyUnlockGoal = goal,
                                sleepStartHour = sleepStart,
                                sleepEndHour = sleepEnd
                            )
                        )
                    }
                }
            ) { Text("Save settings") }
            OutlinedButton(enabled = !busy, onClick = onResetHealth) {
                Text("Reset health")
            }
        }
    }
}

@Composable
private fun MetricRow(label: String, value: String) {
    Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
    ) {
        Text(label, style = MaterialTheme.typography.bodyMedium)
        Text(value, style = MaterialTheme.typography.titleSmall)
    }
}

private fun moodCaption(mood: PetMood, sleepStart: Int, sleepEnd: Int): String = when (mood) {
    PetMood.HAPPY -> "Feeling great — keep the screen-off breaks going."
    PetMood.OKAY -> "Doing okay — slow down on unlocks to cheer up."
    PetMood.SAD -> "Tired from too many unlocks. A 30-min break helps (+3)."
    PetMood.ASLEEP -> "Resting (${formatHour(sleepStart)}–${formatHour(sleepEnd)}). No health changes at night."
}

private fun formatHour(hour: Int): String = "${hour.coerceIn(0, 23).toString().padStart(2, '0')}:00"
