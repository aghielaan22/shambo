package com.aghielaan22.shambo.launcher

import android.text.format.DateFormat
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.text.TextAutoSize
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.produceState
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Shadow
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.compose.LocalLifecycleOwner
import androidx.lifecycle.repeatOnLifecycle
import com.aghielaan22.shambo.appearance.ClockPosition
import com.aghielaan22.shambo.appearance.ClockStyle
import com.aghielaan22.shambo.appearance.LocalAppearance
import com.aghielaan22.shambo.appearance.TimeFormat
import com.aghielaan22.shambo.appearance.glassSurface
import com.aghielaan22.shambo.appearance.resolvedFamily
import com.aghielaan22.shambo.ui.theme.TerminalPalette
import java.time.LocalDateTime
import java.time.format.DateTimeFormatter
import java.time.format.FormatStyle
import kotlinx.coroutines.delay

@Composable
internal fun HomeClock(palette: TerminalPalette, preview: Boolean = false) {
    val appearance = LocalAppearance.current
    val settings = appearance.clock
    val system24 = DateFormat.is24HourFormat(LocalContext.current)
    val use24 = when (settings.format) {
        TimeFormat.SYSTEM -> system24
        TimeFormat.TWELVE -> false
        TimeFormat.TWENTY_FOUR -> true
    }
    val lifecycle = LocalLifecycleOwner.current.lifecycle
    val now by produceState(LocalDateTime.now(), lifecycle, settings.showSeconds) {
        lifecycle.repeatOnLifecycle(Lifecycle.State.STARTED) {
            while (true) {
                val current = LocalDateTime.now()
                value = current
                val interval = if (settings.showSeconds) 1000L else 60_000L - current.second * 1000L
                delay(interval - current.nano / 1_000_000L)
            }
        }
    }
    val locale = LocalConfiguration.current.locales[0] ?: java.util.Locale.getDefault()
    val dateFormat = remember(locale) { DateTimeFormatter.ofLocalizedDate(FormatStyle.FULL).withLocale(locale) }
    val formatter = remember(locale, use24) { DateTimeFormatter.ofPattern(if (use24) "HH:mm" else "h:mm", locale) }
    val dayPeriod = if (use24) "" else now.format(DateTimeFormatter.ofPattern("a", locale))
    val digits = now.format(formatter)
    val caption = buildList {
        if (settings.showDate) add(now.format(dateFormat))
        if (settings.showSeconds && settings.style != ClockStyle.DIAL) add(now.format(secondFormat))
        if (dayPeriod.isNotBlank()) add(dayPeriod)
    }.joinToString("  ·  ")
    val align = when (settings.position) {
        ClockPosition.START -> Alignment.Start
        ClockPosition.CENTER -> Alignment.CenterHorizontally
        ClockPosition.END -> Alignment.End
    }

    BoxWithConstraints(
        Modifier.fillMaxWidth().glassSurface(palette, minimumOpacity = .38f)
            .padding(horizontal = (appearance.cardPadding + 4).dp, vertical = appearance.cardPadding.dp)
    ) {
        val limit = if (preview) 66f else 104f
        val scale = .50f + settings.size * .56f
        val availableWidth = maxWidth
        val textSize = with(LocalDensity.current) { (maxWidth / 2.72f).toSp().value }
            .coerceIn(14f, limit) * scale
        val glow = with(LocalDensity.current) { (settings.glow * 23).dp.toPx() }
        val luminance = palette.primary.copy(alpha = settings.glow * .70f)
        val style = TextStyle(
            fontFamily = settings.face.resolvedFamily(), fontSize = textSize.sp,
            lineHeight = (textSize * 1.04f).sp,
            fontWeight = FontWeight(200 + (settings.weight * 700).toInt()),
            letterSpacing = (-textSize * .065f).sp,
            shadow = if (glow > 0f) Shadow(luminance, blurRadius = glow) else null
        )
        Column(horizontalAlignment = align, modifier = Modifier.fillMaxWidth(),
            verticalArrangement = Arrangement.spacedBy(5.dp)) {
            when (settings.style) {
                ClockStyle.DISPLAY -> ClockDigits(digits, palette, style)
                ClockStyle.STACKED -> {
                    ClockDigits(digits.substringBefore(':'), palette, style)
                    ClockDigits(digits.substringAfter(':'), palette, style, .80f)
                }
                ClockStyle.MINIMAL -> ClockDigits(digits, palette, style.copy(
                    fontSize = (textSize * .62f).sp, lineHeight = (textSize * .68f).sp,
                    fontWeight = FontWeight(150 + (settings.weight * 440).toInt())
                ))
                ClockStyle.DIAL -> {
                    val side = minOf(availableWidth, (if (preview) 124 else 204).dp) * scale
                    ClockDial(now, digits, settings.showSeconds, settings.weight, palette,
                        Modifier.size(side), settings.glow)
                }
                ClockStyle.SEGMENTS -> {
                    val height = (if (preview) 60 else 102).dp * scale
                    ClockSegments(digits, settings.weight, settings.glow, palette,
                        Modifier.fillMaxWidth(.86f).height(height))
                }
            }
            if (caption.isNotBlank()) {
                Text(caption, color = palette.secondary, style = MaterialTheme.typography.labelMedium)
            }
        }
    }
}

@Composable
private fun ClockDigits(value: String, palette: TerminalPalette, style: TextStyle, opacity: Float = 1f) {
    Text(
        value, color = palette.primary.copy(alpha = opacity), style = style, maxLines = 1, softWrap = false,
        autoSize = TextAutoSize.StepBased(minFontSize = style.fontSize * .58f, maxFontSize = style.fontSize, stepSize = 1.sp)
    )
}

private val secondFormat = DateTimeFormatter.ofPattern(":ss")
