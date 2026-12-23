package com.aghielaan22.shambo.unlockpet

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import com.aghielaan22.shambo.features.Entry
import com.aghielaan22.shambo.ui.components.TerminalCard
import com.aghielaan22.shambo.ui.components.glassButtonColors
import com.aghielaan22.shambo.ui.components.glassOutlinedButtonBorder
import com.aghielaan22.shambo.ui.components.glassOutlinedButtonColors
import com.aghielaan22.shambo.ui.theme.TerminalPalette

@OptIn(ExperimentalLayoutApi::class)
@Composable
internal fun UnlockPetFirstRunCard(
    hasUsageAccess: Boolean,
    initialSettings: PetSettings,
    palette: TerminalPalette,
    repository: PetRepository,
    onGrantPermission: () -> Unit,
    onComplete: (PetSettings) -> Unit
) {
    var name by rememberSaveable { mutableStateOf(initialSettings.petName) }
    var speciesName by rememberSaveable { mutableStateOf(initialSettings.pixelSpecies.name) }
    var goalText by rememberSaveable { mutableStateOf(initialSettings.dailyUnlockGoal.toString()) }
    var suggestedGoal by remember { mutableStateOf<Int?>(null) }

    LaunchedEffect(hasUsageAccess) {
        if (hasUsageAccess && suggestedGoal == null) {
            val suggestion = repository.suggestGoalFromLast7Days()
            if (suggestion != null) {
                suggestedGoal = suggestion
                goalText = suggestion.toString()
            }
        }
    }

    val selectedSpecies = PixelSpecies.entries.firstOrNull { it.name == speciesName } ?: PixelSpecies.CAT
    val goalInt = goalText.toIntOrNull()?.coerceIn(PetSettings.MIN_DAILY_GOAL, PetSettings.MAX_DAILY_GOAL)

    TerminalCard(title = "Welcome to Unlock Pet", palette = palette) {
        Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
            Text(
                "Set up your companion in under a minute. Everything stays offline on your phone.",
                color = palette.muted,
                style = MaterialTheme.typography.bodySmall
            )

            // Step 1: Permission
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text("1. Usage Access", color = palette.text, style = MaterialTheme.typography.bodyMedium)
                    Text(
                        if (hasUsageAccess) "Granted" else "Needed to count unlocks and focus sessions",
                        color = if (hasUsageAccess) palette.primary else palette.muted,
                        style = MaterialTheme.typography.labelSmall
                    )
                }
                if (!hasUsageAccess) {
                    OutlinedButton(
                        onClick = onGrantPermission,
                        colors = glassOutlinedButtonColors(palette),
                        border = glassOutlinedButtonBorder(palette)
                    ) {
                        Text("Grant")
                    }
                }
            }

            // Step 2: Name
            Entry(name, "2. Pet name", palette) { name = it.take(PetSettings.MAX_PET_NAME_LENGTH) }

            // Step 3: Species
            Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                Text("3. Choose your pet", color = palette.text, style = MaterialTheme.typography.bodyMedium)
                FlowRow(
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                    verticalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    PixelSpecies.entries.forEach { species ->
                        val selected = species == selectedSpecies
                        Column(
                            modifier = Modifier
                                .clip(RoundedCornerShape(10.dp))
                                .background(if (selected) palette.primary.copy(alpha = 0.16f) else Color.Transparent)
                                .border(
                                    if (selected) 2.dp else 1.dp,
                                    if (selected) palette.primary else palette.line,
                                    RoundedCornerShape(10.dp)
                                )
                                .clickable { speciesName = species.name }
                                .semantics { contentDescription = "Choose ${species.label}" }
                                .padding(horizontal = 8.dp, vertical = 6.dp),
                            horizontalAlignment = Alignment.CenterHorizontally
                        ) {
                            PetAvatar(
                                mood = PetMood.HAPPY,
                                accent = palette.primary,
                                surface = palette.background,
                                size = 40.dp,
                                style = PetStyle.PIXEL,
                                species = species,
                                useNaturalPalette = true,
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

            // Step 4: Daily unlock goal
            Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                Entry(goalText, "4. Daily unlock goal (1–500)", palette) {
                    goalText = it.filter(Char::isDigit).take(3)
                }
                if (suggestedGoal != null) {
                    Text(
                        "Suggested from your last 7 days: $suggestedGoal unlocks/day",
                        color = palette.primary,
                        style = MaterialTheme.typography.labelSmall
                    )
                }
            }

            Button(
                onClick = {
                    val clean = initialSettings.copy(
                        petName = name.trim().ifBlank { PetSettings.DEFAULT_PET_NAME },
                        petStyle = PetStyle.PIXEL,
                        pixelSpecies = selectedSpecies,
                        petColor = PetColorOption.NATURAL,
                        dailyUnlockGoal = goalInt ?: PetSettings.DEFAULT_DAILY_UNLOCK_GOAL,
                        setupCompleted = true
                    ).sanitized()
                    onComplete(clean)
                },
                enabled = goalInt != null,
                colors = glassButtonColors(palette),
                modifier = Modifier.fillMaxWidth()
            ) {
                Text("Start with ${name.trim().ifBlank { PetSettings.DEFAULT_PET_NAME }}")
            }
        }
    }
}
