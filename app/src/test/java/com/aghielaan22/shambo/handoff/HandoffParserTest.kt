package com.aghielaan22.shambo.handoff

import java.time.LocalDate
import java.time.LocalTime
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class HandoffParserTest {
    @Test
    fun extractsPosterDetailsWithExactSourceEvidence() {
        val result = suggestHandoff(
            """
            SHAMBO Community Night
            Date: 27 November 2026
            Time: 7:30 PM
            Venue: The Foundry
            """.trimIndent(),
            preferredTitle = "Photo"
        )

        assertEquals("SHAMBO Community Night", result.title)
        assertEquals(LocalDate.of(2026, 11, 27), result.date)
        assertEquals(LocalTime.of(19, 30), result.time)
        assertEquals("The Foundry", result.location)
        assertEquals(listOf("27 November 2026", "7:30 PM", "The Foundry"), result.evidence.map { it.matched })
        assertTrue(result.evidence.all { it.line.contains(it.matched) })
    }

    @Test
    fun extractsMalayPosterDetailsAndSeparatesInlineFields() {
        val result = suggestHandoff(
            "Bengkel Foto\nLokasi: Dewan Seri | Tarikh: 16 Disember 2026\nMasa: 2.30 petang"
        )

        assertEquals("Bengkel Foto", result.title)
        assertEquals(LocalDate.of(2026, 12, 16), result.date)
        assertEquals(LocalTime.of(14, 30), result.time)
        assertEquals("Dewan Seri", result.location)
    }

    @Test
    fun acceptsAnAddressWithNoVenueLabel() {
        val result = suggestHandoff("15 Jalan Sultan Ismail, Kuala Lumpur")

        assertEquals("15 Jalan Sultan Ismail, Kuala Lumpur", result.location)
        assertEquals(result.location, result.evidence.single().matched)
    }

    @Test
    fun acceptsASecondLineForAnExplicitVenueLabel() {
        val result = suggestHandoff("Bengkel Foto\nTempat:\nDewan Komuniti\n2026-12-16")

        assertEquals("Dewan Komuniti", result.location)
        assertEquals(LocalDate.of(2026, 12, 16), result.date)
    }

    @Test
    fun leavesMissingInvalidAndAmbiguousDatesUnset() {
        listOf("7 December", "31 February 2026", "04/05/2026", "12–14 December 2026").forEach { text ->
            assertNull(text, suggestHandoff("Date: $text").date)
        }
        assertNull(suggestHandoff("2026-12-07\n04/05/2026").date)
    }

    @Test
    fun leavesConflictingDatesAndTimesUnset() {
        val result = suggestHandoff("Workshops\n2026-12-07, 2026-12-08\n10 AM and 3 PM\nVenue: Hall A\nVenue: Hall B")

        assertNull(result.date)
        assertNull(result.time)
        assertEquals("", result.location)
        assertTrue(result.evidence.isEmpty())
    }

    @Test
    fun usesADuplicatedValueAndIgnoresDatesInStandaloneUrls() {
        val result = suggestHandoff("Date: 2026-12-07\n7 December 2026\nhttps://example.com/2026-12-08")

        assertEquals(LocalDate.of(2026, 12, 7), result.date)
        assertEquals(1, result.evidence.size)
    }

    @Test
    fun leavesAnExplicitTimeZoneOrTimeRangeForManualReview() {
        listOf("19:30 UTC+8", "7 PM MYT", "19:30 +0800", "7–9 PM").forEach { time ->
            val result = suggestHandoff("2026-12-07\nTime: $time")
            assertEquals(LocalDate.of(2026, 12, 7), result.date)
            assertNull(time, result.time)
        }
    }
}
