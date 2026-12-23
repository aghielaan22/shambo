package com.aghielaan22.shambo.unlockpet

import android.Manifest
import android.os.Build
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.snap
import androidx.compose.animation.core.tween
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Slider
import androidx.compose.material3.SliderDefaults
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.compose.LocalLifecycleOwner
import com.aghielaan22.shambo.appearance.glassSurface
import com.aghielaan22.shambo.features.Entry
import com.aghielaan22.shambo.ui.components.GlassAlertDialog
import com.aghielaan22.shambo.ui.components.TerminalCard
import com.aghielaan22.shambo.ui.components.glassButtonColors
import com.aghielaan22.shambo.ui.components.glassOutlinedButtonBorder
import com.aghielaan22.shambo.ui.components.glassOutlinedButtonColors
import com.aghielaan22.shambo.ui.theme.TerminalPalette
import java.time.Instant
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import java.time.format.FormatStyle
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

/**
 * Main Unlock Pet screen using SHAMBO's glassSurface / TerminalCard / TerminalPalette system.
 */
@Composable
internal fun UnlockPetScreen(palette: TerminalPalette) {
    val context = LocalContext.current
    val repository = remember(context) { PetRepository(context) }
    val loadedSnapshot by repository.snapshot.collectAsState(initial = null)
    val snapshot = loadedSnapshot ?: run {
        TerminalCard(title = "Unlock Pet", palette = palette) {
            Text("Loading your pet...", color = palette.muted, style = MaterialTheme.typography.bodySmall)
        }
        return
    }
    val scope = rememberCoroutineScope()
    val haptics = LocalHapticFeedback.current
    val lifecycle = LocalLifecycleOwner.current.lifecycle
    val animationsEnabled = rememberAnimationsEnabled()

    var hasAccess by remember { mutableStateOf(repository.hasUsageAccess()) }
    var busy by remember { mutableStateOf(false) }
    var showSettings by rememberSaveable { mutableStateOf(false) }
    var showRules by rememberSaveable { mutableStateOf(false) }
    var showShop by rememberSaveable { mutableStateOf(false) }
    var confirmReset by rememberSaveable { mutableStateOf(false) }
    var speechIndex by rememberSaveable { mutableIntStateOf(0) }
    var notice by rememberSaveable { mutableStateOf<String?>(null) }

    LaunchedEffect(notice) {
        if (notice != null && (notice!!.startsWith("Settings saved") || notice!!.startsWith("Quest claimed") || notice!!.startsWith("Bought ") || notice!!.contains("streak"))) {
            delay(3_000L)
            notice = null
        }
    }

    LaunchedEffect(context) {
        UnlockPetScheduler.ensureScheduled(context)
        if (hasAccess) {
            repository.refresh()
        }
    }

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

    // First-run setup (existing users automatically skip this)
    if (!snapshot.settings.setupCompleted) {
        UnlockPetFirstRunCard(
            hasUsageAccess = hasAccess,
            initialSettings = snapshot.settings,
            palette = palette,
            repository = repository,
            onGrantPermission = {
                runCatching {
                    context.startActivity(repository.usageReader.usageAccessSettingsIntent())
                }
            },
            onComplete = { updated ->
                scope.launch {
                    repository.updateSettings(updated)
                    if (hasAccess) repository.refresh()
                }
            }
        )
        return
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
    val targetMoodColor = Color(moodColorHex(state.mood))
    val targetPetColor = Color(resolvePetColorArgb(settings.petColor, state.mood))
    val animatedMoodColor by animateColorAsState(
        targetValue = targetMoodColor,
        animationSpec = if (animationsEnabled) tween(durationMillis = 400) else snap(),
        label = "pet_mood_color"
    )
    val animatedPetColor by animateColorAsState(
        targetValue = targetPetColor,
        animationSpec = if (animationsEnabled) tween(durationMillis = 400) else snap(),
        label = "pet_body_color"
    )
    val healthFraction = (state.health / 100f).coerceIn(0f, 1f)
    val animatedHealthProgress by animateFloatAsState(
        targetValue = healthFraction,
        animationSpec = if (animationsEnabled) tween(durationMillis = 450) else snap(),
        label = "pet_health_progress"
    )
    val goalDelta = settings.dailyUnlockGoal - state.unlocksToday
    val unlockLine = if (goalDelta >= 0) {
        "${state.unlocksToday} / ${settings.dailyUnlockGoal} · $goalDelta free left"
    } else {
        "${state.unlocksToday} / ${settings.dailyUnlockGoal} · ${-goalDelta} over goal"
    }
    val effectiveAccessory = if (settings.petAccessory == PetAccessory.CROWN && !state.crownUnlocked) {
        PetAccessory.NONE
    } else {
        settings.petAccessory
    }

    val speechLines = remember(state.mood, goalDelta) {
        petSpeechLines(state.mood, goalDelta)
    }
    var reactionText by remember { mutableStateOf<String?>(null) }
    val speechLine = reactionText ?: speechLines[speechIndex % speechLines.size]
    val nextSpeech = {
        reactionText = null
        speechIndex = (speechIndex + 1) % speechLines.size
    }

    if (showShop) {
        UnlockPetShopScreen(
            state = state,
            settings = settings,
            palette = palette,
            onBack = { showShop = false },
            onEquipAccessory = { acc ->
                scope.launch {
                    repository.updateSettings(settings.copy(petAccessory = acc))
                    notice = "${acc.label} equipped."
                }
            },
            onBuyAccessory = { acc ->
                scope.launch {
                    if (repository.buyAccessory(acc)) notice = "Bought ${acc.label}!"
                    else notice = "Not enough coins."
                }
            },
            onEquipScene = { sc ->
                scope.launch {
                    repository.updateSettings(settings.copy(petScene = sc))
                    notice = "${sc.label} equipped."
                }
            },
            onBuyScene = { sc ->
                scope.launch {
                    if (repository.buyScene(sc)) notice = "Bought ${sc.label}!"
                    else notice = "Not enough coins."
                }
            }
        )
        return
    }

    // 1. Pet card
    TerminalCard(title = settings.petName, palette = palette) {
        Column(
            modifier = Modifier.fillMaxWidth(),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            PetAvatar(
                mood = state.mood,
                accent = animatedPetColor,
                surface = palette.background,
                style = settings.petStyle,
                species = settings.pixelSpecies,
                accessory = effectiveAccessory,
                scene = settings.petScene,
                useNaturalPalette = settings.petColor == PetColorOption.NATURAL,
                hapticsEnabled = settings.hapticsEnabled,
                interactive = true,
                animationsEnabled = animationsEnabled,
                onGesture = { gesture, isFavorite, isFatigued ->
                    reactionText = when {
                        isFatigued -> "*yawn* That was fun! Let's take a little break."
                        state.mood == PetMood.ASLEEP -> "*zzz* ...mmph, sleepy."
                        state.mood == PetMood.SAD -> when (gesture) {
                            PetGesture.CUDDLE -> "...thanks for the gentle hug."
                            PetGesture.PAT -> "*soft sigh* That feels a little better."
                            else -> "Feeling a bit low right now..."
                        }
                        isFavorite -> "${gesture.label}! That's my favorite!"
                        else -> when (gesture) {
                            PetGesture.PAT -> "*purrs softly* Happy eyes!"
                            PetGesture.SCRATCH -> "Ooh, right there! *kick kick*"
                            PetGesture.TICKLE -> "Hehe, that tickles!"
                            PetGesture.CUDDLE -> "Warm cuddle received."
                            PetGesture.JUMP -> "Boing! Nice jump!"
                            PetGesture.HIGH_FIVE -> "High five!"
                        }
                    }
                }
            )
            Text(
                text = "Mood · ${state.mood.label}",
                color = animatedMoodColor,
                style = MaterialTheme.typography.titleMedium
            )
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .glassSurface(palette, minimumOpacity = 0.28f, elevationMultiplier = 0.15f)
                    .clickable(onClick = nextSpeech)
                    .padding(horizontal = 12.dp, vertical = 8.dp),
                contentAlignment = Alignment.Center
            ) {
                Text(
                    text = "\"$speechLine\"",
                    color = palette.text,
                    style = MaterialTheme.typography.bodySmall,
                    textAlign = TextAlign.Center
                )
            }
            Text(
                text = "Pat head · Rub to scratch · Tap belly · Hold · Swipe up · Double-tap",
                color = palette.muted,
                style = MaterialTheme.typography.labelSmall,
                textAlign = TextAlign.Center
            )
            OutlinedButton(onClick = { showShop = true }) {
                Text("Open Shop · ${formatCount(state.coins, "coin")}", color = palette.primary)
            }
        }

        MetricRow(label = "Health", value = "${state.health} / 100")
        LinearProgressIndicator(
            progress = { animatedHealthProgress },
            modifier = Modifier.fillMaxWidth(),
            color = animatedMoodColor,
            trackColor = palette.muted.copy(alpha = 0.25f)
        )
        MetricRow(label = "Unlocks today", value = unlockLine)
        MetricRow(label = "Coins", value = "${state.coins}")

        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            OutlinedButton(
                onClick = { showSettings = !showSettings },
                colors = glassOutlinedButtonColors(palette),
                border = glassOutlinedButtonBorder(palette)
            ) {
                Text(if (showSettings) "Hide settings" else "Settings")
            }
        }
        notice?.let { Text(it, color = palette.secondary, style = MaterialTheme.typography.bodySmall) }
    }

    // 2. Settings & Reward shop directly below the pet card
    if (showSettings) {
        PetSettingsCard(
            settings = settings,
            state = state,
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
            onBuyAccessory = { acc ->
                scope.launch {
                    val ok = repository.buyAccessory(acc)
                    notice = if (ok) "${acc.label} unlocked!" else "Not enough coins."
                }
            },
            onBuyScene = { scene ->
                scope.launch {
                    val ok = repository.buyScene(scene)
                    notice = if (ok) "${scene.label} unlocked!" else "Not enough coins."
                }
            },
            onResetHealth = { confirmReset = true }
        )
    }

    // 3. Focus mode card
    FocusModeCard(
        state = state,
        palette = palette,
        onStart = { minutes ->
            scope.launch {
                repository.startFocus(minutes)
                notice = "Focus started ($minutes min). Pet is napping."
            }
        },
        onCancel = {
            scope.launch {
                repository.cancelFocus()
                notice = "Focus session cancelled."
            }
        }
    )

    // Daily quests (once per day, zero extra phone opens required)
    DailyQuestsCard(
        state = state,
        settings = settings,
        palette = palette,
        onClaim = { quest ->
            scope.launch {
                repository.claimQuest(quest)
                if (settings.hapticsEnabled) haptics.performHapticFeedback(HapticFeedbackType.LongPress)
                notice = "Quest claimed! +${formatCount(quest.rewardCoins, "coin")}"
            }
        }
    )

    // Widget studio (per-instance configuration + live preview)
    UnlockPetWidgetStudioCard(
        state = state,
        settings = settings,
        palette = palette,
        repo = repository,
        store = repository.store
    )

    // 4. Streaks & 7-day bar chart
    StreaksCard(state = state, palette = palette)

    // 5. Tap-to-expand "How it works" card (plain friendly wording)
    HowItWorksCard(
        expanded = showRules,
        settings = settings,
        palette = palette,
        animationsEnabled = animationsEnabled,
        onToggle = { showRules = !showRules }
    )

    if (confirmReset) {
        GlassAlertDialog(
            palette = palette,
            title = "Reset ${settings.petName}'s health?",
            onDismissRequest = { confirmReset = false },
            confirmButton = {
                TextButton(onClick = {
                    confirmReset = false
                    scope.launch {
                        repository.resetHealth()
                        notice = "Health reset to ${PetState.INITIAL_HEALTH}."
                    }
                }) { Text("Reset", color = palette.primary) }
            },
            dismissButton = {
                TextButton(onClick = { confirmReset = false }) { Text("Cancel", color = palette.muted) }
            }
        ) {
            Text(
                "Sets health back to ${PetState.INITIAL_HEALTH} and unlocks today to 0.",
                color = palette.text,
                style = MaterialTheme.typography.bodyMedium
            )
        }
    }
}

@Composable
private fun FocusModeCard(
    state: PetState,
    palette: TerminalPalette,
    onStart: (Int) -> Unit,
    onCancel: () -> Unit
) {
    TerminalCard(title = "Focus mode", palette = palette) {
        val endMs = state.focusEndMs
        if (state.isFocusing && endMs != null) {
            val endLabel = remember(endMs) {
                Instant.ofEpochMilli(endMs)
                    .atZone(ZoneId.systemDefault())
                    .format(DateTimeFormatter.ofLocalizedTime(FormatStyle.SHORT))
            }
            Text(
                "Pet is napping until $endLabel (+${PetEngine.coinsForFocusMinutes(state.focusDurationMin)} coins if you stay locked).",
                color = palette.text,
                style = MaterialTheme.typography.bodySmall
            )
            Text(
                "Unlocking early cancels the nap with no extra health penalty.",
                color = palette.muted,
                style = MaterialTheme.typography.bodySmall
            )
            OutlinedButton(
                onClick = onCancel,
                colors = glassOutlinedButtonColors(palette),
                border = glassOutlinedButtonBorder(palette)
            ) { Text("Cancel focus") }
        } else {
            Text(
                "Start a quiet nap — earn 1 coin every 5 minutes you stay off your phone.",
                color = palette.text,
                style = MaterialTheme.typography.bodySmall
            )
            FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                PetState.FOCUS_DURATIONS_MIN.forEach { minutes ->
                    val reward = PetEngine.coinsForFocusMinutes(minutes)
                    OutlinedButton(
                        onClick = { onStart(minutes) },
                        colors = glassOutlinedButtonColors(palette),
                        border = glassOutlinedButtonBorder(palette)
                    ) { Text("${minutes}m (+${reward}c)") }
                }
            }
            when {
                state.lastFocusOutcome.startsWith("completed:") -> {
                    val reward = state.lastFocusOutcome.substringAfter(":")
                    Text(
                        "Last focus completed ($reward coins).",
                        color = Color(0xFF8EF086),
                        style = MaterialTheme.typography.bodySmall
                    )
                }
                state.lastFocusOutcome == "cancelled" -> {
                    Text(
                        "Last focus was cancelled by an unlock.",
                        color = palette.muted,
                        style = MaterialTheme.typography.bodySmall
                    )
                }
            }
        }
    }
}

@Composable
private fun StreaksCard(state: PetState, palette: TerminalPalette) {
    val current = PetEngine.currentStreak(state.history)
    val best = state.bestStreak
    val lastSeven = PetEngine.paddedSevenDayRecords(state.history, state.dayKey)

    TerminalCard(title = "Streaks · Last 7 days", palette = palette) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            Column {
                Text("Current streak", color = palette.muted, style = MaterialTheme.typography.labelSmall)
                Text(formatCount(current, "day"), color = palette.primary, style = MaterialTheme.typography.titleMedium)
            }
            Column(horizontalAlignment = Alignment.End) {
                Text("Best streak", color = palette.muted, style = MaterialTheme.typography.labelSmall)
                Text(
                    if (state.crownUnlocked) "Best: ${formatCount(best, "day")} · Crown unlocked"
                    else "Best: ${formatCount(best, "day")} ($best/7 for Crown)",
                    color = if (state.crownUnlocked) Color(0xFFFFD54F) else palette.text,
                    style = MaterialTheme.typography.titleMedium
                )
            }
        }

        val maxVal = lastSeven.filterNotNull().maxOfOrNull { maxOf(it.unlocks, it.goal, 1) }?.toFloat() ?: 1f
        Canvas(
            modifier = Modifier
                .fillMaxWidth()
                .height(84.dp)
        ) {
            val count = 7
            val gap = 8.dp.toPx()
            val barW = ((size.width - gap * (count - 1)) / count).coerceAtLeast(10f)
            lastSeven.forEachIndexed { idx, rec ->
                val x = idx * (barW + gap)
                drawRoundRect(
                    color = palette.muted.copy(alpha = 0.14f),
                    topLeft = Offset(x, 0f),
                    size = Size(barW, size.height),
                    cornerRadius = CornerRadius(6.dp.toPx())
                )
                if (rec != null) {
                    val goalY = size.height * (1f - (rec.goal / maxVal).coerceIn(0f, 1f))
                    val barH = size.height * (rec.unlocks / maxVal).coerceIn(0.06f, 1f)
                    val barColor = if (rec.withinGoal) Color(0xFF8EF086) else Color(0xFFFF7A7A)
                    drawRoundRect(
                        color = barColor,
                        topLeft = Offset(x, size.height - barH),
                        size = Size(barW, barH),
                        cornerRadius = CornerRadius(6.dp.toPx())
                    )
                    drawLine(
                        color = palette.text.copy(alpha = 0.45f),
                        start = Offset(x, goalY),
                        end = Offset(x + barW, goalY),
                        strokeWidth = 2f
                    )
                }
            }
        }
    }
}

@Composable
private fun DailyQuestsCard(
    state: PetState,
    settings: PetSettings,
    palette: TerminalPalette,
    onClaim: (DailyQuestId) -> Unit
) {
    TerminalCard(title = "Daily quests", palette = palette) {
        Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
            DailyQuestId.entries.forEach { quest ->
                val complete = PetEngine.isQuestComplete(state, settings, quest)
                val claimed = quest in state.claimedQuestsToday
                val subtitle = when (quest) {
                    DailyQuestId.COMPLETE_FOCUS -> if (complete) "Done today" else "Complete any focus session"
                    DailyQuestId.STAY_UNDER_GOAL -> "${state.unlocksToday}/${settings.dailyUnlockGoal} unlocks"
                    DailyQuestId.SCREEN_OFF_30 -> "${(state.screenOffMsToday / 60_000L).coerceAtMost(30)}/30 min screen off"
                }
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .glassSurface(palette, minimumOpacity = 0.22f, elevationMultiplier = 0.1f)
                        .padding(horizontal = 10.dp, vertical = 8.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(quest.title, color = palette.text, style = MaterialTheme.typography.bodySmall)
                        Text("$subtitle · +${formatCount(quest.rewardCoins, "coin")}", color = palette.muted, style = MaterialTheme.typography.labelSmall)
                    }
                    when {
                        claimed -> Text("Claimed", color = palette.primary, style = MaterialTheme.typography.labelSmall)
                        complete -> Button(onClick = { onClaim(quest) }) {
                            Text("Claim", style = MaterialTheme.typography.labelSmall)
                        }
                        else -> Text("In progress", color = palette.muted, style = MaterialTheme.typography.labelSmall)
                    }
                }
            }
        }
    }
}

@Composable
private fun HowItWorksCard(
    expanded: Boolean,
    settings: PetSettings,
    palette: TerminalPalette,
    animationsEnabled: Boolean,
    onToggle: () -> Unit
) {
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .glassSurface(palette, elevationMultiplier = .55f)
            .clickable(onClick = onToggle)
            .padding(14.dp),
        verticalArrangement = Arrangement.spacedBy(8.dp)
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Text(
                text = "How it works",
                color = palette.primary,
                style = MaterialTheme.typography.titleMedium
            )
            Text(
                text = if (expanded) "Hide" else "Tap to read",
                color = palette.muted,
                style = MaterialTheme.typography.labelSmall
            )
        }

        val content: @Composable () -> Unit = {
            Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                Text(
                    "Your pet's health runs from 0 to 100 and starts at ${PetState.INITIAL_HEALTH}.",
                    color = palette.text,
                    style = MaterialTheme.typography.bodySmall
                )
                Text(
                    "Unlocking up to your daily goal (${settings.dailyUnlockGoal}) is free. " +
                        "Each extra unlock after that lowers health by ${PetEngine.UNLOCK_OVER_GOAL_PENALTY}.",
                    color = palette.text,
                    style = MaterialTheme.typography.bodySmall
                )
                Text(
                    "Every full 30 minutes with your screen off restores +${PetEngine.SCREEN_OFF_BONUS} health, " +
                        "up to +${PetEngine.MAX_SCREEN_OFF_GAIN_PER_DAY} a day.",
                    color = palette.text,
                    style = MaterialTheme.typography.bodySmall
                )
                Text(
                    "Focus mode gives 1 coin every 5 minutes you stay locked. Spend coins on accessories and scenes.",
                    color = palette.text,
                    style = MaterialTheme.typography.bodySmall
                )
                Text(
                    "Stay within your goal for 7 days to unlock the Crown permanently. Everything stays on your phone.",
                    color = palette.muted,
                    style = MaterialTheme.typography.bodySmall
                )
            }
        }

        if (animationsEnabled) {
            AnimatedVisibility(visible = expanded) { content() }
        } else if (expanded) {
            content()
        }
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
            "Unlock Pet needs Android Usage Access so it can count phone unlocks and 30-minute screen-off breaks.",
            color = palette.text
        )
        Text(
            "Everything stays on your device — no internet and no Accessibility Service needed.",
            color = palette.muted,
            style = MaterialTheme.typography.bodySmall
        )
        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Button(onClick = onOpenSettings, colors = glassButtonColors(palette)) {
                Text("Grant Usage Access")
            }
            OutlinedButton(
                onClick = onRecheck,
                colors = glassOutlinedButtonColors(palette),
                border = glassOutlinedButtonBorder(palette)
            ) { Text("I've enabled it") }
        }
    }
}

@Composable
private fun PetSettingsCard(
    settings: PetSettings,
    state: PetState,
    palette: TerminalPalette,
    busy: Boolean,
    onSave: (PetSettings) -> Unit,
    onBuyAccessory: (PetAccessory) -> Unit,
    onBuyScene: (PetScene) -> Unit,
    onResetHealth: () -> Unit
) {
    val context = LocalContext.current
    var name by rememberSaveable(settings.petName) { mutableStateOf(settings.petName) }
    var goalText by rememberSaveable(settings.dailyUnlockGoal) { mutableStateOf(settings.dailyUnlockGoal.toString()) }
    var sleepStart by rememberSaveable(settings.sleepStartHour) { mutableIntStateOf(settings.sleepStartHour) }
    var sleepEnd by rememberSaveable(settings.sleepEndHour) { mutableIntStateOf(settings.sleepEndHour) }
    var selectedStyleName by rememberSaveable(settings.petStyle.name) { mutableStateOf(settings.petStyle.name) }
    var selectedSpeciesName by rememberSaveable(settings.pixelSpecies.name) { mutableStateOf(settings.pixelSpecies.name) }
    var selectedColorName by rememberSaveable(settings.petColor.name) { mutableStateOf(settings.petColor.name) }
    var selectedAccessoryName by rememberSaveable(settings.petAccessory.name) { mutableStateOf(settings.petAccessory.name) }
    var selectedSceneName by rememberSaveable(settings.petScene.name) { mutableStateOf(settings.petScene.name) }
    var widgetOpacity by rememberSaveable(settings.widgetOpacity) { mutableFloatStateOf(settings.widgetOpacity) }
    var notify80 by rememberSaveable(settings.notifyAt80Percent) { mutableStateOf(settings.notifyAt80Percent) }
    var notifyEvening by rememberSaveable(settings.notifyEveningSummary) { mutableStateOf(settings.notifyEveningSummary) }
    var hapticsEnabled by rememberSaveable(settings.hapticsEnabled) { mutableStateOf(settings.hapticsEnabled) }
    var pickingStart by rememberSaveable { mutableStateOf(false) }
    var pickingEnd by rememberSaveable { mutableStateOf(false) }

    val notifLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.RequestPermission()
    ) { /* Permission result handled cleanly on next refresh. */ }

    val requestNotifIfNeeded = {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
            !UnlockPetNotifications.hasPermission(context)
        ) {
            notifLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
        }
    }

    val selectedStyle = PetStyle.entries.firstOrNull { it.name == selectedStyleName } ?: PetStyle.CLASSIC
    val selectedSpecies = PixelSpecies.entries.firstOrNull { it.name == selectedSpeciesName } ?: PixelSpecies.CAT
    val selectedColor = PetColorOption.entries.firstOrNull { it.name == selectedColorName } ?: PetColorOption.THEME
    val selectedAccessory = PetAccessory.entries.firstOrNull { it.name == selectedAccessoryName } ?: PetAccessory.NONE
    val selectedScene = PetScene.entries.firstOrNull { it.name == selectedSceneName } ?: PetScene.NONE

    val previewAccent = Color(resolvePetColorArgb(selectedColor, state.mood))
    val previewAccessory = if (selectedAccessory == PetAccessory.CROWN && !state.crownUnlocked) {
        PetAccessory.NONE
    } else {
        selectedAccessory
    }

    val goal = goalText.toIntOrNull()?.takeIf { it in PetSettings.MIN_DAILY_GOAL..PetSettings.MAX_DAILY_GOAL }
    val valid = goal != null

    TerminalCard(title = "Pet settings & shop", palette = palette) {
        // Live preview
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .glassSurface(palette, minimumOpacity = 0.28f, elevationMultiplier = 0.15f)
                .padding(vertical = 10.dp),
            contentAlignment = Alignment.Center
        ) {
            PetAvatar(
                mood = state.mood,
                accent = previewAccent,
                surface = palette.background,
                size = 96.dp,
                style = selectedStyle,
                species = selectedSpecies,
                accessory = previewAccessory,
                scene = selectedScene,
                useNaturalPalette = selectedColor == PetColorOption.NATURAL,
                animationsEnabled = false
            )
        }

        Entry(name, "Pet name", palette) { name = it.take(PetSettings.MAX_PET_NAME_LENGTH) }
        Entry(goalText, "Daily unlock goal (1–500)", palette) {
            goalText = it.filter(Char::isDigit).take(3)
        }

        // Pet style
        Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
            Text("Pet style", color = palette.muted, style = MaterialTheme.typography.labelSmall)
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                PetStyle.entries.forEach { style ->
                    val selected = style == selectedStyle
                    if (selected) {
                        Button(
                            onClick = { selectedStyleName = style.name },
                            modifier = Modifier.weight(1f),
                            colors = glassButtonColors(palette)
                        ) { Text(style.label) }
                    } else {
                        OutlinedButton(
                            onClick = { selectedStyleName = style.name },
                            modifier = Modifier.weight(1f),
                            colors = glassOutlinedButtonColors(palette),
                            border = glassOutlinedButtonBorder(palette)
                        ) { Text(style.label) }
                    }
                }
            }
        }

        if (selectedStyle == PetStyle.PIXEL) {
            Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                Text("Pixel pet", color = palette.muted, style = MaterialTheme.typography.labelSmall)
                FlowRow(
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                    verticalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    PixelSpecies.entries.forEach { species ->
                        val selected = species == selectedSpecies
                        val borderColor = if (selected) palette.primary else palette.line
                        Column(
                            modifier = Modifier
                                .clip(RoundedCornerShape(10.dp))
                                .background(if (selected) palette.primary.copy(alpha = 0.14f) else Color.Transparent)
                                .border(if (selected) 2.dp else 1.dp, borderColor, RoundedCornerShape(10.dp))
                                .clickable { selectedSpeciesName = species.name }
                                .padding(horizontal = 8.dp, vertical = 6.dp),
                            horizontalAlignment = Alignment.CenterHorizontally
                        ) {
                            PetAvatar(
                                mood = PetMood.HAPPY,
                                accent = previewAccent,
                                surface = palette.background,
                                size = 44.dp,
                                style = PetStyle.PIXEL,
                                species = species,
                                accessory = previewAccessory,
                                scene = selectedScene,
                                useNaturalPalette = selectedColor == PetColorOption.NATURAL,
                                animationsEnabled = false
                            )
                            Text(
                                species.label,
                                color = if (selected) palette.primary else palette.text,
                                style = MaterialTheme.typography.labelSmall
                            )
                        }
                    }
                }
            }
        }

        // Color picker
        Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
            Text("Pet colour", color = palette.muted, style = MaterialTheme.typography.labelSmall)
            FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                PetColorOption.entries.forEach { option ->
                    val selected = option == selectedColor
                    val dotColor = Color(option.argb ?: moodColorHex(state.mood))
                    OutlinedButton(
                        onClick = { selectedColorName = option.name },
                        colors = glassOutlinedButtonColors(palette),
                        border = if (selected) BorderStroke(2.dp, palette.primary) else glassOutlinedButtonBorder(palette)
                    ) {
                        Box(Modifier.size(12.dp).clip(CircleShape).background(dotColor))
                        Text(" ${option.label}", style = MaterialTheme.typography.labelSmall)
                    }
                }
            }
        }

        // Reward shop: Accessories
        Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
            Text(
                "Accessories (${state.coins} coins)",
                color = palette.muted,
                style = MaterialTheme.typography.labelSmall
            )
            FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                PetAccessory.entries.forEach { acc ->
                    val owned = state.isAccessoryOwned(acc)
                    val isCrownLocked = acc == PetAccessory.CROWN && !state.crownUnlocked
                    val canBuy = !owned && !isCrownLocked && state.coins >= acc.priceCoins
                    val selected = owned && acc == selectedAccessory
                    val label = when {
                        isCrownLocked -> "Crown (7d streak)"
                        owned -> acc.label
                        else -> "${acc.label} · ${acc.priceCoins}c"
                    }
                    OutlinedButton(
                        enabled = owned || canBuy,
                        onClick = {
                            if (owned) selectedAccessoryName = acc.name
                            else onBuyAccessory(acc)
                        },
                        colors = glassOutlinedButtonColors(palette),
                        border = if (selected) BorderStroke(2.dp, palette.primary) else glassOutlinedButtonBorder(palette)
                    ) { Text(label, style = MaterialTheme.typography.labelSmall) }
                }
            }
        }

        // Reward shop: Scenes
        Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
            Text("Scenes", color = palette.muted, style = MaterialTheme.typography.labelSmall)
            FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                PetScene.entries.forEach { scene ->
                    val owned = state.isSceneOwned(scene)
                    val canBuy = !owned && state.coins >= scene.priceCoins
                    val selected = owned && scene == selectedScene
                    val label = if (owned) scene.label else "${scene.label} · ${scene.priceCoins}c"
                    OutlinedButton(
                        enabled = owned || canBuy,
                        onClick = {
                            if (owned) selectedSceneName = scene.name
                            else onBuyScene(scene)
                        },
                        colors = glassOutlinedButtonColors(palette),
                        border = if (selected) BorderStroke(2.dp, palette.primary) else glassOutlinedButtonBorder(palette)
                    ) { Text(label, style = MaterialTheme.typography.labelSmall) }
                }
            }
        }

        // Widget opacity
        Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
            MetricRow(label = "Widget opacity", value = "${(widgetOpacity * 100).toInt()}%")
            Slider(
                value = widgetOpacity,
                onValueChange = { widgetOpacity = it },
                valueRange = PetSettings.MIN_WIDGET_OPACITY..1f,
                colors = SliderDefaults.colors(
                    thumbColor = palette.primary,
                    activeTrackColor = palette.primary,
                    inactiveTrackColor = palette.muted.copy(alpha = 0.3f)
                )
            )
        }

        // Optional notifications (off by default, ask permission only when enabled)
        Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text("Touch haptics", color = palette.text, style = MaterialTheme.typography.bodySmall)
                    Text("Soft vibration when petting or playing", color = palette.muted, style = MaterialTheme.typography.labelSmall)
                }
                Switch(checked = hapticsEnabled, onCheckedChange = { hapticsEnabled = it })
            }
            Text("Reminders (optional)", color = palette.muted, style = MaterialTheme.typography.labelSmall)
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text("80% goal reminder", color = palette.text, style = MaterialTheme.typography.bodySmall)
                Switch(
                    checked = notify80,
                    onCheckedChange = { enabled ->
                        notify80 = enabled
                        if (enabled) requestNotifIfNeeded()
                    }
                )
            }
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text("Evening summary (8 PM)", color = palette.text, style = MaterialTheme.typography.bodySmall)
                Switch(
                    checked = notifyEvening,
                    onCheckedChange = { enabled ->
                        notifyEvening = enabled
                        if (enabled) requestNotifIfNeeded()
                    }
                )
            }
        }

        // Sleep hours
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                Text("Sleep start", color = palette.muted, style = MaterialTheme.typography.labelSmall)
                OutlinedButton(
                    onClick = { pickingStart = true },
                    modifier = Modifier.fillMaxWidth(),
                    colors = glassOutlinedButtonColors(palette),
                    border = glassOutlinedButtonBorder(palette)
                ) { Text(formatHour(sleepStart)) }
            }
            Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                Text("Sleep end", color = palette.muted, style = MaterialTheme.typography.labelSmall)
                OutlinedButton(
                    onClick = { pickingEnd = true },
                    modifier = Modifier.fillMaxWidth(),
                    colors = glassOutlinedButtonColors(palette),
                    border = glassOutlinedButtonBorder(palette)
                ) { Text(formatHour(sleepEnd)) }
            }
        }

        if (!valid) {
            Text(
                "Enter a goal from 1–500.",
                color = MaterialTheme.colorScheme.error,
                style = MaterialTheme.typography.bodySmall
            )
        }

        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Button(
                enabled = !busy && valid,
                colors = glassButtonColors(palette),
                onClick = {
                    if (goal != null) {
                        onSave(
                            PetSettings(
                                petName = name,
                                dailyUnlockGoal = goal,
                                sleepStartHour = sleepStart,
                                sleepEndHour = sleepEnd,
                                petStyle = selectedStyle,
                                pixelSpecies = selectedSpecies,
                                petColor = selectedColor,
                                petAccessory = previewAccessory,
                                petScene = selectedScene,
                                widgetOpacity = widgetOpacity,
                                notifyAt80Percent = notify80,
                                notifyEveningSummary = notifyEvening,
                                hapticsEnabled = hapticsEnabled
                            )
                        )
                    }
                }
            ) { Text("Save settings") }
            OutlinedButton(
                enabled = !busy,
                onClick = onResetHealth,
                colors = glassOutlinedButtonColors(palette),
                border = glassOutlinedButtonBorder(palette)
            ) { Text("Reset health") }
        }
    }

    if (pickingStart) {
        HourPickerDialog(
            title = "Sleep start hour",
            selectedHour = sleepStart,
            palette = palette,
            onSelect = {
                sleepStart = it
                pickingStart = false
            },
            onDismiss = { pickingStart = false }
        )
    }
    if (pickingEnd) {
        HourPickerDialog(
            title = "Sleep end hour",
            selectedHour = sleepEnd,
            palette = palette,
            onSelect = {
                sleepEnd = it
                pickingEnd = false
            },
            onDismiss = { pickingEnd = false }
        )
    }
}

@Composable
private fun HourPickerDialog(
    title: String,
    selectedHour: Int,
    palette: TerminalPalette,
    onSelect: (Int) -> Unit,
    onDismiss: () -> Unit
) {
    val hours = remember { (0..23).toList() }
    GlassAlertDialog(
        palette = palette,
        title = title,
        onDismissRequest = onDismiss,
        confirmButton = {
            TextButton(onClick = onDismiss) { Text("Close", color = palette.primary) }
        }
    ) {
        LazyVerticalGrid(
            columns = GridCells.Fixed(4),
            modifier = Modifier
                .fillMaxWidth()
                .heightIn(max = 280.dp),
            horizontalArrangement = Arrangement.spacedBy(6.dp),
            verticalArrangement = Arrangement.spacedBy(6.dp)
        ) {
            items(hours) { hour ->
                val selected = hour == selectedHour
                if (selected) {
                    Button(
                        onClick = { onSelect(hour) },
                        colors = glassButtonColors(palette)
                    ) { Text(hour.toString().padStart(2, '0')) }
                } else {
                    OutlinedButton(
                        onClick = { onSelect(hour) },
                        colors = glassOutlinedButtonColors(palette),
                        border = glassOutlinedButtonBorder(palette)
                    ) { Text(hour.toString().padStart(2, '0')) }
                }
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

private fun petSpeechLines(mood: PetMood, goalDelta: Int): List<String> = when {
    mood == PetMood.ASLEEP -> listOf(
        "Shh... recharging my paws.",
        "Dreaming of quiet lockscreens.",
        "No penalties while resting."
    )
    goalDelta < 0 -> listOf(
        "We're ${-goalDelta} over today. A 30-min break helps!",
        "Whoa, lots of checking! Put me down for a bit.",
        "Every 30 min screen-off gives me +3 health."
    )
    goalDelta == 0 -> listOf(
        "Right on the goal! Next unlock costs -2.",
        "Holding steady at zero free unlocks left.",
        "Lock up for a while and keep me smiling."
    )
    mood == PetMood.SAD -> listOf(
        "Feeling low... $goalDelta free unlocks left.",
        "A 30-minute break would cheer me right up.",
        "Take it easy on me, I'm a little drained."
    )
    mood == PetMood.OKAY -> listOf(
        "Doing alright — $goalDelta free unlocks left.",
        "Almost back to Happy! Keep the breaks coming.",
        "Nice pace today. Stay chill!"
    )
    goalDelta <= 10 -> listOf(
        "Feeling great! Only $goalDelta free unlocks left.",
        "So close to the goal — save a few unlocks.",
        "Happy pet, happy day! Almost there."
    )
    else -> listOf(
        "Feeling bright! $goalDelta free unlocks left.",
        "Love all this quiet time together.",
        "Tap me again when you need a pep talk!"
    )
}

private fun formatHour(hour: Int): String = "${hour.coerceIn(0, 23).toString().padStart(2, '0')}:00"
