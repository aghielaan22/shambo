package com.aghielaan22.shambo.appearance

import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.Path
import android.graphics.RadialGradient
import android.graphics.Shader
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toArgb
import com.aghielaan22.shambo.ui.theme.TerminalPalette
import kotlin.random.Random

internal data class BackdropArt(val image: Bitmap, val soft: Bitmap?)

internal fun createBackdrop(style: BackdropStyle, palette: TerminalPalette, imported: Bitmap?): BackdropArt {
    val image = if (style == BackdropStyle.IMAGE && imported != null) imported
        else paintBackdrop(style, palette)
    val scale = (72f / maxOf(image.width, image.height)).coerceAtMost(1f)
    val soft = Bitmap.createScaledBitmap(image, (image.width * scale).toInt().coerceAtLeast(1),
        (image.height * scale).toInt().coerceAtLeast(1), true)
    return BackdropArt(image, soft)
}

private fun paintBackdrop(style: BackdropStyle, p: TerminalPalette): Bitmap {
    val image = Bitmap.createBitmap(672, 1120, Bitmap.Config.ARGB_8888)
    val canvas = Canvas(image)
    val paint = Paint(Paint.ANTI_ALIAS_FLAG)
    val w = image.width.toFloat()
    val h = image.height.toFloat()
    canvas.drawColor(p.background.toArgb())
    if (style == BackdropStyle.SOLID) return image

    fun glow(x: Float, y: Float, radius: Float, color: Color, strength: Float) {
        paint.shader = RadialGradient(w * x, h * y, w * radius,
            intArrayOf(color.copy(alpha = strength).toArgb(), color.copy(alpha = 0f).toArgb()), null, Shader.TileMode.CLAMP)
        canvas.drawRect(0f, 0f, w, h, paint)
        paint.shader = null
    }

    fun ribbon(color: Color, x: Float, y: Float, width: Float, opacity: Float) {
        canvas.save()
        canvas.translate(x * w, y * h)
        canvas.rotate(-32f)
        val stripe = width * w
        val top = -2f * h
        val bottom = 2f * h
        paint.alpha = 255
        paint.shader = LinearGradient(0f, 0f, stripe, 0f,
            intArrayOf(0, color.copy(alpha = opacity * .20f).toArgb(), color.copy(alpha = opacity).toArgb(), 0),
            floatArrayOf(0f, .58f, .82f, 1f), Shader.TileMode.CLAMP)
        canvas.drawRect(0f, top, stripe, bottom, paint)
        paint.shader = null
        paint.color = color.copy(alpha = opacity * .67f).toArgb()
        paint.strokeWidth = 1.25f
        canvas.drawLine(stripe * .83f, top, stripe * .83f, bottom, paint)
        canvas.restore()
    }

    when (style) {
        BackdropStyle.PRISM, BackdropStyle.IMAGE -> {
            glow(.17f, .11f, .95f, p.primary, .34f)
            glow(.92f, .62f, 1.05f, Color(0xFF264A8A), .68f)
            glow(.18f, .91f, .88f, Color(0xFF13656B), .41f)
            ribbon(p.primary, .02f, .26f, .44f, .32f)
            ribbon(Color(0xFF64DBC7), .19f, .32f, .21f, .53f)
            ribbon(Color(0xFF8DAFFD), .41f, .35f, .24f, .46f)
            ribbon(p.secondary, .52f, .36f, .10f, .56f)
            ribbon(Color(0xFF4559AD), .08f, .72f, .37f, .38f)
        }
        BackdropStyle.AURORA -> {
            glow(.80f, .24f, .92f, p.primary, .29f)
            glow(.19f, .72f, 1.05f, p.primary, .26f)
            glow(.90f, .85f, .78f, Color(0xFF314577), .51f)
            repeat(12) { index ->
                val offset = index * h * .014f
                val curve = Path().apply {
                    moveTo(-.1f * w, .55f * h + offset)
                    cubicTo(.34f * w, .50f * h + offset, .39f * w, .11f * h + offset, 1.06f * w, .23f * h + offset)
                }
                paint.style = Paint.Style.STROKE
                paint.strokeWidth = if (index % 4 == 0) 1.9f else 1f
                paint.color = p.secondary.copy(alpha = .12f - index * .006f).toArgb()
                canvas.drawPath(curve, paint)
                paint.style = Paint.Style.FILL
            }
        }
        BackdropStyle.GRID -> {
            glow(.10f, .05f, 1.08f, p.primary, .16f)
            paint.strokeWidth = 1f
            paint.color = p.primary.copy(alpha = .14f).toArgb()
            for (x in 0..image.width step 31) canvas.drawLine(x.toFloat(), 0f, x.toFloat(), h, paint)
            for (y in 0..image.height step 31) canvas.drawLine(0f, y.toFloat(), w, y.toFloat(), paint)
        }
        BackdropStyle.SOLID -> Unit
    }
    return image
}

internal fun createGrain(): Bitmap {
    val random = Random(1427)
    val pixels = IntArray(128 * 128) {
        val shade = if (random.nextBoolean()) 0xFFFFFF else 0
        (random.nextInt(14, 125) shl 24) or shade
    }
    return Bitmap.createBitmap(pixels, 128, 128, Bitmap.Config.ARGB_8888)
}
