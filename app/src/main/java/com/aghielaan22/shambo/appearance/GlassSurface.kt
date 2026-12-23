package com.aghielaan22.shambo.appearance

import android.graphics.Bitmap
import android.graphics.BitmapShader
import android.graphics.Matrix
import android.graphics.Paint
import android.graphics.Shader
import android.os.Build
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.BottomSheetDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.SheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawWithCache
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.drawIntoCanvas
import androidx.compose.ui.graphics.nativeCanvas
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.layout.positionOnScreen
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.unit.dp
import com.aghielaan22.shambo.ui.theme.TerminalPalette
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.sin

internal class BackdropViewport {
    var bounds by mutableStateOf(Rect.Zero)
}

internal data class Backdrop(val art: BackdropArt?, val viewport: BackdropViewport)

internal val LocalBackdrop = staticCompositionLocalOf<Backdrop?> { null }

@Composable
internal fun LauncherBackdrop(palette: TerminalPalette) {
    val a = LocalAppearance.current
    val backdrop = LocalBackdrop.current ?: return
    val art = backdrop.art
    val showGrain = a.grain > 0f
    val grain = remember(showGrain) { if (showGrain) createGrain() else null }
    androidx.compose.foundation.Canvas(
        Modifier
            .androidBackdropPosition { bounds -> backdrop.viewport.bounds = bounds }
            .fillMaxWidth()
            .fillMaxHeight()
            .drawWithCache {
                val image = art?.image
                val matrix = Matrix()
                val wallpaper = image?.let { bitmap ->
                    bitmap.setCropMatrix(matrix, size, Offset.Zero, a.backdropZoom)
                    Paint(Paint.FILTER_BITMAP_FLAG).apply { shader = bitmap.tilingShader().apply { setLocalMatrix(matrix) } }
                }
                val noise = grain?.let {
                    Paint().apply {
                        shader = BitmapShader(it, Shader.TileMode.REPEAT, Shader.TileMode.REPEAT)
                        alpha = (a.grain * 118f).toInt()
                    }
                }
                val scanStride = 4.dp.toPx()
                onDrawBehind {
                    drawIntoCanvas { canvas ->
                        val native = canvas.nativeCanvas
                        wallpaper?.let { native.drawRect(0f, 0f, size.width, size.height, it) }
                    }
                    drawRect(palette.background.copy(alpha = a.backdropDim))
                    if (noise != null) {
                        drawIntoCanvas { it.nativeCanvas.drawRect(0f, 0f, size.width, size.height, noise) }
                    }
                    if (a.scanlines > 0f) {
                        var y = 0f
                        val color = Color.Black.copy(alpha = a.scanlines * .45f)
                        while (y < size.height) {
                            drawLine(color, Offset(0f, y), Offset(size.width, y), strokeWidth = 1f)
                            y += scanStride
                        }
                    }
                }
            }
    ) { }
}

@Composable
internal fun Modifier.glassSurface(
    palette: TerminalPalette,
    minimumOpacity: Float = .47f,
    elevationMultiplier: Float = 1f
): Modifier {
    val a = LocalAppearance.current
    val g = a.glass
    val backdrop = LocalBackdrop.current
    val shape = remember(g.corners) { RoundedCornerShape(g.cornerDp.dp) }
    val samplesBackdrop = g.enabled && backdrop?.art != null
    val position = remember { BackdropViewport() }
    val positionTracking = if (samplesBackdrop) {
        Modifier.androidBackdropPosition { position.bounds = it }
    } else Modifier
    val optical = samplesBackdrop && g.optical &&
        deviceLensMode(LocalView.current.isHardwareAccelerated) == LensMode.OPTICAL
    val lens = remember(optical) {
        if (Build.VERSION.SDK_INT >= 33 && optical) OpticalLens.create() else null
    }
    return this
        .then(positionTracking)
        .shadow((g.shadow * 14 * elevationMultiplier).dp, shape, clip = false)
        .clip(shape)
        .drawWithCache {
            val radius = g.cornerDp.dp.toPx().coerceAtMost(size.minDimension / 2f)
            val corner = CornerRadius(radius)
            val opacity = minimumOpacity + (1f - minimumOpacity) * g.opacity
            val art = backdrop?.art
            val image = art?.image
            val source = if (g.enabled) image?.tilingShader() else null
            val soft = if (g.enabled && lens == null && g.blur > 0f) art?.soft?.tilingShader() else null
            val matrix = Matrix()
            val paint = Paint(Paint.FILTER_BITMAP_FLAG).apply { shader = source }
            val blurPaint = soft?.let {
                Paint(Paint.FILTER_BITMAP_FLAG).apply {
                    shader = it
                    alpha = (g.blur * 255).toInt()
                }
            }
            if (Build.VERSION.SDK_INT >= 33) lens?.configure(size.width, size.height, radius, density, g)
            var sampleOffset = Offset.Unspecified
            var sampleViewport = Size.Zero
            val angle = g.lightDirection * 2 * PI
            val spread = size.minDimension * .5f
            val vector = Offset(cos(angle).toFloat(), sin(angle).toFloat())
            val reach = (size.width * kotlin.math.abs(vector.x) + size.height * kotlin.math.abs(vector.y)) / 2f
            val center = Offset(size.width / 2f, size.height / 2f)
            val fromLight = center - vector * reach
            val toLight = center + vector * reach
            val gloss = Brush.linearGradient(
                0f to Color.White.copy(alpha = g.reflection * .29f),
                (0.10f + g.reflectionWidth * .62f) to Color.Transparent,
                start = fromLight, end = toLight
            )
            val edgeLight = Brush.linearGradient(
                0f to Color.White.copy(alpha = g.rim * .72f),
                .48f to palette.primary.copy(alpha = g.rim * .15f),
                1f to palette.secondary.copy(alpha = g.rim * .42f),
                start = fromLight, end = toLight
            )
            val rimWidth = (.6f + 2.2f * g.rimWidth).dp.toPx().coerceAtMost(spread)
            val inset = rimWidth / 2f
            onDrawBehind {
                if (!g.enabled) {
                    drawRoundRect(palette.panel.copy(alpha = .95f), cornerRadius = corner)
                    drawRoundRect(palette.line, cornerRadius = corner, style = Stroke(1.dp.toPx()))
                } else {
                    val viewport = backdrop?.viewport?.bounds
                    val panel = position.bounds
                    if (viewport != null && !viewport.isEmpty && !panel.isEmpty && image != null && source != null) {
                        val relative = panel.topLeft - viewport.topLeft
                        if (relative != sampleOffset || viewport.size != sampleViewport) {
                            sampleOffset = relative
                            sampleViewport = viewport.size
                            image.setCropMatrix(matrix, viewport.size, relative, a.backdropZoom)
                            source.setLocalMatrix(matrix)
                            if (Build.VERSION.SDK_INT >= 33 && lens != null) {
                                lens.setBackdrop(source)
                            }
                            val low = art.soft
                            if (low != null && soft != null) {
                                low.setCropMatrix(matrix, viewport.size, relative, a.backdropZoom)
                                soft.setLocalMatrix(matrix)
                            }
                        }
                        drawIntoCanvas { canvas ->
                            val native = canvas.nativeCanvas
                            paint.shader = if (Build.VERSION.SDK_INT >= 33 && native.isHardwareAccelerated && lens != null) {
                                lens.shader
                            } else source
                            native.drawRoundRect(0f, 0f, size.width, size.height, radius, radius, paint)
                            blurPaint?.let { native.drawRoundRect(0f, 0f, size.width, size.height, radius, radius, it) }
                        }
                    }
                    // Keep a readable scrim floor over bright wallpapers while still following opacity.
                    val scrimAlpha = (1f - (1f - opacity) * (1f - a.backdropDim)).coerceAtLeast(0.42f)
                    drawRoundRect(palette.panel.copy(alpha = scrimAlpha), cornerRadius = corner)
                    if (g.tint > 0f) drawRoundRect(palette.primary.copy(alpha = g.tint * .22f), cornerRadius = corner)
                    if (g.reflection > 0f) drawRoundRect(gloss, cornerRadius = corner)
                    if (g.rim > 0f && size.minDimension > rimWidth) {
                        drawRoundRect(
                            edgeLight, topLeft = Offset(inset, inset),
                            size = Size(size.width - rimWidth, size.height - rimWidth),
                            cornerRadius = CornerRadius((radius - inset).coerceAtLeast(0f)),
                            style = Stroke(rimWidth)
                        )
                    }
                }
            }
        }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
internal fun GlassBottomSheet(
    palette: TerminalPalette,
    state: SheetState,
    onDismiss: () -> Unit,
    content: @Composable () -> Unit
) {
    ModalBottomSheet(
        sheetState = state,
        onDismissRequest = onDismiss,
        shape = RoundedCornerShape(LocalAppearance.current.glass.cornerDp.dp),
        scrimColor = Color.Black.copy(alpha = .58f),
        containerColor = Color.Transparent,
        contentColor = palette.text,
        dragHandle = null
    ) {
        Column(Modifier.fillMaxWidth().glassSurface(palette, minimumOpacity = .76f)) {
            androidx.compose.foundation.layout.Box(Modifier.fillMaxWidth(), contentAlignment = Alignment.Center) {
                BottomSheetDefaults.DragHandle(color = palette.muted)
            }
            content()
        }
    }
}

private fun Modifier.androidBackdropPosition(onMove: (Rect) -> Unit): Modifier =
    onGloballyPositioned { coordinates ->
        val start = coordinates.positionOnScreen()
        if (start.x.isFinite() && start.y.isFinite()) {
            onMove(Rect(start, Size(coordinates.size.width.toFloat(), coordinates.size.height.toFloat())))
        }
    }

private fun Bitmap.tilingShader() = BitmapShader(this, Shader.TileMode.CLAMP, Shader.TileMode.CLAMP)

private fun Bitmap.setCropMatrix(matrix: Matrix, viewport: Size, panel: Offset, zoom: Float) {
    val scale = maxOf(viewport.width / width, viewport.height / height) * (1f + zoom * 1.1f)
    matrix.setScale(scale, scale)
    matrix.postTranslate((viewport.width - width * scale) / 2f - panel.x, (viewport.height - height * scale) / 2f - panel.y)
}
