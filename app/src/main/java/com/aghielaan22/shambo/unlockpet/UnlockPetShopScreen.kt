package com.aghielaan22.shambo.unlockpet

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
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import com.aghielaan22.shambo.ui.components.GlassAlertDialog
import com.aghielaan22.shambo.ui.components.TerminalCard
import com.aghielaan22.shambo.ui.theme.TerminalPalette
import com.aghielaan22.shambo.appearance.glassSurface

private enum class ShopTab(val label: String) {
    ACCESSORIES("Accessories"),
    SCENES("Scenes")
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
internal fun UnlockPetShopScreen(
    state: PetState,
    settings: PetSettings,
    palette: TerminalPalette,
    onBack: () -> Unit,
    onEquipAccessory: (PetAccessory) -> Unit,
    onBuyAccessory: (PetAccessory) -> Unit,
    onEquipScene: (PetScene) -> Unit,
    onBuyScene: (PetScene) -> Unit
) {
    var tab by remember { mutableStateOf(ShopTab.ACCESSORIES) }
    var tryOnAccessory by remember { mutableStateOf<PetAccessory?>(null) }
    var tryOnScene by remember { mutableStateOf<PetScene?>(null) }
    var pendingAccessory by remember { mutableStateOf<PetAccessory?>(null) }
    var pendingScene by remember { mutableStateOf<PetScene?>(null) }

    val previewAccessory = tryOnAccessory ?: settings.petAccessory
    val previewScene = tryOnScene ?: settings.petScene
    val previewAccent = Color(resolvePetColorArgb(settings.petColor, state.mood))

    // Next affordable locked coin item for progress bar
    val nextLockedAccessory = PetAccessory.entries
        .filter { !state.isAccessoryOwned(it) && !it.isMilestoneOnly && it.priceCoins > 0 }
        .minByOrNull { it.priceCoins }
    val nextLockedScene = PetScene.entries
        .filter { !state.isSceneOwned(it) && !it.isMilestoneOnly && it.priceCoins > 0 }
        .minByOrNull { it.priceCoins }
    val nextPrice = listOfNotNull(nextLockedAccessory?.priceCoins, nextLockedScene?.priceCoins).minOrNull()
    val nextLabel = when {
        nextPrice == null -> null
        nextLockedAccessory?.priceCoins == nextPrice -> nextLockedAccessory.label
        else -> nextLockedScene?.label
    }

    Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            OutlinedButton(onClick = onBack) {
                Text("Back", color = palette.text)
            }
            Text(
                text = formatCount(state.coins, "coin"),
                color = palette.primary,
                style = MaterialTheme.typography.titleMedium
            )
        }

        TerminalCard(title = "Shop preview", palette = palette) {
            Column(
                modifier = Modifier.fillMaxWidth(),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .glassSurface(palette, minimumOpacity = 0.28f, elevationMultiplier = 0.15f)
                        .padding(vertical = 12.dp),
                    contentAlignment = Alignment.Center
                ) {
                    PetAvatar(
                        mood = state.mood,
                        accent = previewAccent,
                        surface = palette.background,
                        size = 116.dp,
                        style = settings.petStyle,
                        species = settings.pixelSpecies,
                        accessory = previewAccessory,
                        scene = previewScene,
                        useNaturalPalette = settings.petColor == PetColorOption.NATURAL,
                        animationsEnabled = true
                    )
                }
                if (tryOnAccessory != null || tryOnScene != null) {
                    Text(
                        text = "Trying on locked item — tap Reset to clear",
                        color = palette.muted,
                        style = MaterialTheme.typography.labelSmall
                    )
                    OutlinedButton(onClick = { tryOnAccessory = null; tryOnScene = null }) {
                        Text("Reset preview", color = palette.text)
                    }
                }
                if (nextPrice != null && nextLabel != null) {
                    val progress = (state.coins.toFloat() / nextPrice.toFloat()).coerceIn(0f, 1f)
                    Column(
                        modifier = Modifier.fillMaxWidth(),
                        verticalArrangement = Arrangement.spacedBy(4.dp)
                    ) {
                        Text(
                            text = "Next item: $nextLabel (${state.coins}/$nextPrice coins)",
                            color = palette.muted,
                            style = MaterialTheme.typography.labelSmall
                        )
                        LinearProgressIndicator(
                            progress = { progress },
                            modifier = Modifier
                                .fillMaxWidth()
                                .height(6.dp)
                                .clip(RoundedCornerShape(3.dp)),
                            color = palette.primary,
                            trackColor = palette.line
                        )
                    }
                }
            }
        }

        // Tabs
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            ShopTab.entries.forEach { t ->
                val active = tab == t
                Box(
                    modifier = Modifier
                        .weight(1f)
                        .clip(RoundedCornerShape(10.dp))
                        .background(if (active) palette.primary.copy(alpha = 0.2f) else Color.Transparent)
                        .border(if (active) 2.dp else 1.dp, if (active) palette.primary else palette.line, RoundedCornerShape(10.dp))
                        .clickable { tab = t }
                        .padding(vertical = 10.dp),
                    contentAlignment = Alignment.Center
                ) {
                    Text(t.label, color = if (active) palette.primary else palette.text, style = MaterialTheme.typography.labelMedium)
                }
            }
        }

        if (tab == ShopTab.ACCESSORIES) {
            TerminalCard(title = "Accessories", palette = palette) {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    PetAccessory.entries.forEach { item ->
                        val owned = state.isAccessoryOwned(item)
                        val equipped = settings.petAccessory == item
                        val statusText = when {
                            equipped -> "Equipped"
                            owned -> "Owned"
                            item.streakRequirement > 0 -> "Unlock: ${formatCount(item.streakRequirement, "day")} best streak"
                            item.focusRequirement > 0 -> "Unlock: ${formatCount(item.focusRequirement, "focus session")} (${state.totalFocusSessions}/${item.focusRequirement})"
                            else -> "${item.priceCoins} coins"
                        }
                        ShopItemRow(
                            label = item.label,
                            rarity = item.rarity,
                            statusText = statusText,
                            owned = owned,
                            equipped = equipped,
                            canBuy = !owned && !item.isMilestoneOnly && state.coins >= item.priceCoins,
                            milestoneLocked = !owned && item.isMilestoneOnly,
                            palette = palette,
                            onTryOn = { tryOnAccessory = item },
                            onAction = {
                                if (owned) {
                                    tryOnAccessory = null
                                    onEquipAccessory(item)
                                } else if (!item.isMilestoneOnly && state.coins >= item.priceCoins) {
                                    pendingAccessory = item
                                }
                            }
                        )
                    }
                }
            }
        } else {
            TerminalCard(title = "Scenes", palette = palette) {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    PetScene.entries.forEach { item ->
                        val owned = state.isSceneOwned(item)
                        val equipped = settings.petScene == item
                        val statusText = when {
                            equipped -> "Equipped"
                            owned -> "Owned"
                            item.streakRequirement > 0 -> "Unlock: ${formatCount(item.streakRequirement, "day")} best streak"
                            item.focusRequirement > 0 -> "Unlock: ${formatCount(item.focusRequirement, "focus session")} (${state.totalFocusSessions}/${item.focusRequirement})"
                            else -> "${item.priceCoins} coins"
                        }
                        ShopItemRow(
                            label = item.label,
                            rarity = item.rarity,
                            statusText = statusText,
                            owned = owned,
                            equipped = equipped,
                            canBuy = !owned && !item.isMilestoneOnly && state.coins >= item.priceCoins,
                            milestoneLocked = !owned && item.isMilestoneOnly,
                            palette = palette,
                            onTryOn = { tryOnScene = item },
                            onAction = {
                                if (owned) {
                                    tryOnScene = null
                                    onEquipScene(item)
                                } else if (!item.isMilestoneOnly && state.coins >= item.priceCoins) {
                                    pendingScene = item
                                }
                            }
                        )
                    }
                }
            }
        }
    }

    pendingAccessory?.let { item ->
        GlassAlertDialog(
            palette = palette,
            title = "Buy ${item.label}?",
            onDismissRequest = { pendingAccessory = null },
            confirmButton = {
                TextButton(onClick = {
                    pendingAccessory = null
                    onBuyAccessory(item)
                }) {
                    Text("Buy · ${formatCount(item.priceCoins, "coin")}", color = palette.primary)
                }
            },
            dismissButton = {
                TextButton(onClick = { pendingAccessory = null }) {
                    Text("Cancel", color = palette.muted)
                }
            },
            content = {
                Text(
                    "Balance after purchase: ${formatCount(state.coins - item.priceCoins, "coin")}. Owned items stay yours forever.",
                    color = palette.text
                )
            }
        )
    }

    pendingScene?.let { item ->
        GlassAlertDialog(
            palette = palette,
            title = "Buy ${item.label}?",
            onDismissRequest = { pendingScene = null },
            confirmButton = {
                TextButton(onClick = {
                    pendingScene = null
                    onBuyScene(item)
                }) {
                    Text("Buy · ${formatCount(item.priceCoins, "coin")}", color = palette.primary)
                }
            },
            dismissButton = {
                TextButton(onClick = { pendingScene = null }) {
                    Text("Cancel", color = palette.muted)
                }
            },
            content = {
                Text(
                    "Balance after purchase: ${formatCount(state.coins - item.priceCoins, "coin")}. Owned items stay yours forever.",
                    color = palette.text
                )
            }
        )
    }
}

@Composable
private fun ShopItemRow(
    label: String,
    rarity: ItemRarity,
    statusText: String,
    owned: Boolean,
    equipped: Boolean,
    canBuy: Boolean,
    milestoneLocked: Boolean,
    palette: TerminalPalette,
    onTryOn: () -> Unit,
    onAction: () -> Unit
) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .glassSurface(palette, minimumOpacity = 0.22f, elevationMultiplier = 0.1f)
            .padding(horizontal = 10.dp, vertical = 8.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(8.dp)
    ) {
        Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(6.dp)
            ) {
                Text(label, color = palette.text, style = MaterialTheme.typography.bodyMedium)
                Text(
                    text = rarity.label,
                    color = Color(rarity.argb),
                    style = MaterialTheme.typography.labelSmall,
                    modifier = Modifier
                        .clip(RoundedCornerShape(6.dp))
                        .background(Color(rarity.argb).copy(alpha = 0.14f))
                        .padding(horizontal = 6.dp, vertical = 2.dp)
                )
            }
            Text(statusText, color = palette.muted, style = MaterialTheme.typography.labelSmall)
        }
        if (!owned) {
            OutlinedButton(onClick = onTryOn) {
                Text("Try on", color = palette.text, style = MaterialTheme.typography.labelSmall)
            }
        }
        when {
            equipped -> Text("Active", color = palette.primary, style = MaterialTheme.typography.labelSmall)
            owned -> Button(onClick = onAction) { Text("Equip", style = MaterialTheme.typography.labelSmall) }
            milestoneLocked -> Text("Locked", color = palette.muted, style = MaterialTheme.typography.labelSmall)
            else -> Button(onClick = onAction, enabled = canBuy) { Text("Buy", style = MaterialTheme.typography.labelSmall) }
        }
    }
}
