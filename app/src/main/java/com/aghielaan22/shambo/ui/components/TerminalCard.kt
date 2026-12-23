package com.aghielaan22.shambo.ui.components

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.ButtonColors
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Text
import androidx.compose.material3.TextFieldDefaults
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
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
    focusedContainerColor = glassFieldContainer(palette, focused = true),
    unfocusedContainerColor = glassFieldContainer(palette, focused = false),
    focusedLabelColor = palette.primary,
    unfocusedLabelColor = palette.muted
)

@Composable
internal fun glassTextFieldColors(palette: TerminalPalette) = TextFieldDefaults.colors(
    focusedTextColor = palette.text,
    unfocusedTextColor = palette.text,
    cursorColor = palette.primary,
    focusedContainerColor = Color.Transparent,
    unfocusedContainerColor = Color.Transparent,
    focusedIndicatorColor = palette.primary,
    unfocusedIndicatorColor = Color.Transparent,
    focusedPlaceholderColor = palette.muted,
    unfocusedPlaceholderColor = palette.muted
)

@Composable
private fun glassFieldContainer(palette: TerminalPalette, focused: Boolean): Color {
    val g = LocalAppearance.current.glass
    return if (!g.enabled) {
        palette.panel.copy(alpha = if (focused) 0.96f else 0.88f)
    } else {
        val base = if (focused) 0.28f else 0.18f
        palette.panel.copy(alpha = (base + g.opacity * 0.24f).coerceIn(0.18f, 0.52f))
    }
}

@Composable
internal fun glassButtonColors(palette: TerminalPalette): ButtonColors {
    val g = LocalAppearance.current.glass
    val alpha = if (g.enabled) (0.72f + g.opacity * 0.24f).coerceIn(0.72f, 0.96f) else 1f
    return ButtonDefaults.buttonColors(
        containerColor = palette.primary.copy(alpha = alpha),
        contentColor = palette.background
    )
}

@Composable
internal fun glassOutlinedButtonColors(palette: TerminalPalette): ButtonColors {
    val g = LocalAppearance.current.glass
    val container = if (g.enabled) {
        palette.panel.copy(alpha = (0.20f + g.opacity * 0.26f).coerceIn(0.20f, 0.50f))
    } else {
        palette.panel.copy(alpha = 0.88f)
    }
    return ButtonDefaults.outlinedButtonColors(
        containerColor = container,
        contentColor = palette.text
    )
}

@Composable
internal fun glassOutlinedButtonBorder(palette: TerminalPalette): BorderStroke =
    BorderStroke(1.dp, palette.line.copy(alpha = 0.85f))

@Composable
internal fun GlassAlertDialog(
    palette: TerminalPalette,
    title: String,
    onDismissRequest: () -> Unit,
    confirmButton: @Composable () -> Unit,
    dismissButton: (@Composable () -> Unit)? = null,
    content: @Composable ColumnScope.() -> Unit
) {
    Dialog(
        onDismissRequest = onDismissRequest,
        properties = DialogProperties(usePlatformDefaultWidth = true)
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .glassSurface(palette, minimumOpacity = 0.72f, elevationMultiplier = 1.2f)
                .padding(18.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            Text(
                text = title,
                color = palette.primary,
                style = MaterialTheme.typography.titleMedium
            )
            content()
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.End,
                verticalAlignment = Alignment.CenterVertically
            ) {
                dismissButton?.invoke()
                confirmButton()
            }
        }
    }
}
