package com.aghielaan22.shambo.appearance

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.Shapes
import androidx.compose.material3.Typography
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.produceState
import androidx.compose.runtime.remember
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.lerp
import androidx.compose.ui.graphics.luminance
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.aghielaan22.shambo.ui.theme.TerminalPalette
import com.aghielaan22.shambo.ui.theme.palette
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

internal val LocalAppearance = staticCompositionLocalOf { Appearance() }
private val LocalCustomFont = staticCompositionLocalOf<FontFamily?> { null }

@Composable
internal fun Typeface.resolvedFamily(): FontFamily =
    if (this == Typeface.CUSTOM) LocalCustomFont.current ?: family else family

internal fun Appearance.colors(): TerminalPalette {
    val base = palette.palette()
    val custom = validAccent(accent)?.drop(1)?.toLong(16)?.let { Color(0xFF000000L or it) } ?: return base
    val minimumLuminance = 4.5f * (base.panel.luminance() + .05f) - .05f
    val main = (0..20).asSequence().map { lerp(custom, Color.White, it / 20f) }
        .firstOrNull { it.luminance() >= minimumLuminance } ?: Color.White
    return base.copy(
        primary = main,
        secondary = lerp(main, Color.White, .42f),
        line = lerp(base.panel, main, .32f)
    )
}

@Composable
internal fun AppearanceTheme(
    appearance: Appearance,
    palette: TerminalPalette,
    store: AppearanceStore,
    wallpaperRevision: Int = 0,
    fontRevision: Int = 0,
    content: @Composable () -> Unit
) {
    val imported by produceState<android.graphics.Bitmap?>(null, store, wallpaperRevision, appearance.backdrop) {
        value = if (appearance.backdrop == BackdropStyle.IMAGE) store.readWallpaper() else null
    }
    val scene by produceState<BackdropArt?>(null, appearance.backdrop, palette, imported) {
        value = withContext(Dispatchers.Default) { createBackdrop(appearance.backdrop, palette, imported) }
    }
    val viewport = remember { BackdropViewport() }
    val needsCustomFont = appearance.font == Typeface.CUSTOM || appearance.clock.face == Typeface.CUSTOM
    val loadedFont by produceState<FontFamily?>(null, store, fontRevision, needsCustomFont) {
        value = if (needsCustomFont) store.customFont.read()?.let(::FontFamily) else null
    }
    val face = if (appearance.font == Typeface.CUSTOM) loadedFont ?: appearance.font.family else appearance.font.family
    val typography = remember(face, appearance.textWeight, appearance.tracking) { appearance.typography(face) }
    val shape = remember(appearance.glass.corners) { RoundedCornerShape(appearance.glass.cornerDp.dp) }
    val shapes = remember(shape) { Shapes(shape, shape, shape, shape, shape) }
    val scheme = remember(palette) { palette.colorScheme() }
    val systemDensity = LocalDensity.current
    CompositionLocalProvider(
        LocalAppearance provides appearance,
        LocalCustomFont provides loadedFont,
        LocalBackdrop provides Backdrop(scene, viewport),
        LocalContentColor provides palette.text,
        LocalDensity provides Density(systemDensity.density, systemDensity.fontScale * appearance.textMultiplier)
    ) {
        MaterialTheme(colorScheme = scheme, typography = typography, shapes = shapes) {
            Box(Modifier.fillMaxSize().background(palette.background)) {
                LauncherBackdrop(palette)
                content()
            }
        }
    }
}

private fun Appearance.typography(family: FontFamily): Typography {
    val base = Typography()
    fun TextStyle.styled() = copy(
        fontFamily = family,
        fontWeight = FontWeight(((fontWeight?.weight ?: 400) + (textWeight - .45f) * 350).toInt().coerceIn(100, 900)),
        letterSpacing = (letterSpacing.value + (tracking - .22f) * 1.4f).sp
    )
    return Typography(
        displayLarge = base.displayLarge.styled(), displayMedium = base.displayMedium.styled(),
        displaySmall = base.displaySmall.styled(), headlineLarge = base.headlineLarge.styled(),
        headlineMedium = base.headlineMedium.styled(), headlineSmall = base.headlineSmall.styled(),
        titleLarge = base.titleLarge.styled(), titleMedium = base.titleMedium.styled(), titleSmall = base.titleSmall.styled(),
        bodyLarge = base.bodyLarge.styled(), bodyMedium = base.bodyMedium.styled(), bodySmall = base.bodySmall.styled(),
        labelLarge = base.labelLarge.styled(), labelMedium = base.labelMedium.styled(), labelSmall = base.labelSmall.styled()
    )
}
