package com.aghielaan22.shambo.console

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.input.key.KeyEventType
import androidx.compose.ui.input.key.key
import androidx.compose.ui.input.key.onPreviewKeyEvent
import androidx.compose.ui.input.key.type
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.aghielaan22.shambo.ui.components.TerminalCard
import com.aghielaan22.shambo.ui.components.terminalFieldColors
import com.aghielaan22.shambo.ui.theme.TerminalPalette

@Composable
internal fun ConsolePanel(
    palette: TerminalPalette,
    state: ConsoleState,
    suggestions: List<String>,
    onInputChange: (String) -> Unit,
    onRun: () -> Unit,
    onPrevious: () -> Unit,
    onNext: () -> Unit
) {
    TerminalCard(title = "Command line", palette = palette) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            OutlinedTextField(
                value = state.input,
                onValueChange = onInputChange,
                modifier = Modifier.weight(1f).onPreviewKeyEvent { event ->
                    when {
                        event.type != KeyEventType.KeyDown -> false
                        event.key == Key.DirectionUp && state.history.isNotEmpty() -> {
                            onPrevious()
                            true
                        }
                        event.key == Key.DirectionDown && state.historyPosition >= 0 -> {
                            onNext()
                            true
                        }
                        else -> false
                    }
                },
                label = { Text("Launcher command") },
                singleLine = true,
                keyboardOptions = KeyboardOptions(imeAction = ImeAction.Done),
                keyboardActions = KeyboardActions(onDone = { onRun() }),
                colors = terminalFieldColors(palette)
            )

            Button(
                onClick = onRun,
                shape = RoundedCornerShape(5.dp),
                colors = ButtonDefaults.buttonColors(
                    containerColor = palette.primary,
                    contentColor = palette.background
                )
            ) {
                Text("Run")
            }
        }

        if (suggestions.isNotEmpty()) {
            CommandChoices("Suggestions", suggestions, palette, onInputChange)
        }

        if (state.history.isNotEmpty()) {
            CommandChoices("Recent input", state.history.takeLast(3).asReversed(), palette, onInputChange)
        }

        if (state.output.isNotBlank()) {
            Text(
                text = state.output,
                color = palette.secondary,

                fontSize = 12.sp,
                modifier = Modifier
                    .fillMaxWidth()
                    .background(palette.background, RoundedCornerShape(5.dp))
                    .padding(10.dp)
            )
        }
    }
}

@Composable
private fun CommandChoices(
    label: String,
    choices: List<String>,
    palette: TerminalPalette,
    onSelect: (String) -> Unit
) {
    Column {
        Text(label, color = palette.muted, fontSize = 11.sp)
        choices.forEach { choice ->
            TextButton(onClick = { onSelect(choice) }) {
                Text("> $choice", color = palette.secondary)
            }
        }
    }
}
