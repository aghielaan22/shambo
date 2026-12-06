package com.aghielaan22.shambo.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import com.aghielaan22.shambo.appearance.LocalAppearance
import com.aghielaan22.shambo.appearance.glassSurface
import com.aghielaan22.shambo.ui.theme.TerminalPalette

@Composable
internal fun TerminalCard(
    title: String,
    palette: TerminalPalette,
    modifier: Modifier = Modifier,
    content: @Composable ColumnScope.() -> Unit
) {
    val appearance = LocalAppearance.current
    Column(
        modifier = modifier
            .fillMaxWidth()
            .glassSurface(palette, elevationMultiplier = .55f)
            .padding(appearance.cardPadding.dp),
        verticalArrangement = Arrangement.spacedBy(8.dp)
    ) {
        Text(
            text = title,
            color = palette.primary,
            style = MaterialTheme.typography.titleMedium
        )
        content()
    }
}

@Composable
internal fun TerminalDivider(color: Color) {
    Box(Modifier.fillMaxWidth().height(1.dp).background(color))
}

@Composable
internal fun terminalFieldColors(palette: TerminalPalette) = OutlinedTextFieldDefaults.colors(
    focusedTextColor = palette.text,
    unfocusedTextColor = palette.text,
    cursorColor = palette.primary,
    focusedBorderColor = palette.primary,
    unfocusedBorderColor = palette.line,
    focusedContainerColor = palette.background,
    unfocusedContainerColor = palette.background,
    focusedLabelColor = palette.primary,
    unfocusedLabelColor = palette.muted
)
