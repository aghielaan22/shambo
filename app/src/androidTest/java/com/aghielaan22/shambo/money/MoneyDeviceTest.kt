package com.aghielaan22.shambo.money

import androidx.test.ext.junit.runners.AndroidJUnit4
import java.time.LocalDate
import java.time.YearMonth
import org.junit.Assert.assertEquals
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class MoneyDeviceTest {
    @Test
    fun legacyLedgerLoadsWithoutCategoryBudgets() {
        val legacy = """{"entries":[],"budgets":{"2027-03":6500}}"""
        val ledger = MoneyJson.decode(legacy)
        assertEquals(6_500L, ledger.month(YearMonth.of(2027, 3)).budget)
        assertEquals(emptyMap<YearMonth, List<CategoryBudget>>(), ledger.categoryBudgets)
    }

    @Test
    fun jsonKeepsExactSenAndTheOriginalReceiptLink() {
        val date = LocalDate.of(2027, 3, 5)
        val ledger = MoneyLedger(
            listOf(Transaction("line", MoneyKind.EXPENSE, 1_333, "Bakery", "Food", date, "photo")),
            mapOf(YearMonth.from(date) to 6_500L),
            mapOf(YearMonth.from(date) to listOf(CategoryBudget("Food", 3_000L)))
        )
        assertEquals(ledger, MoneyJson.decode(MoneyJson.encode(ledger)))
    }
}
