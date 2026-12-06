package com.aghielaan22.shambo.widgets

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.aghielaan22.shambo.appearance.LocalAppearance
import com.aghielaan22.shambo.appearance.glassSurface
import com.aghielaan22.shambo.features.Workspace
import com.aghielaan22.shambo.ui.theme.TerminalPalette

@Composable
internal fun WorkspaceWidgetStack(
    workspace: Workspace,
    entries: List<HomeWidget>,
    editing: Boolean,
    palette: TerminalPalette,
    content: @Composable (HomeWidget, Int) -> Unit
) {
    if (entries.isEmpty()) return
    var preferred by rememberSaveable { mutableStateOf<String?>(null) }
    val current = currentStackKey(entries, preferred)
    val index = entries.indexOfFirst { it.key == current }.coerceAtLeast(0)
    val appearance = LocalAppearance.current
    Column(verticalArrangement = Arrangement.spacedBy(appearance.sectionGap.dp)) {
        Row(
            Modifier.fillMaxWidth().glassSurface(palette, elevationMultiplier = .35f)
                .padding(horizontal = appearance.cardPadding.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Column(Modifier.weight(1f).padding(vertical = 8.dp)) {
                Text(
                    workspace.name, style = MaterialTheme.typography.titleSmall, color = palette.primary,
                    maxLines = 1, overflow = TextOverflow.Ellipsis
                )
                Text(
                    if (editing) "Workspace stack · ${entries.size} cards" else "Card ${index + 1} of ${entries.size}",
                    color = palette.muted, style = MaterialTheme.typography.bodySmall
                )
            }
            if (!editing && entries.size > 1) {
                TextButton(
                    onClick = { preferred = entries[(index - 1 + entries.size) % entries.size].key },
                    modifier = Modifier.semantics { contentDescription = "Previous card in stack" }
                ) { Text("‹") }
                TextButton(
                    onClick = { preferred = entries[(index + 1) % entries.size].key },
                    modifier = Modifier.semantics { contentDescription = "Next card in stack" }
                ) { Text("›") }
            }
        }
        if (editing) entries.forEachIndexed { position, entry -> content(entry, position) }
        else content(entries[index], index)
    }
}
