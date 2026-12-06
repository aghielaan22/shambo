package com.aghielaan22.shambo.features

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Row
import androidx.compose.material3.Button
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.unit.dp
import com.aghielaan22.shambo.ui.theme.TerminalPalette

@Composable
internal fun RecipeScreen(
    page: FeaturePage.Recipes,
    data: WorkspaceData,
    controller: FeatureController,
    palette: TerminalPalette
) {
    var editingId by rememberSaveable { mutableStateOf<String?>(null) }
    if (controller.editor) {
        val existing = data.recipes.firstOrNull { it.id == editingId }
        var name by rememberSaveable(editingId) { mutableStateOf(existing?.name ?: page.query) }
        var workspaceId by rememberSaveable(editingId) { mutableStateOf(existing?.workspaceId.orEmpty()) }
        var minutes by rememberSaveable(editingId) {
            mutableStateOf(existing?.minutes?.takeIf { it > 0 }?.toString().orEmpty())
        }
        var next by rememberSaveable(editingId) { mutableStateOf(existing?.next.orEmpty()) }
        val duration = minutes.toIntOrNull() ?: 0

        Entry(name, "Recipe name", palette) { name = it.take(40) }
        WorkspacePicker(data.spaces, workspaceId) { workspaceId = it }
        Entry(minutes, "Timer minutes (optional)", palette) { minutes = it.filter(Char::isDigit).take(3) }
        if (workspaceId.isNotBlank()) {
            Entry(next, "Set workspace next action (optional)", palette) { next = it.take(160) }
        }
        Button(
            enabled = name.isNotBlank() && (minutes.isEmpty() || duration in 1..180) &&
                (workspaceId.isNotBlank() || duration > 0),
            onClick = {
                val recipe = existing?.copy(name = name, workspaceId = workspaceId, minutes = duration, next = next)
                    ?: Recipe(name = name, workspaceId = workspaceId, minutes = duration, next = next)
                controller.saveRecipe(recipe)
            }
        ) { Text("Save recipe") }
    } else {
        Button(onClick = { editingId = null; controller.edit() }) { Text("New recipe") }
        data.recipes.filter { it.name.contains(page.query, true) }.forEach { recipe ->
            val space = data.spaces.firstOrNull { it.id == recipe.workspaceId }
            Text(recipe.name, color = palette.primary)
            space?.let { Text("Switch to ${it.name}") }
            if (recipe.minutes > 0) Text("Start a ${recipe.minutes}-minute timer")
            if (space != null && recipe.next.isNotBlank()) Text("Set next action · ${recipe.next}")
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Button(onClick = { controller.runRecipe(recipe) }) { Text("Run") }
                OutlinedButton(onClick = { editingId = recipe.id; controller.edit() }) { Text("Edit") }
            }
        }
    }
}
