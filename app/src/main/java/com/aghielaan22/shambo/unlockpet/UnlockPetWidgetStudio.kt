package com.aghielaan22.shambo.unlockpet

import android.appwidget.AppWidgetManager
import android.content.ComponentName
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Slider
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import com.aghielaan22.shambo.ui.components.TerminalCard
import com.aghielaan22.shambo.ui.theme.TerminalPalette
import kotlinx.coroutines.launch

@OptIn(ExperimentalLayoutApi::class)
@Composable
internal fun UnlockPetWidgetStudioCard(
    state: PetState,
    settings: PetSettings,
    palette: TerminalPalette,
    repo: PetRepository,
    store: PetStore
) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val widgetIds = remember(context) {
        val mgr = AppWidgetManager.getInstance(context)
        val ids = mgr.getAppWidgetIds(ComponentName(context, UnlockPetWidgetReceiver::class.java)).toList()
        if (ids.isEmpty()) listOf(0) else ids
    }
    var selectedWidgetId by remember { mutableIntStateOf(widgetIds.first()) }
    var config by remember { mutableStateOf(WidgetInstanceConfig()) }
    var savedBanner by remember { mutableStateOf(false) }

    LaunchedEffect(selectedWidgetId) {
        config = store.loadWidgetConfig(selectedWidgetId)
        savedBanner = false
    }

    val petColor = Color(resolvePetColorArgb(settings.petColor, state.mood))
    val previewTextColor = when (config.textColor) {
        WidgetTextColor.LIGHT -> Color(0xFFF5F8F6)
        WidgetTextColor.DARK -> Color(0xFF101412)
        WidgetTextColor.ACCENT -> petColor
        WidgetTextColor.AUTO -> palette.text
    }
    val previewBg = Color(0xFF0C100E).copy(alpha = config.opacity.coerceIn(PetSettings.MIN_WIDGET_OPACITY, 1f))
    val streak = PetEngine.currentStreak(state.history)
    val effectiveAccessory = if (state.isAccessoryOwned(settings.petAccessory)) settings.petAccessory else PetAccessory.NONE
    val effectiveScene = if (state.isSceneOwned(config.sceneBackground)) config.sceneBackground else PetScene.NONE

    TerminalCard(title = "Widget studio", palette = palette) {
        Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
            if (widgetIds.size > 1) {
                Text("Widget instance", color = palette.muted, style = MaterialTheme.typography.labelSmall)
                FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    widgetIds.forEachIndexed { idx, id ->
                        StudioChip(
                            label = "Widget #${idx + 1}",
                            selected = selectedWidgetId == id,
                            palette = palette,
                            onClick = { selectedWidgetId = id }
                        )
                    }
                }
            }

            // Live preview box
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(config.cornerRadiusDp.dp))
                    .background(previewBg)
                    .border(1.dp, palette.line, RoundedCornerShape(config.cornerRadiusDp.dp))
                    .padding(12.dp)
            ) {
                if (config.layout == WidgetLayout.PET_ONLY || config.layout == WidgetLayout.SCENE) {
                    Column(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalAlignment = Alignment.CenterHorizontally
                    ) {
                        PetAvatar(
                            mood = state.mood,
                            accent = petColor,
                            surface = palette.background,
                            size = 84.dp,
                            style = settings.petStyle,
                            species = settings.pixelSpecies,
                            accessory = effectiveAccessory,
                            scene = effectiveScene,
                            useNaturalPalette = settings.petColor == PetColorOption.NATURAL,
                            animationsEnabled = false
                        )
                        if (config.layout == WidgetLayout.SCENE && config.showName) {
                            Text(settings.petName, color = previewTextColor, style = MaterialTheme.typography.labelMedium)
                        }
                    }
                } else {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        PetAvatar(
                            mood = state.mood,
                            accent = petColor,
                            surface = palette.background,
                            size = 72.dp,
                            style = settings.petStyle,
                            species = settings.pixelSpecies,
                            accessory = effectiveAccessory,
                            scene = effectiveScene,
                            useNaturalPalette = settings.petColor == PetColorOption.NATURAL,
                            animationsEnabled = false
                        )
                        Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                            if (config.showName) Text(settings.petName, color = previewTextColor, style = MaterialTheme.typography.titleSmall)
                            if (config.showMood) Text(state.mood.label, color = petColor, style = MaterialTheme.typography.labelSmall)
                            if (config.showHealth) Text("HP ${state.health}%", color = previewTextColor, style = MaterialTheme.typography.labelSmall)
                            if (config.showUnlocks) Text("${state.unlocksToday}/${settings.dailyUnlockGoal} unlocks", color = previewTextColor.copy(alpha = 0.78f), style = MaterialTheme.typography.labelSmall)
                            if (config.showStreak) Text("Streak: ${formatCount(streak, "day")}", color = previewTextColor.copy(alpha = 0.78f), style = MaterialTheme.typography.labelSmall)
                            if (config.showCoins) Text(formatCount(state.coins, "coin"), color = previewTextColor.copy(alpha = 0.78f), style = MaterialTheme.typography.labelSmall)
                        }
                    }
                }
            }

            // Layout selector
            Text("Layout", color = palette.muted, style = MaterialTheme.typography.labelSmall)
            FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                WidgetLayout.entries.forEach { l ->
                    StudioChip(l.label, config.layout == l, palette) { config = config.copy(layout = l) }
                }
            }

            // Visible fields toggles
            Text("Show on widget", color = palette.muted, style = MaterialTheme.typography.labelSmall)
            StudioToggleRow("Name", config.showName, palette) { config = config.copy(showName = it) }
            StudioToggleRow("Mood", config.showMood, palette) { config = config.copy(showMood = it) }
            StudioToggleRow("Health", config.showHealth, palette) { config = config.copy(showHealth = it) }
            StudioToggleRow("Unlocks", config.showUnlocks, palette) { config = config.copy(showUnlocks = it) }
            StudioToggleRow("Streak", config.showStreak, palette) { config = config.copy(showStreak = it) }
            StudioToggleRow("Coins", config.showCoins, palette) { config = config.copy(showCoins = it) }

            // Scene background
            Text("Scene background", color = palette.muted, style = MaterialTheme.typography.labelSmall)
            FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                PetScene.entries.filter { state.isSceneOwned(it) }.forEach { s ->
                    StudioChip(s.label, config.sceneBackground == s, palette) { config = config.copy(sceneBackground = s) }
                }
            }

            // Text color
            Text("Text colour", color = palette.muted, style = MaterialTheme.typography.labelSmall)
            FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                WidgetTextColor.entries.forEach { c ->
                    StudioChip(c.label, config.textColor == c, palette) { config = config.copy(textColor = c) }
                }
            }

            // Tap action
            Text("Tap action", color = palette.muted, style = MaterialTheme.typography.labelSmall)
            FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                WidgetTapAction.entries.forEach { a ->
                    StudioChip(a.label, config.tapAction == a, palette) { config = config.copy(tapAction = a) }
                }
            }

            // Corner radius
            Text("Corner radius: ${config.cornerRadiusDp} dp", color = palette.muted, style = MaterialTheme.typography.labelSmall)
            Slider(
                value = config.cornerRadiusDp.toFloat(),
                onValueChange = { config = config.copy(cornerRadiusDp = it.toInt()) },
                valueRange = 8f..32f
            )

            // Opacity
            Text("Opacity: ${(config.opacity * 100).toInt()}%", color = palette.muted, style = MaterialTheme.typography.labelSmall)
            Slider(
                value = config.opacity,
                onValueChange = { config = config.copy(opacity = it) },
                valueRange = PetSettings.MIN_WIDGET_OPACITY..1f
            )

            Button(
                onClick = {
                    scope.launch {
                        repo.saveWidgetConfig(selectedWidgetId, config)
                        savedBanner = true
                    }
                },
                modifier = Modifier.fillMaxWidth()
            ) {
                Text("Apply to widget")
            }
            if (savedBanner) {
                Text("Widget updated", color = palette.primary, style = MaterialTheme.typography.labelSmall)
            }
        }
    }
}

@Composable
private fun StudioChip(
    label: String,
    selected: Boolean,
    palette: TerminalPalette,
    onClick: () -> Unit
) {
    Box(
        modifier = Modifier
            .clip(RoundedCornerShape(8.dp))
            .background(if (selected) palette.primary.copy(alpha = 0.2f) else Color.Transparent)
            .border(if (selected) 2.dp else 1.dp, if (selected) palette.primary else palette.line, RoundedCornerShape(8.dp))
            .clickable(onClick = onClick)
            .padding(horizontal = 10.dp, vertical = 6.dp)
    ) {
        Text(label, color = if (selected) palette.primary else palette.text, style = MaterialTheme.typography.labelSmall)
    }
}

@Composable
private fun StudioToggleRow(
    label: String,
    checked: Boolean,
    palette: TerminalPalette,
    onCheckedChange: (Boolean) -> Unit
) {
    Row(
        modifier = Modifier.fillMaxWidth(),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.SpaceBetween
    ) {
        Text(label, color = palette.text, style = MaterialTheme.typography.bodySmall)
        Switch(checked = checked, onCheckedChange = onCheckedChange)
    }
}
