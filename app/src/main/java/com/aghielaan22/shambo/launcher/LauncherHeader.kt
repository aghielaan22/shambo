package com.aghielaan22.shambo.launcher

import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.aghielaan22.shambo.R
import com.aghielaan22.shambo.appearance.LocalAppearance
import com.aghielaan22.shambo.appearance.glassSurface
import com.aghielaan22.shambo.ui.theme.TerminalPalette

@Composable
internal fun LauncherHeader(
    selected: LauncherPanel, palette: TerminalPalette, onSelect: (LauncherPanel) -> Unit,
    onAppearance: () -> Unit, onDeck: () -> Unit, onSwipeDown: () -> Unit = onDeck
) {
    val a = LocalAppearance.current
    Column(Modifier.fillMaxWidth().padding(horizontal = a.horizontalGutter.dp),
        verticalArrangement = Arrangement.spacedBy(5.dp)) {
        Row(Modifier.fillMaxWidth().heightIn(min = 50.dp).launcherSwipe(down = true, onSwipeDown),
            verticalAlignment = Alignment.CenterVertically) {
            Box(Modifier.weight(1f)) {
                if (a.showBrand) {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Image(painterResource(R.drawable.shambo_mark_preview), contentDescription = null,
                            modifier = Modifier.size(27.dp))
                        Text("SHAMBO", color = palette.text, maxLines = 1, softWrap = false,
                            style = MaterialTheme.typography.titleMedium.copy(letterSpacing = 1.1.sp, fontWeight = FontWeight.Bold))
                    }
                }
            }
            TextButton(onClick = onDeck) { Text("Deck", color = palette.primary) }
            TextButton(onClick = onAppearance) { Text("Appearance", color = palette.secondary) }
        }
        val tabsPerRow = if (LocalDensity.current.fontScale >= 1.5f) 2 else LauncherPanel.entries.size
        Column(
            Modifier.fillMaxWidth().selectableGroup().glassSurface(palette, elevationMultiplier = .32f).padding(3.dp),
            verticalArrangement = Arrangement.spacedBy(3.dp)
        ) {
            LauncherPanel.entries.chunked(tabsPerRow).forEach { panels ->
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(3.dp)) {
                    panels.forEach { panel ->
                        val active = selected == panel
                        val shape = RoundedCornerShape((a.glass.cornerDp - 3).coerceAtLeast(0f).dp)
                        Box(
                            modifier = Modifier.weight(1f).heightIn(min = 48.dp).clip(shape)
                                .background(if (active) palette.primary.copy(alpha = .14f) else Color.Transparent)
                                .selectable(selected = active, role = Role.Tab, onClick = { onSelect(panel) }),
                            contentAlignment = Alignment.Center
                        ) {
                            Text(
                                panel.name.lowercase().replaceFirstChar(Char::uppercase),
                                color = if (active) palette.primary else palette.text,
                                style = MaterialTheme.typography.labelLarge,
                                modifier = Modifier.padding(horizontal = 6.dp)
                            )
                        }
                    }
                }
            }
        }
    }
}
