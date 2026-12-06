package com.aghielaan22.shambo.tools

import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.text.selection.SelectionContainer
import androidx.compose.material3.Button
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.aghielaan22.shambo.ui.components.TerminalCard
import com.aghielaan22.shambo.ui.theme.TerminalPalette

private val keypad = listOf("7", "8", "9", "÷", "4", "5", "6", "×", "1", "2", "3", "-", "0", ".", "=", "+")

@Composable
internal fun CalculatorScreen(palette: TerminalPalette) {
    var expression by rememberSaveable { mutableStateOf("") }
    var evaluated by rememberSaveable { mutableStateOf(false) }
    var error by rememberSaveable { mutableStateOf<String?>(null) }
    val displayScroll = rememberScrollState()
    LaunchedEffect(expression, displayScroll.maxValue) { displayScroll.scrollTo(displayScroll.maxValue) }

    TerminalCard("Calculator", palette) {
        SelectionContainer {
            Text(
                expression.ifEmpty { "0" },
                modifier = Modifier.fillMaxWidth().horizontalScroll(displayScroll),
                style = MaterialTheme.typography.headlineMedium,
                maxLines = 1
            )
        }
        error?.let { Text(it, color = MaterialTheme.colorScheme.error) }
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.End) {
            TextButton(onClick = {
                expression = ""
                evaluated = false
                error = null
            }) { Text("Clear") }
            TextButton(onClick = {
                expression = expression.dropLast(1)
                evaluated = false
                error = null
            }) { Text("Delete") }
        }
        keypad.chunked(4).forEach { row ->
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                row.forEach { label ->
                    val modifier = Modifier.weight(1f).heightIn(min = 52.dp)
                    if (label == "=") {
                        Button(
                            enabled = expression.isNotEmpty(), modifier = modifier, contentPadding = PaddingValues(0.dp),
                            onClick = {
                                error = try {
                                    expression = Calculator.evaluate(expression).stripTrailingZeros().toPlainString()
                                    evaluated = true
                                    null
                                } catch (_: ArithmeticException) {
                                    "Cannot divide by zero."
                                } catch (_: IllegalArgumentException) {
                                    "Complete the calculation."
                                }
                            }
                        ) { Text(label) }
                    } else {
                        OutlinedButton(onClick = {
                            val key = label.single()
                            val start = if (evaluated && (key == '.' || key.isDigit())) "" else expression
                            expression = Calculator.append(start, key)
                            evaluated = false
                            error = null
                        }, modifier = modifier, contentPadding = PaddingValues(0.dp)) { Text(label) }
                    }
                }
            }
        }
    }
}
