package com.aghielaan22.shambo.launcher

import androidx.compose.foundation.Canvas
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import com.aghielaan22.shambo.ui.theme.TerminalPalette
import java.time.LocalDateTime
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.sin

@Composable
internal fun ClockDial(
    time: LocalDateTime, description: String, seconds: Boolean, weight: Float,
    palette: TerminalPalette, modifier: Modifier, glow: Float
) {
    Canvas(modifier.semantics { contentDescription = description }) {
        val radius = size.minDimension * .46f
        fun point(turn: Float, distance: Float): Offset {
            val angle = (turn - .25f) * 2 * PI
            return center + Offset(cos(angle).toFloat(), sin(angle).toFloat()) * (radius * distance)
        }
        drawCircle(palette.primary.copy(alpha = .12f + glow * .32f), radius, style = Stroke(radius * .022f))
        repeat(60) { tick ->
            val bold = tick % 5 == 0
            drawLine(
                color = if (bold) palette.secondary else palette.line,
                start = point(tick / 60f, if (bold) .78f else .87f),
                end = point(tick / 60f, .91f),
                strokeWidth = radius * if (bold) .025f else .012f,
                cap = StrokeCap.Round
            )
        }
        val hand = radius * (.026f + weight * .032f)
        drawLine(palette.primary, center, point((time.hour % 12 + time.minute / 60f) / 12f, .48f), hand, StrokeCap.Round)
        drawLine(palette.text, center, point(time.minute / 60f, .72f), hand * .68f, StrokeCap.Round)
        if (seconds) {
            drawLine(palette.primary, center, point(time.second / 60f, .80f), hand * .32f, StrokeCap.Round)
        }
        drawCircle(palette.text, hand * .90f)
    }
}

@Composable
internal fun ClockSegments(
    time: String, weight: Float, glow: Float, palette: TerminalPalette, modifier: Modifier
) {
    Canvas(modifier.semantics { contentDescription = time }) {
        val unit = minOf(size.height, size.width / (time.length * .64f))
        val width = unit * .54f
        val step = unit * .64f
        val thickness = unit * (.047f + .063f * weight)
        val y = (size.height - unit) / 2f
        val start = (size.width - step * time.length + (step - width)) / 2f
        time.forEachIndexed { index, character ->
            val x = start + index * step
            if (character == ':') {
                drawCircle(palette.primary, thickness * .50f, Offset(x + width / 2, y + unit * .36f))
                drawCircle(palette.primary, thickness * .50f, Offset(x + width / 2, y + unit * .66f))
            } else {
                val pattern = digitSegments.getOrNull(character.digitToIntOrNull() ?: -1) ?: return@forEachIndexed
                repeat(7) { segment ->
                    val horizontal = segment <= 2
                    val active = pattern and (1 shl segment) != 0
                    val left = if (horizontal) x + thickness else if (segment <= 4) x else x + width - thickness
                    val top = if (horizontal) y + segment * ((unit - thickness) / 2f)
                        else y + (if (segment % 2 == 0) unit / 2 else 0f) + thickness
                    val extent = if (horizontal) Size(width - thickness * 2, thickness)
                        else Size(thickness, unit / 2 - thickness * 1.5f)
                    if (active && glow > 0f) {
                        val aura = thickness * .32f
                        drawRoundRect(palette.primary.copy(alpha = glow * .25f), Offset(left - aura, top - aura),
                            Size(extent.width + 2 * aura, extent.height + 2 * aura), CornerRadius(thickness))
                    }
                    drawRoundRect(palette.primary.copy(alpha = if (active) 1f else .12f),
                        Offset(left, top), extent, CornerRadius(thickness * .43f))
                }
            }
        }
    }
}

// Segment order is top, middle, bottom, upper-left, lower-left, upper-right, lower-right.
private val digitSegments = intArrayOf(125, 96, 55, 103, 106, 79, 95, 97, 127, 111)
