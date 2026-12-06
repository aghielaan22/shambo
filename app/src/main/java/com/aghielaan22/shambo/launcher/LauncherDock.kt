package com.aghielaan22.shambo.launcher

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.aghielaan22.shambo.appearance.DockStyle
import com.aghielaan22.shambo.appearance.LocalAppearance
import com.aghielaan22.shambo.appearance.glassSurface
import com.aghielaan22.shambo.ui.theme.TerminalPalette

@Composable
internal fun LauncherDock(
    palette: TerminalPalette,
    onSearch: () -> Unit,
    onConsole: () -> Unit,
    activeWorkspace: Boolean,
    onCommand: (String) -> Unit,
    modifier: Modifier = Modifier
) {
    val a = LocalAppearance.current
    val style = a.dock
    val buttonShape = RoundedCornerShape((a.glass.cornerDp - 6).coerceAtLeast(0f).dp)
    val gutter = if (style == DockStyle.FULL) 0.dp else a.horizontalGutter.dp
    Box(modifier.fillMaxWidth().padding(horizontal = gutter, vertical = 7.dp), contentAlignment = Alignment.Center) {
        Row(
            Modifier.widthIn(max = if (style == DockStyle.COMPACT) 330.dp else 680.dp).fillMaxWidth()
                .glassSurface(palette, minimumOpacity = .53f).padding(horizontal = 8.dp, vertical = 3.dp),
            horizontalArrangement = Arrangement.spacedBy(7.dp), verticalAlignment = Alignment.CenterVertically
        ) {
            ThumbMenu(palette, activeWorkspace, onCommand, Modifier.weight(1f)) { gesture ->
                Surface(
                    onClick = onSearch, modifier = gesture.fillMaxWidth(),
                    shape = buttonShape, color = palette.background.copy(alpha = .42f),
                    border = BorderStroke(1.dp, palette.line)
                ) {
                    Row(
                        Modifier.heightIn(min = 49.dp).padding(horizontal = 12.dp, vertical = 7.dp),
                        verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        Text("›", color = palette.primary, fontWeight = FontWeight.Bold,
                            modifier = Modifier.clearAndSetSemantics { })
                        Text(if (style == DockStyle.COMPACT) "Search" else "Search apps or commands", color = palette.text)
                    }
                }
            }
            OutlinedButton(
                onClick = onConsole, modifier = Modifier.heightIn(min = 49.dp), shape = buttonShape,
                border = BorderStroke(1.dp, palette.line),
                colors = ButtonDefaults.outlinedButtonColors(contentColor = palette.primary)
            ) { Text("Console") }
        }
    }
}
