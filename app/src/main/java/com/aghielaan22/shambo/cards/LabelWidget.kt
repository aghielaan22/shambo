package com.aghielaan22.shambo.cards

import android.content.Intent
import android.graphics.Bitmap
import android.media.session.PlaybackState
import android.os.SystemClock
import android.provider.Settings
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.detectHorizontalDragGestures
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.produceState
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.lerp
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.compose.LocalLifecycleOwner
import androidx.lifecycle.repeatOnLifecycle
import com.aghielaan22.shambo.appearance.glassSurface
import com.aghielaan22.shambo.ui.theme.TerminalPalette
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.withContext

/** What the widget needs to know about the song. Kept apart from the player so previews can fake it. */
internal data class LabelTrack(
    val title: String,
    val artist: String,
    val album: String,
    val artwork: Bitmap?,
    val playing: Boolean,
    val durationMs: Long,
    val positionMs: Long,
    val positionUpdatedAt: Long,
    val speed: Float,
    val canPrevious: Boolean,
    val canToggle: Boolean,
    val canNext: Boolean,
    val canSeek: Boolean
)

private fun LabelMedia.Active.toTrack(transport: LabelTransport.Ready?): LabelTrack {
    val isPlaying = transport?.takeIf { PlaybackAction.PLAY.supported(it) }?.playing ?: playing
    fun supports(action: PlaybackAction): Boolean =
        transport?.let(action::supported) == true || action.supported(actions)

    return LabelTrack(
        title = title,
        artist = artist,
        album = album,
        artwork = artwork,
        playing = isPlaying,
        durationMs = durationMs,
        positionMs = positionMs,
        positionUpdatedAt = positionUpdatedAt,
        speed = speed,
        canPrevious = supports(PlaybackAction.PREVIOUS),
        canToggle = supports(if (isPlaying) PlaybackAction.PAUSE else PlaybackAction.PLAY),
        canNext = supports(PlaybackAction.NEXT),
        canSeek = (transport?.canSeek() == true || actions and PlaybackState.ACTION_SEEK_TO != 0L) && durationMs > 0L
    )
}

@Composable
internal fun LabelWidget(palette: TerminalPalette) {
    val context = LocalContext.current
    val owner = LocalLifecycleOwner.current
    remember(context) { LabelWidgetPrefs.load(context) }
    val style = LabelWidgetPrefs.style
    val launchIntent = rememberLaunchIntent(context, listOf(LABEL_PACKAGE))
    var message by remember { mutableStateOf<String?>(null) }
    val open: () -> Unit = {
        message = if (launchIntent != null && context.tryOpen(launchIntent)) null else "Could not open LAbel."
    }
    val playback by produceState<LabelMedia>(LabelMedia.Loading, context, owner) {
        owner.repeatOnLifecycle(Lifecycle.State.RESUMED) {
            labelMedia(context).collect { value = it }
        }
    }

    val shouldConnect = launchIntent != null && playback is LabelMedia.Active
    val transportState by produceState<LabelTransport>(LabelTransport.Connecting, context, owner, shouldConnect) {
        value = LabelTransport.Connecting
        if (shouldConnect) {
            owner.repeatOnLifecycle(Lifecycle.State.RESUMED) {
                value = LabelTransport.Connecting
                try {
                    labelTransport(context).collect { value = it }
                } finally {
                    value = LabelTransport.Connecting
                }
            }
        }
    }
    val transport = transportState as? LabelTransport.Ready

    Column(Modifier.fillMaxWidth()) {
        if (launchIntent == null) {
            LabelNotice(style, palette, "Install LAbel to use this widget.", null) {}
        } else when (val player = playback) {
            LabelMedia.Loading -> LabelNotice(style, palette, "Checking playback…", null) {}
            LabelMedia.AccessRequired -> LabelNotice(
                style, palette,
                "Enable SHAMBO in Android’s Notification access to show and control LAbel.",
                "Notification access"
            ) {
                message = if (context.tryOpen(Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS))) null
                else "Open Notification access in Android Settings."
            }
            LabelMedia.Idle -> LabelNotice(style, palette, "Nothing is playing. Start a song in LAbel.", "Open LAbel", open)
            LabelMedia.Unavailable -> LabelNotice(style, palette, "Playback status is unavailable.", "Open LAbel", open)
            is LabelMedia.Active -> LabelWidgetView(
                track = player.toTrack(transport),
                style = style,
                palette = palette,
                onAction = { action ->
                    val accepted = transport?.let(action::send) == true || action.send(player)
                    message = if (accepted) null else "LAbel could not accept that action."
                },
                onSeek = { ms ->
                    val accepted = transport?.seek(ms) == true || runCatching {
                        check(player.actions and PlaybackState.ACTION_SEEK_TO != 0L)
                        player.controller.transportControls.seekTo(ms)
                    }.isSuccess
                    message = if (accepted) null else "LAbel could not seek to that position."
                },
                onOpen = open
            )
        }
        message?.let {
            Text(
                it, color = MaterialTheme.colorScheme.error,
                modifier = Modifier.padding(horizontal = 16.dp, vertical = 4.dp)
            )
        }
    }
}

@Composable
internal fun LabelWidgetView(
    track: LabelTrack,
    style: LabelWidgetStyle,
    palette: TerminalPalette,
    onAction: (PlaybackAction) -> Unit,
    onSeek: (Long) -> Unit,
    onOpen: () -> Unit
) {
    val colors = rememberLabelColors(track.artwork, style, palette)
    LabelSurface(track.artwork, style, colors, palette) {
        when (style.layout) {
            LabelLayout.CARD -> CardLayout(track, style, colors, onAction, onSeek, onOpen)
            LabelLayout.POSTER -> PosterLayout(track, style, colors, onAction, onSeek, onOpen)
            LabelLayout.VINYL -> VinylLayout(track, style, colors, onAction, onSeek, onOpen)
            LabelLayout.MINI -> MiniLayout(track, style, colors, onAction, onSeek, onOpen)
        }
    }
}

@Composable
private fun LabelNotice(
    style: LabelWidgetStyle,
    palette: TerminalPalette,
    text: String,
    action: String?,
    onAction: () -> Unit
) {
    val colors = colorsFromAccent(palette.primary.toArgb())
    LabelSurface(null, style, colors, palette) {
        Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
            Text("LAbel", color = Color.White, fontWeight = FontWeight.Bold, fontSize = 18.sp)
            Text(text, color = Color.White.copy(alpha = 0.75f))
            if (action != null) {
                TextButton(onClick = onAction) { Text(action, color = Color(colors.accent)) }
            }
        }
    }
}

@Composable
private fun rememberLabelColors(art: Bitmap?, style: LabelWidgetStyle, palette: TerminalPalette): ArtColors {
    val themeAccent = palette.primary.toArgb()
    val fromArt by produceState<ArtColors?>(null, art) {
        value = if (art == null) null else withContext(Dispatchers.Default) {
            runCatching { art.artColors() }.getOrNull()
        }
    }
    return when (style.colors) {
        LabelColors.ART -> fromArt ?: colorsFromAccent(themeAccent)
        LabelColors.THEME -> colorsFromAccent(themeAccent)
        LabelColors.CUSTOM -> colorsFromAccent(hsvToArgb(style.customHue, 0.65f, 1f))
    }
}

private fun Bitmap.artColors(): ArtColors {
    val small = Bitmap.createScaledBitmap(this, 24, 24, true)
    val pixels = IntArray(24 * 24)
    small.getPixels(pixels, 0, 24, 0, 0, 24, 24)
    return artColorsFrom(pixels)
}

@Composable
private fun rememberBlurred(art: Bitmap?, blur: Float): ImageBitmap? {
    val size = (64 - 56 * blur).toInt().coerceIn(8, 64)
    return remember(art, size) {
        art?.let { runCatching { Bitmap.createScaledBitmap(it, size, size, true).asImageBitmap() }.getOrNull() }
    }
}

@Composable
private fun LabelSurface(
    art: Bitmap?,
    style: LabelWidgetStyle,
    colors: ArtColors,
    palette: TerminalPalette,
    content: @Composable () -> Unit
) {
    val base = Color(colors.base)
    val accent = Color(colors.accent)
    val blurred = rememberBlurred(art, style.blur)
    val backdrop = if (style.backdrop == LabelBackdrop.ART && blurred == null) LabelBackdrop.GRADIENT else style.backdrop
    val glass = backdrop == LabelBackdrop.GLASS
    val shape = RoundedCornerShape(style.cornerDp.dp)
    val frame = if (glass) Modifier.fillMaxWidth().glassSurface(palette)
    else Modifier.fillMaxWidth().clip(shape)
    Box(frame) {
        when (backdrop) {
            LabelBackdrop.ART -> {
                if (blurred != null) {
                    Image(
                        bitmap = blurred, contentDescription = null,
                        modifier = Modifier.matchParentSize(), contentScale = ContentScale.Crop
                    )
                }
                Box(
                    Modifier.matchParentSize().background(
                        Brush.verticalGradient(
                            listOf(
                                base.copy(alpha = (style.darkness * 0.6f + 0.1f).coerceIn(0f, 0.95f)),
                                base.copy(alpha = (style.darkness + 0.2f).coerceIn(0f, 0.97f))
                            )
                        )
                    )
                )
            }
            LabelBackdrop.GRADIENT -> Box(
                Modifier.matchParentSize().background(
                    Brush.linearGradient(listOf(base, lerp(base, accent, 0.38f), base))
                )
            )
            LabelBackdrop.SOLID -> Box(Modifier.matchParentSize().background(base))
            LabelBackdrop.GLASS -> Unit
        }
        if (!glass) {
            Box(
                Modifier.matchParentSize().border(
                    1.dp,
                    Brush.linearGradient(
                        listOf(Color.White.copy(alpha = 0.3f), Color.White.copy(alpha = 0.04f), Color.White.copy(alpha = 0.14f))
                    ),
                    shape
                )
            )
        }
        Box(Modifier.padding(16.dp)) { content() }
    }
}

// ---- Layouts -------------------------------------------------------------------------------

@Composable
private fun CardLayout(
    t: LabelTrack, s: LabelWidgetStyle, c: ArtColors,
    onAction: (PlaybackAction) -> Unit, onSeek: (Long) -> Unit, onOpen: () -> Unit
) {
    Column(verticalArrangement = Arrangement.spacedBy(14.dp)) {
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(14.dp)) {
            LabelArt(t.artwork, s, c, Modifier.size(92.dp), onOpen)
            TrackText(t, s, Modifier.weight(1f), onOpen)
        }
        if (s.showProgress) LabelProgress(t, s, c, onSeek)
        ControlsRow(t, s, c, onAction, 48.dp, Modifier.fillMaxWidth())
    }
}

@Composable
private fun PosterLayout(
    t: LabelTrack, s: LabelWidgetStyle, c: ArtColors,
    onAction: (PlaybackAction) -> Unit, onSeek: (Long) -> Unit, onOpen: () -> Unit
) {
    Column(verticalArrangement = Arrangement.spacedBy(14.dp)) {
        LabelArt(t.artwork, s, c, Modifier.fillMaxWidth().aspectRatio(1f), onOpen)
        TrackText(t, s, Modifier.fillMaxWidth(), onOpen)
        if (s.showProgress) LabelProgress(t, s, c, onSeek)
        ControlsRow(t, s, c, onAction, 48.dp, Modifier.fillMaxWidth())
    }
}

@Composable
private fun VinylLayout(
    t: LabelTrack, s: LabelWidgetStyle, c: ArtColors,
    onAction: (PlaybackAction) -> Unit, onSeek: (Long) -> Unit, onOpen: () -> Unit
) {
    BoxWithConstraints(Modifier.fillMaxWidth()) {
        if (maxWidth >= 300.dp) {
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(16.dp)) {
                VinylDisc(t, s, c, Modifier.size(136.dp), onOpen)
                Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    TrackText(t, s, Modifier.fillMaxWidth(), onOpen)
                    if (s.showProgress) LabelProgress(t, s, c, onSeek)
                    ControlsRow(t, s, c, onAction, 42.dp, Modifier.fillMaxWidth())
                }
            }
        } else {
            Column(
                Modifier.fillMaxWidth(),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                VinylDisc(t, s, c, Modifier.size(150.dp), onOpen)
                TrackText(t, s, Modifier.fillMaxWidth(), onOpen)
                if (s.showProgress) LabelProgress(t, s, c, onSeek)
                ControlsRow(t, s, c, onAction, 48.dp, Modifier.fillMaxWidth())
            }
        }
    }
}

@Composable
private fun MiniLayout(
    t: LabelTrack, s: LabelWidgetStyle, c: ArtColors,
    onAction: (PlaybackAction) -> Unit, onSeek: (Long) -> Unit, onOpen: () -> Unit
) {
    BoxWithConstraints(Modifier.fillMaxWidth()) {
        val wide = maxWidth >= 300.dp
        Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                LabelArt(t.artwork, s, c, Modifier.size(52.dp), onOpen)
                TrackText(t, s.copy(showAlbum = false), Modifier.weight(1f), onOpen, compact = true)
                if (wide) TransportButton(Glyph.PREVIOUS, t.canPrevious, Color.White, 40.dp) { onAction(PlaybackAction.PREVIOUS) }
                PlayButton(t.playing, t.canToggle, s.controls, Color(c.accent), 44.dp) {
                    onAction(if (t.playing) PlaybackAction.PAUSE else PlaybackAction.PLAY)
                }
                TransportButton(Glyph.NEXT, t.canNext, Color.White, 40.dp) { onAction(PlaybackAction.NEXT) }
            }
            if (s.showProgress) LabelProgress(t, s.copy(showTimes = false), c, onSeek)
        }
    }
}

// ---- Pieces --------------------------------------------------------------------------------

@Composable
private fun TrackText(t: LabelTrack, s: LabelWidgetStyle, modifier: Modifier, onOpen: () -> Unit, compact: Boolean = false) {
    Column(modifier.clickable(onClick = onOpen), verticalArrangement = Arrangement.spacedBy(2.dp)) {
        Text(
            t.title, color = Color.White, fontWeight = FontWeight.Bold,
            fontSize = ((if (compact) 16f else 20f) * s.textScale).sp,
            lineHeight = ((if (compact) 20f else 24f) * s.textScale).sp,
            maxLines = if (compact) 1 else 2, overflow = TextOverflow.Ellipsis
        )
        if (t.artist.isNotBlank()) {
            Text(
                t.artist, color = Color.White.copy(alpha = 0.78f),
                fontSize = ((if (compact) 13f else 15f) * s.textScale).sp,
                maxLines = 1, overflow = TextOverflow.Ellipsis
            )
        }
        if (s.showAlbum && t.album.isNotBlank()) {
            Text(
                t.album, color = Color.White.copy(alpha = 0.55f),
                fontSize = (12f * s.textScale).sp, maxLines = 1, overflow = TextOverflow.Ellipsis
            )
        }
    }
}

@Composable
private fun LabelArt(art: Bitmap?, s: LabelWidgetStyle, c: ArtColors, modifier: Modifier, onOpen: () -> Unit) {
    val shape = when (s.artShape) {
        LabelArtShape.ROUNDED -> RoundedCornerShape(percent = 16)
        LabelArtShape.CIRCLE -> CircleShape
        LabelArtShape.SHARP -> RoundedCornerShape(2.dp)
    }
    val accent = Color(c.accent)
    val image = remember(art) { art?.asImageBitmap() }
    Box(
        modifier
            .shadow(14.dp, shape, clip = false, ambientColor = accent.copy(alpha = 0.6f), spotColor = accent)
            .clip(shape)
            .background(Brush.linearGradient(listOf(Color(c.base), accent.copy(alpha = 0.7f))))
            .clickable(onClick = onOpen),
        contentAlignment = Alignment.Center
    ) {
        if (image != null) {
            Image(
                bitmap = image, contentDescription = null,
                modifier = Modifier.fillMaxSize(), contentScale = ContentScale.Crop
            )
        } else {
            Text("♪", color = Color.White.copy(alpha = 0.85f), fontSize = 28.sp)
        }
    }
}

@Composable
private fun VinylDisc(t: LabelTrack, s: LabelWidgetStyle, c: ArtColors, modifier: Modifier, onOpen: () -> Unit) {
    var angle by remember { mutableFloatStateOf(0f) }
    val spinning = s.spinVinyl && t.playing
    LaunchedEffect(spinning) {
        if (!spinning) return@LaunchedEffect
        var last = withFrameNanosCompat()
        while (true) {
            val now = withFrameNanosCompat()
            angle = (angle + (now - last) / 1_000_000_000f * 36f) % 360f
            last = now
        }
    }
    val image = remember(t.artwork) { t.artwork?.asImageBitmap() }
    val accent = Color(c.accent)
    Box(modifier.clickable(onClick = onOpen), contentAlignment = Alignment.Center) {
        Box(Modifier.fillMaxSize().graphicsLayer { rotationZ = angle }) {
            Canvas(Modifier.fillMaxSize()) {
                val radius = size.minDimension / 2f
                drawCircle(
                    brush = Brush.radialGradient(
                        listOf(Color(0xFF2B2B31), Color(0xFF0A0A0D)), center = center, radius = radius
                    ),
                    radius = radius
                )
                for (ring in 1..7) {
                    drawCircle(
                        color = Color.White.copy(alpha = 0.05f),
                        radius = radius * (0.40f + ring * 0.08f),
                        style = Stroke(width = 1.dp.toPx())
                    )
                }
            }
            Box(
                Modifier.align(Alignment.Center).fillMaxSize(0.42f).clip(CircleShape)
                    .background(Brush.linearGradient(listOf(Color(c.base), accent)))
            ) {
                if (image != null) {
                    Image(
                        bitmap = image, contentDescription = null,
                        modifier = Modifier.fillMaxSize(), contentScale = ContentScale.Crop
                    )
                }
            }
            Box(Modifier.align(Alignment.Center).size(8.dp).clip(CircleShape).background(Color(0xFF0A0A0D)))
        }
        Canvas(Modifier.fillMaxSize()) {
            drawCircle(
                brush = Brush.linearGradient(
                    listOf(Color.White.copy(alpha = 0.12f), Color.Transparent, Color.White.copy(alpha = 0.06f))
                ),
                radius = size.minDimension / 2f
            )
        }
    }
}

private suspend fun withFrameNanosCompat(): Long = androidx.compose.runtime.withFrameNanos { it }

@Composable
private fun LabelProgress(t: LabelTrack, s: LabelWidgetStyle, c: ArtColors, onSeek: (Long) -> Unit) {
    val position by produceState(t.positionMs, t) {
        while (true) {
            value = extrapolatePosition(
                t.positionMs, t.positionUpdatedAt, SystemClock.elapsedRealtime(), t.speed, t.playing, t.durationMs
            )
            if (!t.playing) break
            delay(250)
        }
    }
    var drag by remember { mutableStateOf<Float?>(null) }
    val fraction = drag ?: progressOf(position, t.durationMs)
    val accent = Color(c.accent)
    val seekGestures = if (t.canSeek) {
        Modifier
            .pointerInput(t.durationMs) {
                detectTapGestures { offset ->
                    onSeek(((offset.x / size.width).coerceIn(0f, 1f) * t.durationMs).toLong())
                }
            }
            .pointerInput(t.durationMs) {
                detectHorizontalDragGestures(
                    onDragStart = { offset -> drag = (offset.x / size.width).coerceIn(0f, 1f) },
                    onDragEnd = {
                        drag?.let { onSeek((it * t.durationMs).toLong()) }
                        drag = null
                    },
                    onDragCancel = { drag = null },
                    onHorizontalDrag = { change, _ -> drag = (change.position.x / size.width).coerceIn(0f, 1f) }
                )
            }
    } else Modifier
    Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
        Canvas(Modifier.fillMaxWidth().height(22.dp).then(seekGestures)) {
            val thickness = 5.dp.toPx()
            val knob = 7.dp.toPx()
            val y = size.height / 2f
            drawRoundRect(
                color = Color.White.copy(alpha = 0.2f),
                topLeft = Offset(0f, y - thickness / 2f),
                size = Size(size.width, thickness),
                cornerRadius = CornerRadius(thickness / 2f)
            )
            drawRoundRect(
                color = accent,
                topLeft = Offset(0f, y - thickness / 2f),
                size = Size(size.width * fraction, thickness),
                cornerRadius = CornerRadius(thickness / 2f)
            )
            drawCircle(
                color = Color.White,
                radius = knob,
                center = Offset((size.width * fraction).coerceIn(knob, size.width - knob), y)
            )
        }
        if (s.showTimes) {
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                Text(
                    formatTime((fraction * t.durationMs).toLong()),
                    color = Color.White.copy(alpha = 0.6f), fontSize = 12.sp
                )
                Text(formatTime(t.durationMs), color = Color.White.copy(alpha = 0.6f), fontSize = 12.sp)
            }
        }
    }
}

@Composable
private fun ControlsRow(
    t: LabelTrack, s: LabelWidgetStyle, c: ArtColors, onAction: (PlaybackAction) -> Unit,
    size: Dp, modifier: Modifier
) {
    Row(modifier, horizontalArrangement = Arrangement.SpaceEvenly, verticalAlignment = Alignment.CenterVertically) {
        TransportButton(Glyph.PREVIOUS, t.canPrevious, Color.White, size) { onAction(PlaybackAction.PREVIOUS) }
        PlayButton(t.playing, t.canToggle, s.controls, Color(c.accent), size + 12.dp) {
            onAction(if (t.playing) PlaybackAction.PAUSE else PlaybackAction.PLAY)
        }
        TransportButton(Glyph.NEXT, t.canNext, Color.White, size) { onAction(PlaybackAction.NEXT) }
    }
}

private enum class Glyph { PREVIOUS, PLAY, PAUSE, NEXT }

@Composable
private fun GlyphIcon(glyph: Glyph, color: Color, modifier: Modifier = Modifier) {
    Canvas(modifier) {
        val w = size.width
        val h = size.height
        when (glyph) {
            Glyph.PLAY -> drawPath(
                Path().apply {
                    moveTo(w * 0.28f, h * 0.16f)
                    lineTo(w * 0.28f, h * 0.84f)
                    lineTo(w * 0.86f, h * 0.5f)
                    close()
                },
                color = color
            )
            Glyph.PAUSE -> {
                drawRoundRect(
                    color = color, topLeft = Offset(w * 0.22f, h * 0.16f),
                    size = Size(w * 0.2f, h * 0.68f), cornerRadius = CornerRadius(w * 0.05f)
                )
                drawRoundRect(
                    color = color, topLeft = Offset(w * 0.58f, h * 0.16f),
                    size = Size(w * 0.2f, h * 0.68f), cornerRadius = CornerRadius(w * 0.05f)
                )
            }
            Glyph.NEXT -> {
                drawPath(
                    Path().apply {
                        moveTo(w * 0.14f, h * 0.2f)
                        lineTo(w * 0.14f, h * 0.8f)
                        lineTo(w * 0.66f, h * 0.5f)
                        close()
                    },
                    color = color
                )
                drawRoundRect(
                    color = color, topLeft = Offset(w * 0.72f, h * 0.2f),
                    size = Size(w * 0.12f, h * 0.6f), cornerRadius = CornerRadius(w * 0.03f)
                )
            }
            Glyph.PREVIOUS -> {
                drawRoundRect(
                    color = color, topLeft = Offset(w * 0.16f, h * 0.2f),
                    size = Size(w * 0.12f, h * 0.6f), cornerRadius = CornerRadius(w * 0.03f)
                )
                drawPath(
                    Path().apply {
                        moveTo(w * 0.86f, h * 0.2f)
                        lineTo(w * 0.86f, h * 0.8f)
                        lineTo(w * 0.34f, h * 0.5f)
                        close()
                    },
                    color = color
                )
            }
        }
    }
}

@Composable
private fun TransportButton(glyph: Glyph, enabled: Boolean, tint: Color, size: Dp, onClick: () -> Unit) {
    Box(
        Modifier.size(size).clip(CircleShape).clickable(enabled = enabled, onClick = onClick),
        contentAlignment = Alignment.Center
    ) {
        GlyphIcon(glyph, tint.copy(alpha = if (enabled) 1f else 0.35f), Modifier.size(size * 0.5f))
    }
}

@Composable
private fun PlayButton(
    playing: Boolean, enabled: Boolean, style: LabelControlsStyle, accent: Color, size: Dp, onClick: () -> Unit
) {
    val glyph = if (playing) Glyph.PAUSE else Glyph.PLAY
    val fill = accent.copy(alpha = if (enabled) 1f else 0.4f)
    when (style) {
        LabelControlsStyle.ROUND -> Box(
            Modifier.size(size).clip(CircleShape).background(fill).clickable(enabled = enabled, onClick = onClick),
            contentAlignment = Alignment.Center
        ) { GlyphIcon(glyph, Color.Black.copy(alpha = 0.82f), Modifier.size(size * 0.46f)) }
        LabelControlsStyle.PILL -> Box(
            Modifier.height(size - 8.dp).width(size * 1.5f).clip(RoundedCornerShape(50))
                .background(fill).clickable(enabled = enabled, onClick = onClick),
            contentAlignment = Alignment.Center
        ) { GlyphIcon(glyph, Color.Black.copy(alpha = 0.82f), Modifier.size(size * 0.42f)) }
        LabelControlsStyle.MINIMAL -> TransportButton(glyph, enabled, Color.White, size, onClick)
    }
}

/** Stand-in song for the customizer preview. The progress moves and the vinyl spins. */
@Composable
internal fun rememberSampleTrack(): LabelTrack = remember {
    LabelTrack(
        title = "Midnight City", artist = "M83", album = "Hurry Up, We’re Dreaming",
        artwork = sampleArt(), playing = true, durationMs = 244_000L, positionMs = 83_000L,
        positionUpdatedAt = SystemClock.elapsedRealtime(), speed = 1f,
        canPrevious = true, canToggle = true, canNext = true, canSeek = false
    )
}

private fun sampleArt(): Bitmap {
    val bitmap = Bitmap.createBitmap(256, 256, Bitmap.Config.ARGB_8888)
    val canvas = android.graphics.Canvas(bitmap)
    val paint = android.graphics.Paint(android.graphics.Paint.ANTI_ALIAS_FLAG)
    paint.shader = android.graphics.LinearGradient(
        0f, 0f, 256f, 256f, 0xFFFF5E8A.toInt(), 0xFF4B3BFF.toInt(), android.graphics.Shader.TileMode.CLAMP
    )
    canvas.drawRect(0f, 0f, 256f, 256f, paint)
    paint.shader = null
    paint.color = 0x33FFFFFF
    canvas.drawCircle(180f, 80f, 70f, paint)
    paint.color = 0x22000000
    canvas.drawCircle(70f, 190f, 90f, paint)
    return bitmap
}
