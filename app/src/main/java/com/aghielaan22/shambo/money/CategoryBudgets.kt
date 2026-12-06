package com.aghielaan22.shambo.money

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.FilterChip
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.aghielaan22.shambo.features.Entry
import com.aghielaan22.shambo.ui.components.TerminalCard
import com.aghielaan22.shambo.ui.theme.TerminalPalette

@Composable
internal fun CategoryBudgets(
    categories: List<CategorySpending>,
    palette: TerminalPalette,
    onEdit: (String) -> Unit
) {
    TerminalCard("Spending by category", palette) {
        if (categories.isEmpty()) Text("Set a limit to plan your spending in a category.")
        categories.forEach { category ->
            val remaining = category.remaining
            MoneyLine(category.name, formatRm(category.spent))
            if (remaining != null && category.limit != null) {
                LinearProgressIndicator(
                    progress = { (category.spent.toDouble() / category.limit).coerceIn(0.0, 1.0).toFloat() },
                    modifier = Modifier.fillMaxWidth()
                )
                MoneyLine(
                    if (remaining < 0) "Over category limit" else "Left for this category",
                    formatRm(kotlin.math.abs(remaining))
                )
                MoneyLine("Category limit", formatRm(category.limit))
            }
            TextButton(onClick = { onEdit(category.name) }) {
                Text(if (category.limit == null) "Set limit for ${category.name}" else "Edit limit for ${category.name}")
            }
        }
        OutlinedButton(onClick = { onEdit("") }) { Text("Set category limit") }
    }
}

@Composable
internal fun CategoryBudgetEditor(
    initialCategory: String,
    categories: List<CategorySpending>,
    palette: TerminalPalette,
    busy: Boolean,
    error: String?,
    onClose: () -> Unit,
    onSave: (String, Long?) -> Unit
) {
    var name by rememberSaveable { mutableStateOf(initialCategory) }
    val limit = categories.firstOrNull { categoryKey(it.name) == categoryKey(name) }?.limit
    var input by rememberSaveable { mutableStateOf(limit?.let(::amountInput).orEmpty()) }
    val amount = parseSen(input)
    AlertDialog(
        onDismissRequest = { if (!busy) onClose() },
        title = { Text("Monthly category limit") },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                if (initialCategory.isEmpty()) {
                    Entry(name, "Category", palette) { name = it.take(MAX_CATEGORY_LENGTH) }
                    FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        expenseCategories.forEach { category ->
                            FilterChip(
                                selected = categoryKey(name) == categoryKey(category),
                                enabled = !busy,
                                onClick = { name = category },
                                label = { Text(category) }
                            )
                        }
                    }
                } else Text(initialCategory)
                AmountField(input, "Limit (RM)", palette) { input = it }
                if (error != null) Text(error, color = MaterialTheme.colorScheme.error)
                if (limit != null) {
                    MoneyLine("Current limit", formatRm(limit))
                    TextButton(enabled = !busy, onClick = { onSave(name, null) }) { Text("Remove limit") }
                }
            }
        },
        confirmButton = {
            TextButton(enabled = !busy && amount != null && name.isNotBlank(), onClick = {
                amount?.let { onSave(name, it) }
            }) { Text("Save") }
        },
        dismissButton = { TextButton(enabled = !busy, onClick = onClose) { Text("Cancel") } }
    )
}
