package com.aghielaan22.shambo.cards

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class LabelWidgetLogicTest {
    @Test
    fun styleRoundTripsThroughItsSavedValues() {
        val style = LabelWidgetStyle(
            layout = LabelLayout.VINYL, backdrop = LabelBackdrop.GRADIENT, colors = LabelColors.CUSTOM,
            artShape = LabelArtShape.CIRCLE, controls = LabelControlsStyle.PILL, customHue = 123f,
            cornerDp = 12, blur = 0.2f, darkness = 0.7f, textScale = 1.2f,
            showProgress = false, showTimes = false, showAlbum = false, spinVinyl = false
        )
        val values = style.toValues()
        assertEquals(style, LabelWidgetStyle.fromValues { values[it] })
    }

    @Test
    fun missingOrBrokenValuesFallBackToDefaults() {
        val broken = mapOf("layout" to "REMOVED", "cornerDp" to "wide", "showAlbum" to "maybe")
        assertEquals(LabelWidgetStyle(), LabelWidgetStyle.fromValues { broken[it] })
        assertEquals(LabelWidgetStyle(), LabelWidgetStyle.fromValues { null })
    }

    @Test
    fun outOfRangeValuesAreClamped() {
        val wild = mapOf("cornerDp" to "999", "darkness" to "5", "textScale" to "0.1", "customHue" to "-40")
        val style = LabelWidgetStyle.fromValues { wild[it] }
        assertEquals(40, style.cornerDp)
        assertEquals(0.9f, style.darkness)
        assertEquals(0.8f, style.textScale)
        assertEquals(0f, style.customHue)
    }

    @Test
    fun positionMovesOnlyWhilePlaying() {
        assertEquals(12_000L, extrapolatePosition(10_000L, 1_000L, 3_000L, 1f, true, 200_000L))
        assertEquals(10_000L, extrapolatePosition(10_000L, 1_000L, 3_000L, 1f, false, 200_000L))
        assertEquals(14_000L, extrapolatePosition(10_000L, 1_000L, 3_000L, 2f, true, 200_000L))
    }

    @Test
    fun positionNeverPassesTheEndOrGoesNegative() {
        assertEquals(200_000L, extrapolatePosition(199_000L, 0L + 1L, 9_000L, 1f, true, 200_000L))
        assertEquals(0L, extrapolatePosition(-1L, 0L, 0L, 1f, false, 200_000L))
    }

    @Test
    fun progressIsAFractionOfTheDuration() {
        assertEquals(0.25f, progressOf(50_000L, 200_000L))
        assertEquals(0f, progressOf(5_000L, 0L))
        assertEquals(1f, progressOf(300_000L, 200_000L))
    }

    @Test
    fun timesAreFormattedLikeAPlayer() {
        assertEquals("0:00", formatTime(0L))
        assertEquals("1:05", formatTime(65_000L))
        assertEquals("1:02:05", formatTime(3_725_000L))
        assertEquals("0:00", formatTime(-5L))
    }

    @Test
    fun primaryColorsConvertBetweenRgbAndHsv() {
        assertEquals(0xFFFF0000.toInt(), hsvToArgb(0f, 1f, 1f))
        assertEquals(0xFF00FF00.toInt(), hsvToArgb(120f, 1f, 1f))
        assertEquals(0xFF0000FF.toInt(), hsvToArgb(240f, 1f, 1f))
        val hsv = rgbToHsv(0, 0, 255)
        assertEquals(240f, hsv[0], 0.5f)
        assertEquals(1f, hsv[1], 0.01f)
    }

    @Test
    fun accentFollowsTheDominantHueOfTheArtwork() {
        val red = artColorsFrom(IntArray(64) { 0xFFE02020.toInt() })
        val redHue = hueOf(red.accent)
        assertTrue(redHue < 20f || redHue > 340f)

        val blue = artColorsFrom(IntArray(64) { 0xFF2030E0.toInt() })
        assertEquals(232.5f, hueOf(blue.accent), 3f)
    }

    @Test
    fun greyOrEmptyArtworkGetsASafeAccent() {
        val grey = artColorsFrom(IntArray(64) { 0xFF808080.toInt() })
        assertEquals(0xFFEDEDED.toInt(), grey.accent)
        val empty = artColorsFrom(IntArray(64) { 0x00000000 })
        assertEquals(hsvToArgb(265f, 0.55f, 1f), empty.accent)
    }

    @Test
    fun baseToneIsAlwaysDarkEnoughForWhiteText() {
        listOf(0xFFFFFF00.toInt(), 0xFFFF0000.toInt(), 0xFFFFFFFF.toInt()).forEach { accent ->
            val base = colorsFromAccent(accent).base
            val value = rgbToHsv((base shr 16) and 0xFF, (base shr 8) and 0xFF, base and 0xFF)[2]
            assertTrue(value <= 0.2f)
        }
    }

    private fun hueOf(argb: Int): Float =
        rgbToHsv((argb shr 16) and 0xFF, (argb shr 8) and 0xFF, argb and 0xFF)[0]
}
