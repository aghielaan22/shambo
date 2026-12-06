package com.aghielaan22.shambo.money

import android.app.DatePickerDialog
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.FilterChip
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import com.aghielaan22.shambo.features.Entry
import com.aghielaan22.shambo.features.SavedItem
import com.aghielaan22.shambo.ui.components.TerminalCard
import com.aghielaan22.shambo.ui.components.terminalFieldColors
import com.aghielaan22.shambo.ui.theme.TerminalPalette
import java.time.LocalDate
import java.time.format.DateTimeFormatter
import java.time.format.FormatStyle
import java.util.UUID

@Composable
internal fun TransactionEditor(
    existing: Transaction?, receipt: SavedItem?, defaultDate: LocalDate, palette: TerminalPalette, busy: Boolean,
    onCancel: () -> Unit, onSave: (Transaction) -> Unit, onDelete: (String) -> Unit
) {
    val context = LocalContext.current
    val draft = remember(receipt?.body) { receipt?.let { receiptDraft(it.body) } }
    val linkedId = existing?.receiptId ?: receipt?.id.orEmpty()
    val isReceipt = linkedId.isNotBlank()
    val id = rememberSaveable { existing?.id ?: UUID.randomUUID().toString() }
    var kind by rememberSaveable { mutableStateOf(existing?.kind?.name ?: MoneyKind.EXPENSE.name) }
    var amount by rememberSaveable { mutableStateOf((existing?.sen ?: draft?.sen)?.let(::amountInput).orEmpty()) }
    var title by rememberSaveable {
        mutableStateOf(existing?.title ?: receipt?.let { it.title.trim().take(80).takeUnless { title -> title in setOf("Photo", "Recovered photo") } ?: "Receipt" }.orEmpty())
    }
    var category by rememberSaveable { mutableStateOf(existing?.category ?: "") }
    var date by rememberSaveable { mutableStateOf((existing?.date ?: draft?.date ?: defaultDate).toString()) }
    var confirmDelete by rememberSaveable { mutableStateOf(false) }
    val sen = parseSen(amount)
    val selectedDate = LocalDate.parse(date)
    val types = if (isReceipt) listOf(MoneyKind.EXPENSE) else MoneyKind.entries

    TerminalCard(if (existing == null) "Add transaction" else "Edit transaction", palette) {
        if (receipt != null && existing == null) {
            Text("Check the receipt amount and date before saving.", color = palette.secondary)
        }
        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            types.forEach { value ->
                FilterChip(selected = kind == value.name, onClick = { kind = value.name }, label = { Text(value.label) }, enabled = !busy)
            }
        }
        AmountField(amount, "Amount (RM)", palette) { amount = it }
        Entry(title, "Description", palette) { title = it.take(80) }
        Entry(category, "Category", palette) { category = it.take(MAX_CATEGORY_LENGTH) }
        val suggestions = if (kind == MoneyKind.INCOME.name) listOf("Salary", "Freelance", "Gift") else expenseCategories
        FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
            suggestions.forEach { value ->
                FilterChip(selected = category.equals(value, true), onClick = { category = value }, label = { Text(value) }, enabled = !busy)
            }
        }
        OutlinedButton(enabled = !busy, onClick = {
            DatePickerDialog(context, { _, y, m, d -> date = LocalDate.of(y, m + 1, d).toString() },
                selectedDate.year, selectedDate.monthValue - 1, selectedDate.dayOfMonth).show()
        }) { Text(selectedDate.format(DateTimeFormatter.ofLocalizedDate(FormatStyle.MEDIUM))) }
        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Button(enabled = !busy && sen != null && title.isNotBlank(), onClick = {
                sen?.let { value ->
                    val group = suggestions.firstOrNull { it.equals(category.trim(), true) }
                        ?: category.trim().ifBlank { "Other" }
                    onSave(Transaction(id, MoneyKind.valueOf(kind), value, title.trim(), group, selectedDate, linkedId))
                }
            }) { Text(if (busy) "Saving…" else "Save transaction") }
            TextButton(enabled = !busy, onClick = onCancel) { Text("Cancel") }
            if (existing != null) TextButton(enabled = !busy, onClick = { confirmDelete = true }) { Text("Delete") }
        }
    }
    if (confirmDelete && existing != null) {
        AlertDialog(
            onDismissRequest = { confirmDelete = false },
            title = { Text("Delete transaction?") },
            text = { Text(if (isReceipt) "The original receipt photo stays in Big Brother." else "This removes the transaction from Money.") },
            confirmButton = { TextButton(onClick = { onDelete(existing.id); confirmDelete = false }) { Text("Delete") } },
            dismissButton = { TextButton(onClick = { confirmDelete = false }) { Text("Cancel") } }
        )
    }
}

@Composable
internal fun AmountField(value: String, label: String, palette: TerminalPalette, onChange: (String) -> Unit) {
    val invalid = value.isNotBlank() && parseSen(value) == null
    OutlinedTextField(
        value = value, onValueChange = { onChange(it.take(18)) }, label = { Text(label) },
        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal), singleLine = true,
        isError = invalid, supportingText = if (invalid) { { Text("Enter a positive amount such as 12.50") } } else null,
        colors = terminalFieldColors(palette), modifier = Modifier.fillMaxWidth()
    )
}
