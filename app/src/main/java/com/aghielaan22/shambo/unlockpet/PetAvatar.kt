package com.aghielaan22.shambo.unlockpet

import android.graphics.Bitmap
import android.graphics.Canvas as AndroidCanvas
import android.graphics.Paint
import android.graphics.Path as AndroidPath
import android.graphics.RectF
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp

/**
 * Simple Compose Canvas pet using vector shapes that reacts to [PetMood].
 * Designed to tint nicely inside SHAMBO's TerminalPalette themes.
 */
@Composable
internal fun PetAvatar(
    mood: PetMood,
    accent: Color,
    surface: Color,
    modifier: Modifier = Modifier,
    size: Dp = 148.dp
) {
    val bodyColor = when (mood) {
        PetMood.HAPPY -> accent
        PetMood.OKAY -> accent.copy(alpha = 0.82f)
        PetMood.SAD -> accent.copy(alpha = 0.52f)
        PetMood.ASLEEP -> accent.copy(alpha = 0.62f)
    }
    val ink = surface

    Canvas(
        modifier = modifier
            .size(size)
            .semantics { contentDescription = "Unlock Pet is ${mood.label}" }
    ) {
        val w = this.size.width
        val h = this.size.height
        val cx = w / 2f
        val cy = h * 0.56f
        val rx = w * 0.36f
        val ry = h * 0.31f

        // Ears (slightly droopy when sad)
        val earTop = if (mood == PetMood.SAD) h * 0.24f else h * 0.14f
        val leftEar = Path().apply {
            moveTo(cx - rx * 0.68f, cy - ry * 0.60f)
            lineTo(cx - rx * 0.86f, earTop)
            lineTo(cx - rx * 0.20f, cy - ry * 0.85f)
            close()
        }
        val rightEar = Path().apply {
            moveTo(cx + rx * 0.68f, cy - ry * 0.60f)
            lineTo(cx + rx * 0.86f, earTop)
            lineTo(cx + rx * 0.20f, cy - ry * 0.85f)
            close()
        }
        drawPath(leftEar, color = bodyColor)
        drawPath(rightEar, color = bodyColor)

        // Body
        drawOval(
            color = bodyColor,
            topLeft = Offset(cx - rx, cy - ry),
            size = Size(rx * 2f, ry * 2f)
        )

        // Subtle belly highlight
        drawOval(
            color = Color.White.copy(alpha = if (mood == PetMood.SAD) 0.10f else 0.18f),
            topLeft = Offset(cx - rx * 0.45f, cy + ry * 0.14f),
            size = Size(rx * 0.90f, ry * 0.66f)
        )

        val eyeY = cy - ry * 0.14f
        val eyeDx = rx * 0.34f
        val stroke = w * 0.032f

        when (mood) {
            PetMood.HAPPY -> {
                // Bright round eyes + smile + rosy cheeks
                drawCircle(ink, radius = w * 0.044f, center = Offset(cx - eyeDx, eyeY))
                drawCircle(ink, radius = w * 0.044f, center = Offset(cx + eyeDx, eyeY))
                drawCircle(Color.White.copy(alpha = 0.85f), radius = w * 0.015f, center = Offset(cx - eyeDx - w * 0.014f, eyeY - w * 0.014f))
                drawCircle(Color.White.copy(alpha = 0.85f), radius = w * 0.015f, center = Offset(cx + eyeDx - w * 0.014f, eyeY - w * 0.014f))
                drawCircle(Color(0xFFFF8BA7).copy(alpha = 0.55f), radius = w * 0.045f, center = Offset(cx - eyeDx * 1.45f, eyeY + ry * 0.25f))
                drawCircle(Color(0xFFFF8BA7).copy(alpha = 0.55f), radius = w * 0.045f, center = Offset(cx + eyeDx * 1.45f, eyeY + ry * 0.25f))
                val smile = Path().apply {
                    moveTo(cx - rx * 0.24f, cy + ry * 0.12f)
                    quadraticTo(cx, cy + ry * 0.42f, cx + rx * 0.24f, cy + ry * 0.12f)
                }
                drawPath(smile, color = ink, style = Stroke(width = stroke, cap = StrokeCap.Round))
            }

            PetMood.OKAY -> {
                drawCircle(ink, radius = w * 0.038f, center = Offset(cx - eyeDx, eyeY))
                drawCircle(ink, radius = w * 0.038f, center = Offset(cx + eyeDx, eyeY))
                drawLine(
                    color = ink,
                    start = Offset(cx - rx * 0.20f, cy + ry * 0.20f),
                    end = Offset(cx + rx * 0.20f, cy + ry * 0.20f),
                    strokeWidth = stroke,
                    cap = StrokeCap.Round
                )
            }

            PetMood.SAD -> {
                drawCircle(ink, radius = w * 0.038f, center = Offset(cx - eyeDx, eyeY + ry * 0.06f))
                drawCircle(ink, radius = w * 0.038f, center = Offset(cx + eyeDx, eyeY + ry * 0.06f))
                val frown = Path().apply {
                    moveTo(cx - rx * 0.22f, cy + ry * 0.34f)
                    quadraticTo(cx, cy + ry * 0.10f, cx + rx * 0.22f, cy + ry * 0.34f)
                }
                drawPath(frown, color = ink, style = Stroke(width = stroke, cap = StrokeCap.Round))
                // Small teardrop
                drawCircle(Color(0xFF7AD7FF), radius = w * 0.025f, center = Offset(cx + eyeDx * 1.18f, eyeY + ry * 0.22f))
            }

            PetMood.ASLEEP -> {
                val leftLid = Path().apply {
                    moveTo(cx - eyeDx - w * 0.055f, eyeY)
                    quadraticTo(cx - eyeDx, eyeY + h * 0.045f, cx - eyeDx + w * 0.055f, eyeY)
                }
                val rightLid = Path().apply {
                    moveTo(cx + eyeDx - w * 0.055f, eyeY)
                    quadraticTo(cx + eyeDx, eyeY + h * 0.045f, cx + eyeDx + w * 0.055f, eyeY)
                }
                drawPath(leftLid, color = ink, style = Stroke(width = stroke, cap = StrokeCap.Round))
                drawPath(rightLid, color = ink, style = Stroke(width = stroke, cap = StrokeCap.Round))
                drawCircle(ink, radius = w * 0.026f, center = Offset(cx, cy + ry * 0.24f), style = Stroke(width = stroke * 0.7f))

                // Floating "Z" glyph
                val zStroke = w * 0.026f
                val zLeft = cx + rx * 0.62f
                val zTop = cy - ry * 0.96f
                val zSize = w * 0.10f
                val zPath = Path().apply {
                    moveTo(zLeft, zTop)
                    lineTo(zLeft + zSize, zTop)
                    lineTo(zLeft, zTop + zSize)
                    lineTo(zLeft + zSize, zTop + zSize)
                }
                drawPath(zPath, color = accent, style = Stroke(width = zStroke, cap = StrokeCap.Round))
            }
        }
    }
}

/**
 * Renders the same simple vector-shape pet onto a [Bitmap] for the Glance home screen widget.
 */
internal fun renderPetBitmap(
    mood: PetMood,
    accentArgb: Int = 0xFFAAFA82.toInt(),
    inkArgb: Int = 0xFF080B08.toInt(),
    sizePx: Int = 192
): Bitmap {
    val bitmap = Bitmap.createBitmap(sizePx, sizePx, Bitmap.Config.ARGB_8888)
    val canvas = AndroidCanvas(bitmap)
    val w = sizePx.toFloat()
    val h = sizePx.toFloat()
    val cx = w / 2f
    val cy = h * 0.56f
    val rx = w * 0.36f
    val ry = h * 0.31f

    val bodyAlpha = when (mood) {
        PetMood.HAPPY -> 255
        PetMood.OKAY -> 212
        PetMood.SAD -> 140
        PetMood.ASLEEP -> 165
    }
    val bodyColor = (bodyAlpha shl 24) or (accentArgb and 0x00FFFFFF)
    val fill = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = bodyColor; style = Paint.Style.FILL }
    val inkFill = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = inkArgb; style = Paint.Style.FILL }
    val inkStroke = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = inkArgb
        style = Paint.Style.STROKE
        strokeWidth = w * 0.036f
        strokeCap = Paint.Cap.ROUND
        strokeJoin = Paint.Join.ROUND
    }

    // Ears
    val earTop = if (mood == PetMood.SAD) h * 0.24f else h * 0.14f
    val leftEar = AndroidPath().apply {
        moveTo(cx - rx * 0.68f, cy - ry * 0.60f)
        lineTo(cx - rx * 0.86f, earTop)
        lineTo(cx - rx * 0.20f, cy - ry * 0.85f)
        close()
    }
    val rightEar = AndroidPath().apply {
        moveTo(cx + rx * 0.68f, cy - ry * 0.60f)
        lineTo(cx + rx * 0.86f, earTop)
        lineTo(cx + rx * 0.20f, cy - ry * 0.85f)
        close()
    }
    canvas.drawPath(leftEar, fill)
    canvas.drawPath(rightEar, fill)

    // Body
    canvas.drawOval(RectF(cx - rx, cy - ry, cx + rx, cy + ry), fill)

    val eyeY = cy - ry * 0.14f
    val eyeDx = rx * 0.34f
    when (mood) {
        PetMood.HAPPY -> {
            canvas.drawCircle(cx - eyeDx, eyeY, w * 0.044f, inkFill)
            canvas.drawCircle(cx + eyeDx, eyeY, w * 0.044f, inkFill)
            val smile = AndroidPath().apply {
                moveTo(cx - rx * 0.24f, cy + ry * 0.12f)
                quadTo(cx, cy + ry * 0.42f, cx + rx * 0.24f, cy + ry * 0.12f)
            }
            canvas.drawPath(smile, inkStroke)
        }
        PetMood.OKAY -> {
            canvas.drawCircle(cx - eyeDx, eyeY, w * 0.038f, inkFill)
            canvas.drawCircle(cx + eyeDx, eyeY, w * 0.038f, inkFill)
            canvas.drawLine(cx - rx * 0.20f, cy + ry * 0.20f, cx + rx * 0.20f, cy + ry * 0.20f, inkStroke)
        }
        PetMood.SAD -> {
            canvas.drawCircle(cx - eyeDx, eyeY + ry * 0.06f, w * 0.038f, inkFill)
            canvas.drawCircle(cx + eyeDx, eyeY + ry * 0.06f, w * 0.038f, inkFill)
            val frown = AndroidPath().apply {
                moveTo(cx - rx * 0.22f, cy + ry * 0.34f)
                quadTo(cx, cy + ry * 0.10f, cx + rx * 0.22f, cy + ry * 0.34f)
            }
            canvas.drawPath(frown, inkStroke)
            val tear = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = 0xFF7AD7FF.toInt() }
            canvas.drawCircle(cx + eyeDx * 1.18f, eyeY + ry * 0.22f, w * 0.028f, tear)
        }
        PetMood.ASLEEP -> {
            val leftLid = AndroidPath().apply {
                moveTo(cx - eyeDx - w * 0.055f, eyeY)
                quadTo(cx - eyeDx, eyeY + h * 0.045f, cx - eyeDx + w * 0.055f, eyeY)
            }
            val rightLid = AndroidPath().apply {
                moveTo(cx + eyeDx - w * 0.055f, eyeY)
                quadTo(cx + eyeDx, eyeY + h * 0.045f, cx + eyeDx + w * 0.055f, eyeY)
            }
            canvas.drawPath(leftLid, inkStroke)
            canvas.drawPath(rightLid, inkStroke)
            val zPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                color = accentArgb
                style = Paint.Style.STROKE
                strokeWidth = w * 0.028f
                strokeCap = Paint.Cap.ROUND
            }
            val zLeft = cx + rx * 0.62f
            val zTop = cy - ry * 0.96f
            val zSize = w * 0.10f
            val zPath = AndroidPath().apply {
                moveTo(zLeft, zTop)
                lineTo(zLeft + zSize, zTop)
                lineTo(zLeft, zTop + zSize)
                lineTo(zLeft + zSize, zTop + zSize)
            }
            canvas.drawPath(zPath, zPaint)
        }
    }
    return bitmap
}

internal fun moodColorHex(mood: PetMood): Int = when (mood) {
    PetMood.HAPPY -> 0xFFAAFA82.toInt()
    PetMood.OKAY -> 0xFFFFD966.toInt()
    PetMood.SAD -> 0xFFFF8A80.toInt()
    PetMood.ASLEEP -> 0xFF9AEAFF.toInt()
}
