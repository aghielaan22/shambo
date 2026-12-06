package com.aghielaan22.shambo.money

import java.time.LocalDate

internal data class ReceiptDraft(val sen: Long?, val date: LocalDate?)

private val totalLabel = Regex(
    """^\s*(grand[ \t]+total|amount[ \t]+(?:due|paid)|total[ \t]+(?:due|paid)|jumlah[ \t]+(?:keseluruhan|bayaran)|total|jumlah)\b[ \t:=]*""",
    RegexOption.IGNORE_CASE
)
private val amountOnly = Regex("""(?:(RM|MYR)[ \t]*)?([0-9][0-9,.]*)(?:[ \t]*(RM|MYR))?""", RegexOption.IGNORE_CASE)
private val foreignCurrency = Regex("""\b(?:SGD|USD|EUR|GBP|IDR|THB|JPY|AUD|CNY|HKD|KRW)\b|[$€£¥]""", RegexOption.IGNORE_CASE)
private val dateToken = Regex("""(?<!\d)(\d{4}-\d{2}-\d{2}|\d{1,2}[/-]\d{1,2}[/-]\d{4})(?!\d)""")

internal fun receiptDraft(text: String): ReceiptDraft {
    val lines = text.lineSequence().map(String::trim).filter(String::isNotBlank).toList()
    val totals = lines.mapIndexedNotNull { index, line ->
        val label = totalLabel.find(line) ?: return@mapIndexedNotNull null
        val remainder = line.substring(label.range.last + 1).trim().ifBlank { lines.getOrNull(index + 1).orEmpty() }
        val parsed = amountOnly.matchEntire(remainder) ?: return@mapIndexedNotNull null
        val sen = parseSen(parsed.groupValues[2]) ?: return@mapIndexedNotNull null
        val priority = if (label.groupValues[1].any(Char::isWhitespace)) 1 else 0
        priority to sen
    }
    val highest = totals.maxOfOrNull { it.first }
    val amount = if (foreignCurrency.containsMatchIn(text)) null
        else totals.filter { it.first == highest }.map { it.second }.distinct().singleOrNull()
    val date = dateToken.findAll(text).mapNotNull { match ->
        runCatching {
            if (match.value.indexOf('-') == 4) LocalDate.parse(match.value)
            else {
                val (day, month, year) = match.value.split('/', '-').map(String::toInt)
                LocalDate.of(year, month, day)
            }
        }.getOrNull()
    }.distinct().toList().singleOrNull()
    return ReceiptDraft(amount, date)
}
