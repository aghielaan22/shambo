package com.aghielaan22.shambo.money

import com.aghielaan22.shambo.features.FeatureRequest
import java.time.LocalDate
import java.time.YearMonth
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertThrows
import org.junit.Test

class MoneyTest {
    private val march = YearMonth.of(2027, 3)
    private val lunch = Transaction("lunch", MoneyKind.EXPENSE, 1_290, "Lunch", "Food", march.atDay(2), "photo")
    private val fare = Transaction("fare", MoneyKind.EXPENSE, 500, "Train", "Transport", march.atDay(3))

    @Test
    fun convertsAmountsToExactSenAndRejectsMisformattedNumbers() {
        assertEquals(123_456L, parseSen(" 1,234.56 "))
        assertEquals(10L, parseSen("0.10"))
        assertEquals(99_999_999_999L, parseSen("999999999.99"))
        assertEquals("−RM 1.00", formatRm(-100))
        listOf("0", "-1", "1.001", "12,5", "1e3", "١٢", "1,000,000,000").forEach { assertNull(it, parseSen(it)) }
    }

    @Test
    fun totalsAndBudgetAreIsolatedByMonthAndCategory() {
        val salary = Transaction("income", MoneyKind.INCOME, 10_000, "Payment", "Freelance", march.atDay(1))
        val earlier = fare.copy(id = "earlier", date = march.minusMonths(1).atEndOfMonth())
        val ledger = MoneyLedger(listOf(lunch, fare, salary, earlier)).setBudget(march, 1_500)
        val snapshot = ledger.month(march)
        assertEquals(1_790L, snapshot.expenses)
        assertEquals(10_000L, snapshot.income)
        assertEquals(8_210L, snapshot.net)
        assertEquals(-290L, snapshot.remaining)
        assertEquals(listOf(CategorySpending("Food", 1_290L, null), CategorySpending("Transport", 500L, null)), snapshot.categories)
        assertEquals(500L, ledger.month(march.minusMonths(1)).expenses)
        assertNull(ledger.setBudget(march, null).month(march).remaining)
    }

    @Test
    fun categoryLimitsMatchCaseInsensitivelyAndRemainIndependentOfOverallBudget() {
        val ledger = MoneyLedger(listOf(lunch, fare, lunch.copy(id = "snack", sen = 100, category = "FOOD")))
            .setBudget(march, 2_000)
            .setCategoryBudget(march, " food ", 1_000)
            .setCategoryBudget(march, "Shopping", 600)
            .setCategoryBudget(march.plusMonths(1), "Food", 500)
        val food = ledger.month(march).categories.first()
        assertEquals(CategorySpending("food", 1_390L, 1_000L), food)
        assertEquals(-390L, food.remaining)
        assertEquals(110L, ledger.month(march).remaining)
        assertEquals(CategorySpending("Shopping", 0, 600), ledger.month(march).categories.last())
        assertEquals(500L, ledger.month(march.plusMonths(1)).categories.single().remaining)
        assertNull(ledger.setCategoryBudget(march, "FOOD", null).month(march).categories.first().limit)
    }

    @Test
    fun editingAndRetryingDoNotDuplicateAReceiptExpense() {
        val ledger = MoneyLedger().save(lunch)
        assertEquals(listOf(lunch), ledger.save(lunch).entries)
        val edited = lunch.copy(sen = 1_299, category = "Dining")
        assertEquals(listOf(edited), ledger.save(edited).entries)
        assertThrows(IllegalArgumentException::class.java) { ledger.save(lunch.copy(id = "other")) }
        assertEquals(emptyList<Transaction>(), ledger.remove(lunch.id).entries)
    }

    @Test
    fun strongerReceiptLabelsWinAndMalaysiaDatesAreDayFirst() {
        val draft = receiptDraft("2027-03-05\nSUBTOTAL RM 24.00\nTOTAL RM 24.00\nJUMLAH KESELURUHAN\nRM 25.20\nCASH RM 30.00")
        assertEquals(2_520L, draft.sen)
        assertEquals(LocalDate.of(2027, 3, 5), draft.date)
        assertEquals(LocalDate.of(2027, 3, 5), receiptDraft("05/03/2027\nTotal 12.50").date)
    }

    @Test
    fun leavesConflictingTotalsAndForeignCurrencyForManualReview() {
        assertNull(receiptDraft("Total 5.50\nTotal 10.50").sen)
        assertNull(receiptDraft("Amount due USD 13.20\nTotal 13.20").sen)
        assertNull(receiptDraft("Subtotal RM 11.00\nCash RM 20.00").sen)
        assertNull(receiptDraft("TOTAL TAX RM 1.50").sen)
        assertNull(receiptDraft("Date 04/03/2027\nDue 06/03/2027").date)
    }

    @Test
    fun billSharesAddUpEvenWhenTheTotalHasRemainderSen() {
        val split = splitBill(1000, 3)
        assertEquals(BillSplit(333, 1), split)
        assertEquals(1000L, split.regularShare * 3 + split.extraSenPeople)
        assertEquals(BillSplit(0, 1), splitBill(1, 3))
    }

    @Test
    fun newToolsAreReachableThroughFeatureCommands() {
        assertEquals(FeatureRequest.Money, FeatureRequest.parse("money", ""))
        assertEquals(FeatureRequest.SplitBill, FeatureRequest.parse("split", ""))
        assertEquals(FeatureRequest.Settings, FeatureRequest.parse("settings", ""))
        assertEquals(FeatureRequest.Invalid("money"), FeatureRequest.parse("money", "extra"))
    }
}
