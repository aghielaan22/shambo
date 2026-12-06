package com.aghielaan22.shambo.money

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.aghielaan22.shambo.features.SavedItem
import com.aghielaan22.shambo.ui.components.TerminalCard
import com.aghielaan22.shambo.ui.theme.TerminalPalette
import java.time.LocalDate
import java.time.YearMonth
import java.time.format.DateTimeFormatter
import java.time.format.FormatStyle
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.launch

@Composable
internal fun MoneyScreen(
    store: MoneyStore, receipt: SavedItem?, savedItems: List<SavedItem>, palette: TerminalPalette,
    initialMonth: String?, onBack: () -> Unit, onOpenReceipt: (String, String) -> Unit, onSplitBill: (String) -> Unit
) {
    val ledger by store.data.collectAsState()
    val scope = rememberCoroutineScope()
    var reload by remember { mutableIntStateOf(0) }
    var error by remember { mutableStateOf<String?>(null) }
    var busy by remember { mutableStateOf(false) }
    var selectedMonth by rememberSaveable { mutableStateOf(initialMonth ?: YearMonth.now().toString()) }
    var editId by rememberSaveable { mutableStateOf<String?>(null) }
    var adding by rememberSaveable { mutableStateOf(receipt != null) }
    var budgetOpen by rememberSaveable { mutableStateOf(false) }
    var categoryBudget by rememberSaveable { mutableStateOf<String?>(null) }
    var shown by rememberSaveable(selectedMonth) { mutableIntStateOf(24) }
    val month = YearMonth.parse(selectedMonth)

    LaunchedEffect(store, reload) {
        try {
            store.load()
        } catch (failure: CancellationException) {
            throw failure
        } catch (_: Exception) {
            error = "Could not load Money data. Try again."
        }
    }

    fun change(update: (MoneyLedger) -> MoneyLedger, done: () -> Unit) {
        if (busy) return
        busy = true
        error = null
        scope.launch {
            try {
                store.change(update)
                done()
            } catch (failure: CancellationException) {
                throw failure
            } catch (failure: IllegalArgumentException) {
                error = failure.message ?: "Check the transaction and try again."
            } catch (_: Exception) {
                error = "Could not save Money data. Try again."
            } finally {
                busy = false
            }
        }
    }

    if (error != null) Text(error.orEmpty(), color = MaterialTheme.colorScheme.error)
    val current = ledger
    if (current == null) {
        if (error == null) Text("Loading Money…")
        else OutlinedButton(onClick = { error = null; reload++ }) { Text("Retry") }
        return
    }
    val linked = current.entries.firstOrNull { receipt != null && it.receiptId == receipt.id }
    val editing = if (adding) linked else current.entries.firstOrNull { it.id == editId }
    if (adding || editing != null) {
        val sourceId = editing?.receiptId ?: receipt?.id.orEmpty()
        val source = savedItems.firstOrNull { it.id == sourceId } ?: receipt
        fun closeEditor() {
            if (receipt != null && adding) onBack()
            else { adding = false; editId = null; error = null }
        }
        BackHandler { if (!busy) closeEditor() }
        val today = LocalDate.now()
        val defaultDate = if (YearMonth.from(today) == month || receipt != null) today else month.atDay(1)
        key(editing?.id ?: sourceId) {
            TransactionEditor(
                existing = editing, receipt = source, defaultDate = defaultDate, palette = palette, busy = busy,
                onCancel = ::closeEditor,
                onSave = { entry ->
                    change({ it.save(entry) }) {
                        selectedMonth = YearMonth.from(entry.date).toString()
                        if (receipt != null && adding) onBack()
                        else { adding = false; editId = null }
                    }
                },
                onDelete = { id -> change({ it.remove(id) }, ::closeEditor) }
            )
        }
        return
    }

    val summary = remember(current, month) { current.month(month) }
    TerminalCard("Monthly overview", palette) {
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
            TextButton(onClick = { selectedMonth = month.minusMonths(1).toString() }) { Text("Previous") }
            Text(month.format(DateTimeFormatter.ofPattern("MMM yyyy")), style = MaterialTheme.typography.titleMedium)
            TextButton(onClick = { selectedMonth = month.plusMonths(1).toString() }) { Text("Next") }
        }
        MoneyLine("Income", formatRm(summary.income))
        MoneyLine("Spent", formatRm(summary.expenses))
        MoneyLine("Net", formatRm(summary.net))
        val budget = summary.budget
        if (budget != null) {
            LinearProgressIndicator(
                progress = { (summary.expenses.toDouble() / budget).coerceIn(0.0, 1.0).toFloat() },
                modifier = Modifier.fillMaxWidth()
            )
            val remaining = summary.remaining ?: 0L
            MoneyLine("Budget", formatRm(budget))
            MoneyLine(if (remaining < 0) "Over budget" else "Remaining", formatRm(kotlin.math.abs(remaining)))
        }
        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Button(onClick = { adding = true; error = null }) { Text("Add transaction") }
            OutlinedButton(onClick = { budgetOpen = true; error = null }) { Text(if (budget == null) "Set budget" else "Edit budget") }
            TextButton(onClick = { onSplitBill(selectedMonth) }) { Text("Split bill") }
        }
    }

    CategoryBudgets(summary.categories, palette) { name ->
        error = null
        categoryBudget = name
    }
    TerminalCard("Transactions", palette) {
        if (summary.entries.isEmpty()) Text("No transactions this month.")
        summary.entries.take(shown).forEach { entry ->
            key(entry.id) {
                Row(Modifier.fillMaxWidth().clickable { editId = entry.id; error = null }.padding(vertical = 6.dp),
                    horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                    Column(Modifier.weight(1f)) {
                        Text(entry.title, style = MaterialTheme.typography.titleSmall)
                        Text("${entry.date.format(DateTimeFormatter.ofLocalizedDate(FormatStyle.MEDIUM))} · ${entry.category}",
                            style = MaterialTheme.typography.bodySmall, color = palette.muted)
                    }
                    Text(formatRm(if (entry.kind == MoneyKind.EXPENSE) -entry.sen else entry.sen))
                }
                if (entry.receiptId.isNotBlank() && savedItems.any { it.id == entry.receiptId }) {
                    TextButton(onClick = { onOpenReceipt(entry.receiptId, selectedMonth) }) { Text("View receipt") }
                }
            }
        }
        if (summary.entries.size > shown) TextButton(onClick = { shown += 24 }) { Text("Show more") }
    }

    if (budgetOpen) {
        BudgetEditor(
            initial = current.budgets[month], palette = palette, busy = busy, error = error,
            onClose = { budgetOpen = false; error = null },
            onSave = { amount -> change({ it.setBudget(month, amount) }) { budgetOpen = false } }
        )
    }
    categoryBudget?.let { name ->
        CategoryBudgetEditor(
            name, summary.categories, palette, busy, error,
            onClose = { categoryBudget = null; error = null },
            onSave = { category, amount ->
                change({ it.setCategoryBudget(month, category, amount) }) { categoryBudget = null }
            }
        )
    }
}

@Composable
internal fun MoneyLine(label: String, value: String) {
    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(12.dp), verticalAlignment = Alignment.CenterVertically) {
        Text(label, Modifier.weight(1f))
        Text(value, style = MaterialTheme.typography.titleSmall)
    }
}

@Composable
private fun BudgetEditor(
    initial: Long?, palette: TerminalPalette, busy: Boolean, error: String?, onClose: () -> Unit, onSave: (Long?) -> Unit
) {
    var input by rememberSaveable { mutableStateOf(initial?.let(::amountInput).orEmpty()) }
    val amount = parseSen(input)
    AlertDialog(
        onDismissRequest = { if (!busy) onClose() },
        title = { Text("Monthly spending budget") },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                AmountField(input, "Budget (RM)", palette) { input = it }
                if (error != null) Text(error, color = MaterialTheme.colorScheme.error)
                if (initial != null) TextButton(enabled = !busy, onClick = { onSave(null) }) { Text("Remove budget") }
            }
        },
        confirmButton = { TextButton(enabled = !busy && amount != null, onClick = { amount?.let(onSave) }) { Text("Save") } },
        dismissButton = { TextButton(enabled = !busy, onClick = onClose) { Text("Cancel") } }
    )
}
