package com.aghielaan22.shambo.features

import androidx.compose.foundation.layout.Box
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue

@Composable
internal fun SourceLinePicker(text: String, label: String, onPick: (String) -> Unit) {
    val lines = remember(text) { text.lineSequence().map(String::trim).filter(String::isNotBlank).take(40).toList() }
    if (lines.isEmpty()) return
    var expanded by remember { mutableStateOf(false) }
    Box {
        TextButton(onClick = { expanded = true }) { Text(label) }
        DropdownMenu(expanded = expanded, onDismissRequest = { expanded = false }) {
            lines.forEach { line ->
                DropdownMenuItem(text = { Text(line.take(120)) }, onClick = {
                    onPick(line)
                    expanded = false
                })
            }
        }
    }
}
