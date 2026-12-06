package com.aghielaan22.shambo.handoff

import java.time.DateTimeException
import java.time.LocalDate
import java.time.LocalTime
import java.util.Locale

internal data class HandoffEvidence(val field: String, val line: String, val matched: String)

internal data class HandoffSuggestion(
    val title: String,
    val date: LocalDate?,
    val time: LocalTime?,
    val location: String,
    val evidence: List<HandoffEvidence>
)

internal fun suggestHandoff(text: String, preferredTitle: String = ""): HandoffSuggestion {
    val lines = text.lineSequence().map(String::trim).filter(String::isNotBlank).toList()
    val contentLines = lines.filterNot { it.startsWith("https://", true) || it.startsWith("http://", true) }
    val date = if (contentLines.any(::hasAmbiguousDate)) null
        else contentLines.flatMap(::datesIn).distinctBy { it.value }.singleOrNull()
    val time = if (contentLines.any { explicitTimeZone.containsMatchIn(it) || timeRange.containsMatchIn(it) }) {
        null
    } else {
        contentLines.flatMap(::timesIn).distinctBy { it.value }.singleOrNull()
    }
    val locations = lines.mapIndexedNotNull { index, line ->
        val label = locationLabel.find(line)
        if (label != null) {
            val value = line.substring(label.range.last + 1).split(nextScheduleField, limit = 2).first().trim()
            val following = lines.getOrNull(index + 1)
            when {
                value.isNotBlank() -> Candidate(value, line, value)
                following != null && !isScheduleLine(following) && !locationLabel.containsMatchIn(following) ->
                    Candidate(following, following, following)
                else -> null
            }
        } else null
    }
    val addresses = locations.ifEmpty {
        lines.filter {
            !it.startsWith("https://", true) && !it.startsWith("http://", true) &&
                (streetPrefix.containsMatchIn(it) || numberedStreet.containsMatchIn(it))
        }.map { Candidate(it, it, it) }
    }
    val location = addresses.distinctBy { it.value.lowercase(Locale.ROOT) }.singleOrNull()
    val obviousTitle = preferredTitle.trim().takeUnless { it.equals("Photo", true) || it.equals("Recovered photo", true) }
    val title = obviousTitle?.takeIf(String::isNotBlank) ?: lines.firstOrNull {
        it.any(Char::isLetter) && it != location?.line && it != date?.line && it != time?.line &&
            !isScheduleLine(it) && !locationLabel.containsMatchIn(it) && !it.contains("://")
    }.orEmpty()

    return HandoffSuggestion(
        title = title.take(80),
        date = date?.value,
        time = time?.value,
        location = location?.value.orEmpty().take(160),
        evidence = listOfNotNull(
            date?.evidence("Date"),
            time?.evidence("Start time"),
            location?.evidence("Location")
        )
    )
}

private data class Candidate<T>(val value: T, val line: String, val matched: String) {
    fun evidence(field: String) = HandoffEvidence(field, line, matched)
}

private val monthNames = listOf(
    listOf("jan", "january", "januari"),
    listOf("feb", "february", "februari"),
    listOf("mar", "march", "mac", "maret"),
    listOf("apr", "april"),
    listOf("may", "mei"),
    listOf("jun", "june", "juni"),
    listOf("jul", "july", "julai", "juli"),
    listOf("aug", "august", "ogos", "agustus", "ags"),
    listOf("sep", "sept", "september"),
    listOf("oct", "october", "okt", "oktober"),
    listOf("nov", "november"),
    listOf("dec", "december", "dis", "disember", "des", "desember")
).flatMapIndexed { index, names -> names.map { it to index + 1 } }.toMap()
private val monthPattern = monthNames.keys.sortedByDescending(String::length).joinToString("|", "(", ")")
private val dayFirst = Regex(
    """\b(\d{1,2})(?:st|nd|rd|th)?\s+$monthPattern[.,]?[ \t]+(\d{4})\b""", RegexOption.IGNORE_CASE
)
private val monthFirst = Regex(
    """\b$monthPattern\s+(\d{1,2})(?:st|nd|rd|th)?[,]?[ \t]+(\d{4})\b""", RegexOption.IGNORE_CASE
)
private val iso = Regex("""(?<![\d/.-])(\d{4})([-/.])(\d{1,2})\2(\d{1,2})(?![\d/.-])""")
private val numeric = Regex("""(?<![\d/.-])(\d{1,2})([-/.])(\d{1,2})\2(\d{4})(?![\d/.-])""")

private fun datesIn(line: String): List<Candidate<LocalDate>> {
    return buildList {
        fun candidate(year: Int, month: Int, day: Int, match: MatchResult) {
            try {
                if (year in 1900..2200) add(Candidate(LocalDate.of(year, month, day), line, match.value))
            } catch (_: DateTimeException) {
                // Invalid dates stay unset.
            }
        }
        iso.findAll(line).forEach {
            candidate(it.groupValues[1].toInt(), it.groupValues[3].toInt(), it.groupValues[4].toInt(), it)
        }
        numeric.findAll(line).forEach {
            val first = it.groupValues[1].toInt()
            val second = it.groupValues[3].toInt()
            val year = it.groupValues[4].toInt()
            when {
                first > 12 || first == second -> candidate(year, second, first, it)
                second > 12 -> candidate(year, first, second, it)
            }
        }
        dayFirst.findAll(line).forEach {
            val month = monthNames.getValue(it.groupValues[2].lowercase(Locale.ROOT))
            candidate(it.groupValues[3].toInt(), month, it.groupValues[1].toInt(), it)
        }
        monthFirst.findAll(line).forEach {
            val month = monthNames.getValue(it.groupValues[1].lowercase(Locale.ROOT))
            candidate(it.groupValues[3].toInt(), month, it.groupValues[2].toInt(), it)
        }
    }
}

private val dateRange = Regex(
    """\b\d{1,2}\s*(?:[-–—]|to|hingga)\s*\d{1,2}\s+$monthPattern\b""", RegexOption.IGNORE_CASE
)
private val timeRange = Regex(
    """(?<![\d:])\d{1,2}(?:[:.]\d{2})?\s*(?:[-–—]|to|hingga)\s*\d{1,2}(?:[:.]\d{2})?\s*(?:a\.?m\.?|p\.?m\.?|pagi|tengah hari|petang|malam)\b""",
    RegexOption.IGNORE_CASE
)
private val markedClock = Regex(
    """(?<![\d:.])(1[0-2]|0?[1-9])(?:[:.]([0-5]\d))?\s*(a\.?m\.?|p\.?m\.?|pagi|tengah hari|petang|malam)(?!\w)""",
    RegexOption.IGNORE_CASE
)
private val clock24 = Regex("""(?<![\d:\w])([01]?\d|2[0-3]):([0-5]\d)(?![\d:\w])""")
private val explicitTimeZone = Regex(
    """\b(?:UTC|GMT|MYT|SGT|PST|PDT|EST|EDT|CET|CEST|JST|KST)\b|(?:\d{1,2}:\d{2})\s*[+-]\d{2}:?\d{2}\b""",
    RegexOption.IGNORE_CASE
)
private val locationLabel = Regex("""^(?:venue|location|address|lokasi|tempat|alamat)\b\s*[:：–-]\s*""", RegexOption.IGNORE_CASE)
private val streetPrefix = Regex("""^(?:\d+[\p{L}]?(?:\s*[-/]\s*\d+)?[\s,]+)?(?:jalan|lorong|persiaran|lebuh|lebuhraya|lrg\.?|jln\.?)\s+\S""", RegexOption.IGNORE_CASE)
private val numberedStreet = Regex("""^\d+[A-Z]?\s+.+\b(?:street|road|avenue|lane|drive|boulevard|st\.|rd\.|ave\.)(?:\s|,|$)""", RegexOption.IGNORE_CASE)
private val scheduleLabel = Regex("""^(?:date|time|start|tarikh|masa|waktu)\b\s*[:：–-]""", RegexOption.IGNORE_CASE)
private val nextScheduleField = Regex(
    """[\s|;,]+(?=(?:date|time|start|tarikh|masa|waktu)\b\s*[:：])""", RegexOption.IGNORE_CASE
)

private fun hasAmbiguousDate(line: String): Boolean = dateRange.containsMatchIn(line) || numeric.findAll(line).any {
    val first = it.groupValues[1].toInt()
    val second = it.groupValues[3].toInt()
    first in 1..12 && second in 1..12 && first != second
}

private fun timesIn(line: String): List<Candidate<LocalTime>> {
    val marked = markedClock.findAll(line).toList()
    val candidates = marked.map {
        val period = it.groupValues[3].lowercase(Locale.ROOT).replace(".", "")
        val hour = it.groupValues[1].toInt() % 12 + if (period == "am" || period == "pagi") 0 else 12
        Candidate(LocalTime.of(hour, it.groupValues[2].toIntOrNull() ?: 0), line, it.value)
    }
    return candidates + clock24.findAll(line).filterNot { match ->
        marked.any { match.range.first in it.range }
    }.map {
        Candidate(LocalTime.of(it.groupValues[1].toInt(), it.groupValues[2].toInt()), line, it.value)
    }.toList()
}

private fun isScheduleLine(line: String) =
    scheduleLabel.containsMatchIn(line) || hasAmbiguousDate(line) || datesIn(line).isNotEmpty() || timesIn(line).isNotEmpty()
