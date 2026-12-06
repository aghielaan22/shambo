package com.aghielaan22.shambo.money

import java.math.BigDecimal
import java.text.NumberFormat
import java.time.LocalDate
import java.time.YearMonth
import java.util.Locale

internal enum class MoneyKind(val label: String) { EXPENSE("Expense"), INCOME("Income") }

internal data class Transaction(
    val id: String,
    val kind: MoneyKind,
    val sen: Long,
    val title: String,
    val category: String,
    val date: LocalDate,
    val receiptId: String = ""
)

internal data class MoneyLedger(
    val entries: List<Transaction> = emptyList(),
    val budgets: Map<YearMonth, Long> = emptyMap(),
    val categoryBudgets: Map<YearMonth, List<CategoryBudget>> = emptyMap()
) {
    fun save(entry: Transaction): MoneyLedger {
        require(entry.receiptId.isEmpty() || entries.none { it.receiptId == entry.receiptId && it.id != entry.id }) {
            "This receipt already has an expense."
        }
        return copy(entries = entries.filterNot { it.id == entry.id } + entry)
    }

    fun remove(id: String) = copy(entries = entries.filterNot { it.id == id })

    fun setBudget(month: YearMonth, sen: Long?) =
        copy(budgets = if (sen == null) budgets - month else budgets + (month to sen))

    fun setCategoryBudget(month: YearMonth, category: String, sen: Long?): MoneyLedger {
        val name = category.trim()
        require(name.isNotBlank() && name.length <= MAX_CATEGORY_LENGTH)
        require(sen == null || sen in 1..MAX_AMOUNT_SEN)
        val limits = categoryBudgets[month].orEmpty().filterNot { categoryKey(it.name) == categoryKey(name) }
        val updated = if (sen == null) limits else limits + CategoryBudget(name, sen)
        return copy(categoryBudgets = if (updated.isEmpty()) categoryBudgets - month else categoryBudgets + (month to updated))
    }

    fun month(month: YearMonth): MoneyMonth {
        val rows = entries.filter { YearMonth.from(it.date) == month }.sortedByDescending { it.date }
        val expenses = rows.filter { it.kind == MoneyKind.EXPENSE }
        val spending = expenses.groupBy { categoryKey(it.category) }
        val limits = categoryBudgets[month].orEmpty().associateBy { categoryKey(it.name) }
        val categories = (spending.keys + limits.keys).map { key ->
            val entries = spending[key].orEmpty()
            val limit = limits[key]
            CategorySpending(limit?.name ?: entries.first().category, entries.sumOf { it.sen }, limit?.sen)
        }.sortedWith(compareByDescending<CategorySpending> { it.spent }.thenBy { categoryKey(it.name) })
        return MoneyMonth(
            rows, budgets[month],
            rows.filter { it.kind == MoneyKind.INCOME }.sumOf { it.sen },
            expenses.sumOf { it.sen },
            categories
        )
    }
}

internal data class CategoryBudget(val name: String, val sen: Long)

internal data class CategorySpending(val name: String, val spent: Long, val limit: Long?) {
    val remaining get() = limit?.minus(spent)
}

internal data class MoneyMonth(
    val entries: List<Transaction>, val budget: Long?, val income: Long, val expenses: Long,
    val categories: List<CategorySpending>
) {
    val net get() = income - expenses
    val remaining get() = budget?.minus(expenses)
}

internal const val MAX_AMOUNT_SEN = 99_999_999_999L
internal const val MAX_CATEGORY_LENGTH = 40
internal val expenseCategories = listOf("Food", "Transport", "Shopping", "Bills")

internal fun categoryKey(name: String): String = name.trim().lowercase(Locale.ROOT)

private val plainAmount = Regex("""(?:[0-9]{1,9}|[0-9]{1,3}(?:,[0-9]{3}){1,2})(?:\.[0-9]{1,2})?""")

internal fun parseSen(input: String): Long? {
    val amount = input.trim()
    if (!plainAmount.matches(amount)) return null
    return BigDecimal(amount.replace(",", "")).movePointRight(2).longValueExact().takeIf { it in 1..MAX_AMOUNT_SEN }
}

internal fun amountInput(sen: Long): String = BigDecimal.valueOf(sen, 2).toPlainString()

internal fun formatRm(sen: Long): String = with(NumberFormat.getNumberInstance(Locale.US)) {
    minimumFractionDigits = 2
    maximumFractionDigits = 2
    val sign = if (sen < 0) "−" else ""
    "${sign}RM ${format(BigDecimal.valueOf(sen, 2).abs())}"
}

internal data class BillSplit(val regularShare: Long, val extraSenPeople: Int)

internal fun splitBill(sen: Long, people: Int): BillSplit {
    require(sen > 0 && people in 1..100)
    return BillSplit(sen / people, (sen % people).toInt())
}
