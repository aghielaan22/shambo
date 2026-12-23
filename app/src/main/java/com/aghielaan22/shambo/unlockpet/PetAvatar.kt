package com.aghielaan22.shambo.unlockpet

import android.graphics.Bitmap
import android.graphics.Canvas as AndroidCanvas
import android.graphics.Paint
import android.graphics.RectF
import android.provider.Settings
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.gestures.awaitFirstDown
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.withTransform
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.input.pointer.PointerEventPass
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.boundsInWindow
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.platform.LocalLifecycleOwner
import androidx.compose.ui.platform.LocalViewConfiguration
import androidx.compose.ui.semantics.CustomAccessibilityAction
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.customActions
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import kotlin.math.abs
import kotlin.math.cos
import kotlin.math.floor
import kotlin.math.sin
import kotlin.random.Random
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

/**
 * Checks Android's system "Remove animations" setting (animator duration scale == 0).
 */
@Composable
internal fun rememberAnimationsEnabled(): Boolean {
    val context = LocalContext.current
    return remember(context) {
        val scale = runCatching {
            Settings.Global.getFloat(
                context.contentResolver,
                Settings.Global.ANIMATOR_DURATION_SCALE,
                1f
            )
        }.getOrDefault(1f)
        scale > 0f
    }
}

private data class PetParticle(
    val id: Long,
    val kind: PetParticleKind,
    val startX: Float,
    val startY: Float,
    val driftX: Float,
    val riseY: Float,
    val bornMs: Long,
    val durationMs: Long
)

/**
 * Renders Unlock Pet in Classic vector or crisp 24x24 layered Pixel style,
 * with per-part animated layers, touch zones, idle behaviors, particles,
 * haptics, accessibility actions, and off-screen animation pausing.
 */
@Composable
internal fun PetAvatar(
    mood: PetMood,
    accent: Color,
    surface: Color,
    modifier: Modifier = Modifier,
    size: Dp = 148.dp,
    style: PetStyle = PetStyle.CLASSIC,
    species: PixelSpecies = PixelSpecies.CAT,
    accessory: PetAccessory = PetAccessory.NONE,
    scene: PetScene = PetScene.NONE,
    useNaturalPalette: Boolean = false,
    hapticsEnabled: Boolean = true,
    interactive: Boolean = false,
    animationsEnabled: Boolean = rememberAnimationsEnabled(),
    onTap: (() -> Unit)? = null,
    onGesture: ((gesture: PetGesture, isFavorite: Boolean, isFatigued: Boolean) -> Unit)? = null
) {
    val haptics = LocalHapticFeedback.current
    val viewConfig = LocalViewConfiguration.current
    val lifecycleOwner = LocalLifecycleOwner.current
    val scope = rememberCoroutineScope()

    var isResumed by remember { mutableStateOf(true) }
    DisposableEffect(lifecycleOwner) {
        val observer = LifecycleEventObserver { _, event ->
            isResumed = when (event) {
                Lifecycle.Event.ON_RESUME, Lifecycle.Event.ON_START -> true
                Lifecycle.Event.ON_PAUSE, Lifecycle.Event.ON_STOP -> false
                else -> isResumed
            }
        }
        lifecycleOwner.lifecycle.addObserver(observer)
        onDispose { lifecycleOwner.lifecycle.removeObserver(observer) }
    }

    var isOnScreen by remember { mutableStateOf(true) }
    val animateActive = animationsEnabled && isResumed && isOnScreen

    val bounceScale = remember { Animatable(1f) }
    val jumpOffset = remember { Animatable(0f) }
    val wiggleAngle = remember { Animatable(0f) }
    var isBlinking by remember { mutableStateOf(false) }
    var activeGesture by remember { mutableStateOf<PetGesture?>(null) }
    var activeIdle by remember { mutableStateOf(PetIdleBehavior.NONE) }
    var idleLookShiftX by remember { mutableIntStateOf(0) }
    var playSessionStartMs by remember { mutableLongStateOf(0L) }
    var lastPlayMs by remember { mutableLongStateOf(0L) }
    var nextParticleId by remember { mutableLongStateOf(1L) }
    var particleClockMs by remember { mutableLongStateOf(System.currentTimeMillis()) }
    val particles = remember { mutableStateListOf<PetParticle>() }

    fun spawnParticles(kind: PetParticleKind, count: Int) {
        if (!animateActive) return
        val now = System.currentTimeMillis()
        repeat(count) { idx ->
            particles += PetParticle(
                id = nextParticleId++,
                kind = kind,
                startX = 0.25f + Random.nextFloat() * 0.5f,
                startY = 0.25f + Random.nextFloat() * 0.3f,
                driftX = (Random.nextFloat() - 0.5f) * 0.24f,
                riseY = 0.28f + Random.nextFloat() * 0.2f,
                bornMs = now + idx * 60L,
                durationMs = 950L + Random.nextLong(350L)
            )
        }
    }

    fun triggerGesture(gesture: PetGesture) {
        val now = System.currentTimeMillis()
        if (lastPlayMs == 0L || now - lastPlayMs > 15_000L) {
            playSessionStartMs = now
        }
        lastPlayMs = now
        val isFatigued = mood != PetMood.ASLEEP &&
            now - playSessionStartMs >= PetState.PLAY_FATIGUE_THRESHOLD_MS
        val isFavorite = gesture == species.favoriteAction

        if (hapticsEnabled) {
            val feedback = when {
                mood == PetMood.ASLEEP -> HapticFeedbackType.TextHandleMove
                gesture == PetGesture.CUDDLE || gesture == PetGesture.HIGH_FIVE -> HapticFeedbackType.LongPress
                else -> HapticFeedbackType.TextHandleMove
            }
            haptics.performHapticFeedback(feedback)
        }

        if (isFatigued) {
            activeIdle = PetIdleBehavior.YAWN
            spawnParticles(PetParticleKind.Z, 2)
        } else if (mood == PetMood.ASLEEP) {
            spawnParticles(PetParticleKind.Z, 2)
        } else if (mood == PetMood.SAD) {
            spawnParticles(PetParticleKind.HEART, 1)
        } else {
            val kind = when (gesture) {
                PetGesture.PAT, PetGesture.SCRATCH, PetGesture.CUDDLE -> PetParticleKind.HEART
                PetGesture.TICKLE, PetGesture.JUMP, PetGesture.HIGH_FIVE -> PetParticleKind.SPARKLE
            }
            spawnParticles(kind, if (isFavorite) 5 else 3)
            if (isFavorite) spawnParticles(PetParticleKind.HEART, 2)
        }

        if (animateActive) {
            activeGesture = gesture
            scope.launch {
                when {
                    mood == PetMood.ASLEEP -> {
                        bounceScale.animateTo(1.03f, tween(160))
                        bounceScale.animateTo(1f, spring(dampingRatio = 0.7f, stiffness = 220f))
                    }
                    mood == PetMood.SAD -> {
                        bounceScale.animateTo(0.95f, tween(150))
                        bounceScale.animateTo(1f, spring(dampingRatio = 0.75f, stiffness = 220f))
                    }
                    gesture == PetGesture.JUMP -> {
                        jumpOffset.animateTo(-0.18f, tween(180, easing = FastOutSlowInEasing))
                        jumpOffset.animateTo(0f, spring(dampingRatio = Spring.DampingRatioMediumBouncy, stiffness = 360f))
                    }
                    gesture == PetGesture.TICKLE || gesture == PetGesture.SCRATCH -> {
                        repeat(2) {
                            wiggleAngle.animateTo(6f, tween(70))
                            wiggleAngle.animateTo(-6f, tween(70))
                        }
                        wiggleAngle.animateTo(0f, spring(stiffness = 400f))
                    }
                    gesture == PetGesture.CUDDLE -> {
                        bounceScale.animateTo(1.12f, tween(180))
                        delay(260L)
                        bounceScale.animateTo(1f, spring(dampingRatio = Spring.DampingRatioMediumBouncy, stiffness = 300f))
                    }
                    else -> {
                        bounceScale.animateTo(0.9f, tween(80))
                        bounceScale.animateTo(1.08f, spring(dampingRatio = Spring.DampingRatioMediumBouncy, stiffness = 460f))
                        bounceScale.animateTo(1f, spring(dampingRatio = Spring.DampingRatioNoBouncy, stiffness = 380f))
                    }
                }
                delay(if (gesture == PetGesture.CUDDLE) 550L else 850L)
                if (activeGesture == gesture) activeGesture = null
            }
        }

        if (isFatigued) {
            playSessionStartMs = now
        }
        onGesture?.invoke(gesture, isFavorite, isFatigued)
        onTap?.invoke()
    }

    // Blink loop (pauses when asleep, off screen, or animations disabled)
    LaunchedEffect(mood, animateActive) {
        isBlinking = false
        if (!animateActive || mood == PetMood.ASLEEP) return@LaunchedEffect
        while (true) {
            delay(Random.nextLong(2400L, 5000L))
            isBlinking = true
            delay(130L)
            isBlinking = false
        }
    }

    // Idle behaviors loop (yawn, stretch, look around, tail wag)
    LaunchedEffect(mood, animateActive, activeGesture) {
        if (!animateActive || mood == PetMood.ASLEEP || activeGesture != null) {
            if (activeGesture == null) activeIdle = PetIdleBehavior.NONE
            idleLookShiftX = 0
            return@LaunchedEffect
        }
        val pool = if (mood == PetMood.SAD) {
            listOf(PetIdleBehavior.YAWN, PetIdleBehavior.LOOK_AROUND)
        } else {
            listOf(
                PetIdleBehavior.TAIL_WAG,
                PetIdleBehavior.LOOK_AROUND,
                PetIdleBehavior.STRETCH,
                PetIdleBehavior.YAWN
            )
        }
        while (true) {
            delay(Random.nextLong(3800L, 6500L))
            if (activeGesture != null) continue
            val chosen = pool.random()
            activeIdle = chosen
            when (chosen) {
                PetIdleBehavior.LOOK_AROUND -> {
                    idleLookShiftX = -1
                    delay(650L)
                    idleLookShiftX = 1
                    delay(650L)
                    idleLookShiftX = 0
                }
                PetIdleBehavior.YAWN -> {
                    spawnParticles(PetParticleKind.Z, 1)
                    delay(1200L)
                }
                PetIdleBehavior.STRETCH -> delay(1100L)
                PetIdleBehavior.TAIL_WAG -> delay(1600L)
                PetIdleBehavior.NONE -> Unit
            }
            activeIdle = PetIdleBehavior.NONE
        }
    }

    // Particle clock ticker (stops when list empty or animations paused)
    LaunchedEffect(animateActive, particles.size) {
        if (!animateActive || particles.isEmpty()) return@LaunchedEffect
        while (particles.isNotEmpty()) {
            val now = System.currentTimeMillis()
            particleClockMs = now
            particles.removeAll { now - it.bornMs >= it.durationMs }
            delay(32L)
        }
    }

    // Breathing & floating Z phase
    val breatheScale: Float
    val zPhase: Float
    val tailSwing: Float
    if (animateActive) {
        val transition = rememberInfiniteTransition(label = "pet_life")
        breatheScale = transition.animateFloat(
            initialValue = 1f,
            targetValue = if (mood == PetMood.ASLEEP) 1.028f else 1.036f,
            animationSpec = infiniteRepeatable(
                animation = tween(
                    durationMillis = if (mood == PetMood.ASLEEP) 2400 else 1700,
                    easing = FastOutSlowInEasing
                ),
                repeatMode = RepeatMode.Reverse
            ),
            label = "breathe"
        ).value
        zPhase = if (mood == PetMood.ASLEEP) {
            transition.animateFloat(
                initialValue = 0f,
                targetValue = 1f,
                animationSpec = infiniteRepeatable(
                    animation = tween(2200, easing = LinearEasing),
                    repeatMode = RepeatMode.Restart
                ),
                label = "z_float"
            ).value
        } else {
            0f
        }
        tailSwing = transition.animateFloat(
            initialValue = -1f,
            targetValue = 1f,
            animationSpec = infiniteRepeatable(
                animation = tween(
                    durationMillis = if (activeIdle == PetIdleBehavior.TAIL_WAG || activeGesture == PetGesture.SCRATCH) 260 else 950,
                    easing = FastOutSlowInEasing
                ),
                repeatMode = RepeatMode.Reverse
            ),
            label = "tail"
        ).value
    } else {
        breatheScale = 1f
        zPhase = 0f
        tailSwing = 0f
    }

    // Base palette colors
    val natural = if (useNaturalPalette) PixelPetSprites.naturalPalette(species) else null
    val bodyColor = natural?.let { Color(it.body) } ?: when (mood) {
        PetMood.HAPPY -> accent
        PetMood.OKAY -> accent.copy(alpha = 0.88f)
        PetMood.SAD -> accent.copy(alpha = 0.68f)
        PetMood.ASLEEP -> accent.copy(alpha = 0.72f)
    }
    val darkColor = natural?.let { Color(it.dark) } ?: Color(darkenArgb(bodyColor.toArgb(), 0.72f))
    val lightColor = natural?.let { Color(it.light) } ?: Color(lightenArgb(bodyColor.toArgb(), 0.48f))
    val stripeColor = natural?.let { Color(it.stripe) } ?: Color(darkenArgb(bodyColor.toArgb(), 0.56f))
    val blushColor = natural?.let { Color(it.blush) } ?: Color(0xFFFF98A8)
    val ink = surface

    // Gesture & accessibility modifiers
    val canInteract = interactive && (onGesture != null || onTap != null)
    val lastTapTimeRef = remember { mutableLongStateOf(0L) }

    val semanticsModifier = if (canInteract) {
        Modifier.semantics {
            contentDescription = "${species.label} pet, ${mood.label}"
            customActions = PetGesture.entries.map { g ->
                CustomAccessibilityAction(label = g.accessibilityLabel) {
                    triggerGesture(g)
                    true
                }
            }
        }
    } else {
        Modifier
    }

    val gestureModifier = if (canInteract) {
        Modifier.pointerInput(species, mood, hapticsEnabled, animateActive) {
            val touchSlop = viewConfig.touchSlop
            val doubleTapTimeout = viewConfig.doubleTapTimeoutMillis
            val longPressTimeout = viewConfig.longPressTimeoutMillis

            awaitEachGesture {
                val down = awaitFirstDown(requireUnconsumed = false, pass = PointerEventPass.Initial)
                down.consume()
                val startPos = down.position
                val startMs = System.currentTimeMillis()
                var lastPos = startPos
                var directionChanges = 0
                var lastDirX = 0f
                var maxAbsDx = 0f
                var totalDy = 0f
                var isLongPressed = false
                var pointerUp = false

                // Long-press timer coroutine
                val longPressJob = scope.launch {
                    delay(longPressTimeout)
                    if (!pointerUp && maxAbsDx < touchSlop * 1.5f && abs(totalDy) < touchSlop * 1.5f) {
                        isLongPressed = true
                        triggerGesture(PetGesture.CUDDLE)
                    }
                }

                try {
                    while (true) {
                        val event = awaitPointerEvent(pass = PointerEventPass.Initial)
                        val change = event.changes.firstOrNull { it.id == down.id } ?: break
                        if (!change.pressed) {
                            pointerUp = true
                            change.consume()
                            break
                        }
                        val pos = change.position
                        val dx = pos.x - lastPos.x
                        if (abs(dx) > 4f) {
                            val dir = if (dx > 0) 1f else -1f
                            if (lastDirX != 0f && dir != lastDirX) directionChanges++
                            lastDirX = dir
                        }
                        maxAbsDx = maxOf(maxAbsDx, abs(pos.x - startPos.x))
                        totalDy = pos.y - startPos.y
                        lastPos = pos
                        // Consume so parent scroll view does NOT scroll while interacting with the pet
                        change.consume()
                    }
                } finally {
                    longPressJob.cancel()
                }

                if (isLongPressed) return@awaitEachGesture

                val elapsed = System.currentTimeMillis() - startMs
                val heightPx = this@pointerInput.size.height.toFloat().coerceAtLeast(1f)
                val normalizedY = startPos.y / heightPx

                when {
                    // Swipe up -> Jump
                    totalDy < -heightPx * 0.22f && abs(totalDy) > maxAbsDx -> {
                        triggerGesture(PetGesture.JUMP)
                    }
                    // Rub back and forth -> Scratch
                    directionChanges >= 2 || (maxAbsDx > touchSlop * 2.2f && normalizedY > 0.35f) -> {
                        triggerGesture(PetGesture.SCRATCH)
                    }
                    // Stroke head horizontally -> Pat
                    maxAbsDx > touchSlop * 1.4f && normalizedY <= 0.45f -> {
                        triggerGesture(PetGesture.PAT)
                    }
                    // Double tap -> High five
                    elapsed < longPressTimeout && (startMs - lastTapTimeRef.longValue) <= doubleTapTimeout -> {
                        lastTapTimeRef.longValue = 0L
                        triggerGesture(PetGesture.HIGH_FIVE)
                    }
                    // Single tap -> zone based (head = Pat, belly = Tickle)
                    else -> {
                        lastTapTimeRef.longValue = startMs
                        if (normalizedY <= 0.48f) {
                            triggerGesture(PetGesture.PAT)
                        } else {
                            triggerGesture(PetGesture.TICKLE)
                        }
                    }
                }
            }
        }
    } else {
        Modifier
    }

    val breatheY = if (animateActive) (breatheScale - 1f) * 20f else 0f
    val happyEyesClosed = activeGesture == PetGesture.PAT ||
        activeGesture == PetGesture.CUDDLE ||
        activeGesture == PetGesture.HIGH_FIVE
    val mouthOpenYawn = activeIdle == PetIdleBehavior.YAWN || activeGesture == PetGesture.TICKLE

    Canvas(
        modifier = modifier
            .size(size)
            .onGloballyPositioned { coords ->
                val bounds = coords.boundsInWindow()
                val visible = coords.isAttached && bounds.width > 0f && bounds.height > 0f
                if (isOnScreen != visible) isOnScreen = visible
            }
            .then(semanticsModifier)
            .then(gestureModifier)
    ) {
        val w = this.size.width
        val h = this.size.height
        val s = minOf(w, h)

        // Scene backdrop behind the pet
        drawSceneBackdrop(scene, accent)

        val totalScale = breatheScale * bounceScale.value
        val jumpPx = jumpOffset.value * s
        val stretchY = if (activeIdle == PetIdleBehavior.STRETCH) 1.07f else 1f
        val stretchX = if (activeIdle == PetIdleBehavior.STRETCH) 0.94f else 1f

        withTransform({
            translate(top = jumpPx)
            rotate(degrees = wiggleAngle.value, pivot = Offset(w / 2f, h * 0.72f))
            scale(scaleX = totalScale * stretchX, scaleY = totalScale * stretchY, pivot = Offset(w / 2f, h * 0.85f))
        }) {
            if (style == PetStyle.PIXEL) {
                val layered = PixelPetSprites.layered(
                    species = species,
                    mood = mood,
                    isBlinking = isBlinking,
                    happyEyesClosed = happyEyesClosed,
                    mouthOpenYawn = mouthOpenYawn,
                    lookShiftX = idleLookShiftX
                )
                val gridSize = PixelPetSprites.GRID_SIZE
                val cellPx = floor(s / gridSize.toFloat()).coerceAtLeast(1f)
                val spritePx = cellPx * gridSize
                val offsetX = floor((w - spritePx) / 2f)
                val offsetY = floor((h - spritePx) / 2f)

                // Separate per-part layer offsets (in crisp whole-pixel multiples)
                val tailShiftX = if (mood == PetMood.ASLEEP) 0f else (tailSwing * 0.85f) * cellPx
                val tailShiftY = if (activeGesture == PetGesture.SCRATCH) -cellPx * 0.5f else 0f
                val headShiftY = when {
                    activeGesture == PetGesture.PAT -> cellPx * 0.6f
                    activeIdle == PetIdleBehavior.YAWN -> -cellPx * 0.5f
                    mood == PetMood.SAD -> cellPx * 0.6f
                    else -> -breatheY * 0.25f * cellPx
                }
                val earsShiftY = headShiftY + if (activeGesture == PetGesture.PAT) cellPx * 0.4f else 0f
                val pawKickY = if (activeGesture == PetGesture.SCRATCH || activeGesture == PetGesture.HIGH_FIVE) {
                    -cellPx * 1.1f * abs(tailSwing)
                } else {
                    0f
                }

                fun drawLayer(layer: List<String>, dx: Float = 0f, dy: Float = 0f) {
                    for (r in 0 until gridSize) {
                        val row = layer[r]
                        for (c in 0 until gridSize) {
                            val ch = row[c]
                            if (ch == '.') continue
                            val color = when (ch) {
                                'B' -> bodyColor
                                'D' -> darkColor
                                'L' -> lightColor
                                'S' -> stripeColor
                                'E' -> Color(0xFF15191F)
                                'P' -> blushColor
                                'T' -> Color(0xFF72D6FF)
                                'W' -> Color(0xFFFFFFFF)
                                else -> bodyColor
                            }
                            val x0 = floor(offsetX + c * cellPx + dx)
                            val y0 = floor(offsetY + r * cellPx + dy)
                            val x1 = floor(offsetX + (c + 1) * cellPx + dx)
                            val y1 = floor(offsetY + (r + 1) * cellPx + dy)
                            drawRect(
                                color = color,
                                topLeft = Offset(x0, y0),
                                size = Size((x1 - x0).coerceAtLeast(1f), (y1 - y0).coerceAtLeast(1f))
                            )
                        }
                    }
                }

                drawLayer(layered.tail, dx = tailShiftX, dy = tailShiftY)
                drawLayer(layered.body)
                drawLayer(layered.paws, dy = pawKickY)
                drawLayer(layered.ears, dy = earsShiftY)
                drawLayer(layered.head, dy = headShiftY)
                drawLayer(layered.eyes, dy = headShiftY)
                drawLayer(layered.mouth, dy = headShiftY)

                // Accessories aligned pixel-perfectly to this species' head layer
                if (accessory != PetAccessory.NONE) {
                    val anchors = PixelPetSprites.accessoryAnchors(species)
                    drawPixelAccessoryCompose(
                        accessory = accessory,
                        anchors = anchors,
                        offsetX = offsetX,
                        offsetY = offsetY + headShiftY,
                        cellPx = cellPx
                    )
                }
            } else {
                drawClassicPet(
                    mood = mood,
                    bodyColor = bodyColor,
                    ink = ink,
                    isBlinking = isBlinking,
                    happyEyesClosed = happyEyesClosed,
                    mouthOpenYawn = mouthOpenYawn,
                    lookShiftX = idleLookShiftX,
                    accent = accent
                )
                drawAccessoryCompose(accessory = accessory, w = w, h = h, s = s)
            }
        }

        // Sleep floating Zs
        if (mood == PetMood.ASLEEP && animateActive) {
            drawFloatingZ(w * 0.72f, h * (0.28f - zPhase * 0.16f), s * 0.085f, accent.copy(alpha = (1f - zPhase).coerceIn(0f, 1f)))
            val z2 = (zPhase + 0.5f) % 1f
            drawFloatingZ(w * 0.8f, h * (0.24f - z2 * 0.14f), s * 0.06f, accent.copy(alpha = (1f - z2).coerceIn(0f, 1f)))
        }

        // Interactive particles (hearts, sparkles, z)
        if (animateActive && particles.isNotEmpty()) {
            val now = particleClockMs
            for (p in particles) {
                val t = ((now - p.bornMs).toFloat() / p.durationMs).coerceIn(0f, 1f)
                if (t <= 0f || t >= 1f) continue
                val px = (p.startX + p.driftX * t) * w
                val py = (p.startY - p.riseY * t) * h
                val alpha = (1f - t * t).coerceIn(0f, 1f)
                when (p.kind) {
                    PetParticleKind.HEART -> drawMiniHeart(Offset(px, py), s * 0.055f, Color(0xFFFF7AA2).copy(alpha = alpha))
                    PetParticleKind.SPARKLE -> drawMiniSparkle(Offset(px, py), s * 0.05f, Color(0xFFFFE066).copy(alpha = alpha))
                    PetParticleKind.Z -> drawFloatingZ(px, py, s * 0.055f, accent.copy(alpha = alpha))
                }
            }
        }
    }
}

private fun DrawScope.drawClassicPet(
    mood: PetMood,
    bodyColor: Color,
    ink: Color,
    isBlinking: Boolean,
    happyEyesClosed: Boolean,
    mouthOpenYawn: Boolean,
    lookShiftX: Int,
    accent: Color
) {
    val w = size.width
    val h = size.height
    val s = minOf(w, h)
    val cx = w / 2f
    val cy = h * 0.54f
    val bodyR = s * 0.36f

    // Ears
    val earPathL = Path().apply {
        moveTo(cx - bodyR * 0.72f, cy - bodyR * 0.55f)
        lineTo(cx - bodyR * 0.92f, cy - bodyR * 1.12f)
        lineTo(cx - bodyR * 0.25f, cy - bodyR * 0.85f)
        close()
    }
    val earPathR = Path().apply {
        moveTo(cx + bodyR * 0.72f, cy - bodyR * 0.55f)
        lineTo(cx + bodyR * 0.92f, cy - bodyR * 1.12f)
        lineTo(cx + bodyR * 0.25f, cy - bodyR * 0.85f)
        close()
    }
    drawPath(earPathL, bodyColor)
    drawPath(earPathR, bodyColor)

    // Body circle
    drawCircle(color = bodyColor, radius = bodyR, center = Offset(cx, cy))

    // Eyes
    val eyeY = cy - bodyR * 0.14f
    val eyeOffset = bodyR * 0.34f
    val lookPx = lookShiftX * bodyR * 0.08f
    val eyeStroke = Stroke(width = s * 0.032f, cap = StrokeCap.Round, join = StrokeJoin.Round)
    when {
        mood == PetMood.ASLEEP || isBlinking -> {
            drawLine(ink, Offset(cx - eyeOffset - bodyR * 0.13f, eyeY), Offset(cx - eyeOffset + bodyR * 0.13f, eyeY), strokeWidth = eyeStroke.width, cap = StrokeCap.Round)
            drawLine(ink, Offset(cx + eyeOffset - bodyR * 0.13f, eyeY), Offset(cx + eyeOffset + bodyR * 0.13f, eyeY), strokeWidth = eyeStroke.width, cap = StrokeCap.Round)
        }
        happyEyesClosed -> {
            val arcL = Path().apply {
                moveTo(cx - eyeOffset - bodyR * 0.13f, eyeY + bodyR * 0.04f)
                quadraticTo(cx - eyeOffset, eyeY - bodyR * 0.14f, cx - eyeOffset + bodyR * 0.13f, eyeY + bodyR * 0.04f)
            }
            val arcR = Path().apply {
                moveTo(cx + eyeOffset - bodyR * 0.13f, eyeY + bodyR * 0.04f)
                quadraticTo(cx + eyeOffset, eyeY - bodyR * 0.14f, cx + eyeOffset + bodyR * 0.13f, eyeY + bodyR * 0.04f)
            }
            drawPath(arcL, ink, style = eyeStroke)
            drawPath(arcR, ink, style = eyeStroke)
        }
        else -> {
            drawCircle(ink, radius = bodyR * 0.105f, center = Offset(cx - eyeOffset + lookPx, eyeY))
            drawCircle(ink, radius = bodyR * 0.105f, center = Offset(cx + eyeOffset + lookPx, eyeY))
            if (mood == PetMood.HAPPY) {
                drawCircle(Color.White, radius = bodyR * 0.038f, center = Offset(cx - eyeOffset + lookPx - bodyR * 0.03f, eyeY - bodyR * 0.03f))
                drawCircle(Color.White, radius = bodyR * 0.038f, center = Offset(cx + eyeOffset + lookPx - bodyR * 0.03f, eyeY - bodyR * 0.03f))
            }
        }
    }

    // Mouth
    val mouthY = cy + bodyR * 0.18f
    when {
        mouthOpenYawn -> {
            drawOval(color = ink, topLeft = Offset(cx - bodyR * 0.13f, mouthY - bodyR * 0.06f), size = Size(bodyR * 0.26f, bodyR * 0.24f))
        }
        mood == PetMood.HAPPY || happyEyesClosed -> {
            val smile = Path().apply {
                moveTo(cx - bodyR * 0.22f, mouthY)
                quadraticTo(cx, mouthY + bodyR * 0.2f, cx + bodyR * 0.22f, mouthY)
            }
            drawPath(smile, ink, style = eyeStroke)
        }
        mood == PetMood.SAD -> {
            val frown = Path().apply {
                moveTo(cx - bodyR * 0.2f, mouthY + bodyR * 0.1f)
                quadraticTo(cx, mouthY - bodyR * 0.08f, cx + bodyR * 0.2f, mouthY + bodyR * 0.1f)
            }
            drawPath(frown, ink, style = eyeStroke)
        }
        else -> {
            drawLine(ink, Offset(cx - bodyR * 0.16f, mouthY), Offset(cx + bodyR * 0.16f, mouthY), strokeWidth = eyeStroke.width, cap = StrokeCap.Round)
        }
    }
    // Unused parameter safety
    accent.alpha
}

private fun DrawScope.drawPixelAccessoryCompose(
    accessory: PetAccessory,
    anchors: PixelPetSprites.AccessoryAnchors,
    offsetX: Float,
    offsetY: Float,
    cellPx: Float
) {
    fun px(r: Int, c: Int, color: Color) {
        if (r !in 0 until PixelPetSprites.GRID_SIZE || c !in 0 until PixelPetSprites.GRID_SIZE) return
        val x0 = floor(offsetX + c * cellPx)
        val y0 = floor(offsetY + r * cellPx)
        val x1 = floor(offsetX + (c + 1) * cellPx)
        val y1 = floor(offsetY + (r + 1) * cellPx)
        drawRect(
            color = color,
            topLeft = Offset(x0, y0),
            size = Size((x1 - x0).coerceAtLeast(1f), (y1 - y0).coerceAtLeast(1f))
        )
    }

    val cr = anchors.crownRow
    val cc = anchors.crownCol
    val gr = anchors.glassesRow
    val gc = anchors.glassesCol
    when (accessory) {
        PetAccessory.NONE -> Unit
        PetAccessory.BOW -> {
            val r = anchors.bowRow; val c = anchors.bowCol
            val pink = Color(0xFFFF6E9E); val center = Color(0xFFFFD1E1)
            px(r, c - 1, pink); px(r + 1, c - 1, pink)
            px(r, c, center)
            px(r, c + 1, pink); px(r + 1, c + 1, pink)
        }
        PetAccessory.FLOWER -> {
            val r = anchors.bowRow; val c = anchors.bowCol
            val petal = Color(0xFFFFA8CC); val core = Color(0xFFFFE066)
            px(r - 1, c, petal); px(r + 1, c, petal); px(r, c - 1, petal); px(r, c + 1, petal)
            px(r, c, core)
        }
        PetAccessory.GLASSES -> {
            val frame = Color(0xFF1F242B); val lens = Color(0x8899E2FF)
            for (i in 0..2) {
                px(gr - 1, gc + i, frame); px(gr + 1, gc + i, frame)
                px(gr - 1, gc + 7 + i, frame); px(gr + 1, gc + 7 + i, frame)
            }
            px(gr, gc, frame); px(gr, gc + 1, lens); px(gr, gc + 2, frame)
            for (i in 3..6) px(gr, gc + i, frame)
            px(gr, gc + 7, frame); px(gr, gc + 8, lens); px(gr, gc + 9, frame)
        }
        PetAccessory.SUNGLASSES -> {
            val frame = Color(0xFF12161C); val tint = Color(0xFF283447); val shine = Color(0xFF90CAF9)
            for (i in 0..3) {
                px(gr - 1, gc + i, frame); px(gr, gc + i, tint); px(gr + 1, gc + i, frame)
                px(gr - 1, gc + 6 + i, frame); px(gr, gc + 6 + i, tint); px(gr + 1, gc + 6 + i, frame)
            }
            px(gr, gc + 1, shine); px(gr, gc + 7, shine)
            px(gr - 1, gc + 4, frame); px(gr - 1, gc + 5, frame)
        }
        PetAccessory.CAP -> {
            val capMain = Color(0xFFEF5350); val brim = Color(0xFFB71C1C)
            for (i in 0..8) px(cr + 2, cc - 1 + i, capMain)
            for (i in 1..7) px(cr + 1, cc - 1 + i, capMain)
            for (i in 0..10) px(cr + 3, cc - 1 + i, brim)
        }
        PetAccessory.SCARF -> {
            val scarfMain = Color(0xFFE53935); val stripe = Color(0xFFFFD54F)
            val sr = gr + 3
            for (c in 7..16) px(sr, c, if (c % 2 == 0) scarfMain else stripe)
            px(sr + 1, 14, scarfMain); px(sr + 2, 14, scarfMain)
            px(sr + 1, 15, stripe); px(sr + 2, 15, scarfMain)
        }
        PetAccessory.HEADPHONES -> {
            val band = Color(0xFF42A5F5); val cup = Color(0xFF263238); val pad = Color(0xFF90CAF9)
            for (c in 5..18) px(cr + 1, c, band)
            for (r in (cr + 2)..gr) { px(r, 4, cup); px(r, 19, cup) }
            px(gr - 1, 5, pad); px(gr, 5, pad); px(gr - 1, 18, pad); px(gr, 18, pad)
        }
        PetAccessory.PARTY_HAT -> {
            val cone = Color(0xFFFF7043); val stripe = Color(0xFFFFEE58); val pom = Color(0xFFFFEB3B)
            px(cr - 1, cc + 3, pom)
            px(cr, cc + 2, cone); px(cr, cc + 3, stripe); px(cr, cc + 4, cone)
            for (i in 1..5) px(cr + 1, cc + i, if (i % 2 == 0) stripe else cone)
            for (i in 0..6) px(cr + 2, cc + i, cone)
        }
        PetAccessory.WIZARD_HAT -> {
            val hat = Color(0xFF5E35B1); val star = Color(0xFFFFD54F); val brim = Color(0xFF311B92)
            px(cr - 2, cc + 4, star)
            px(cr - 1, cc + 3, hat); px(cr - 1, cc + 4, hat)
            px(cr, cc + 2, hat); px(cr, cc + 3, star); px(cr, cc + 4, hat)
            for (i in 1..5) px(cr + 1, cc + i, hat)
            for (i in -1..7) px(cr + 2, cc + i, brim)
        }
        PetAccessory.CROWN -> {
            val gold = Color(0xFFFFCA45); val gem = Color(0xFFFF5F7E)
            px(cr, cc, gold); px(cr, cc + 3, gold); px(cr, cc + 6, gold)
            for (i in 0..6) { px(cr + 1, cc + i, gold); px(cr + 2, cc + i, gold) }
            px(cr + 1, cc + 3, gem)
        }
    }
}

private fun DrawScope.drawMiniHeart(center: Offset, r: Float, color: Color) {
    val path = Path().apply {
        moveTo(center.x, center.y + r * 0.8f)
        cubicTo(center.x - r * 1.4f, center.y - r * 0.2f, center.x - r * 0.8f, center.y - r * 1.2f, center.x, center.y - r * 0.35f)
        cubicTo(center.x + r * 0.8f, center.y - r * 1.2f, center.x + r * 1.4f, center.y - r * 0.2f, center.x, center.y + r * 0.8f)
        close()
    }
    drawPath(path, color)
}

private fun DrawScope.drawMiniSparkle(center: Offset, r: Float, color: Color) {
    drawLine(color, Offset(center.x - r, center.y), Offset(center.x + r, center.y), strokeWidth = r * 0.35f, cap = StrokeCap.Round)
    drawLine(color, Offset(center.x, center.y - r), Offset(center.x, center.y + r), strokeWidth = r * 0.35f, cap = StrokeCap.Round)
}

private fun DrawScope.drawFloatingZ(x: Float, y: Float, s: Float, color: Color) {
    val stroke = (s * 0.22f).coerceAtLeast(1.5f)
    drawLine(color, Offset(x, y), Offset(x + s, y), strokeWidth = stroke, cap = StrokeCap.Round)
    drawLine(color, Offset(x + s, y), Offset(x, y + s), strokeWidth = stroke, cap = StrokeCap.Round)
    drawLine(color, Offset(x, y + s), Offset(x + s, y + s), strokeWidth = stroke, cap = StrokeCap.Round)
}

private fun DrawScope.drawSceneBackdrop(scene: PetScene, accent: Color) {
    val w = size.width
    val h = size.height
    val corner = CornerRadius(w * 0.14f, h * 0.14f)
    when (scene) {
        PetScene.NONE -> Unit
        PetScene.STARS -> {
            drawRoundRect(color = Color(0x44161B33), cornerRadius = corner)
            listOf(0.16f to 0.2f, 0.84f to 0.16f, 0.22f to 0.56f, 0.78f to 0.48f, 0.5f to 0.12f).forEach { (dx, dy) ->
                drawCircle(Color(0xDDFFE9A8), radius = minOf(w, h) * 0.018f, center = Offset(w * dx, h * dy))
            }
        }
        PetScene.MEADOW -> {
            drawRoundRect(color = Color(0x3378C9FF), cornerRadius = corner)
            drawRoundRect(color = Color(0x664CC970), topLeft = Offset(0f, h * 0.72f), size = Size(w, h * 0.28f), cornerRadius = CornerRadius(w * 0.12f, h * 0.12f))
        }
        PetScene.ROOM -> {
            drawRoundRect(color = accent.copy(alpha = 0.10f), cornerRadius = corner)
            drawRect(color = Color(0x448D6E63), topLeft = Offset(0f, h * 0.76f), size = Size(w, h * 0.24f))
            drawRect(color = Color(0x55FFF3C4), topLeft = Offset(w * 0.1f, h * 0.14f), size = Size(w * 0.22f, h * 0.22f))
        }
        PetScene.BEACH -> {
            drawRoundRect(color = Color(0x444FC3F7), cornerRadius = corner)
            drawCircle(Color(0xFFFFE066), radius = minOf(w, h) * 0.10f, center = Offset(w * 0.82f, h * 0.18f))
            drawRect(color = Color(0x660288D1), topLeft = Offset(0f, h * 0.60f), size = Size(w, h * 0.16f))
            drawRect(color = Color(0x88FFE082), topLeft = Offset(0f, h * 0.74f), size = Size(w, h * 0.26f))
        }
        PetScene.NIGHT_CITY -> {
            drawRoundRect(color = Color(0x7712192E), cornerRadius = corner)
            val towers = listOf(0.05f to 0.45f, 0.22f to 0.32f, 0.42f to 0.50f, 0.66f to 0.38f, 0.82f to 0.48f)
            towers.forEach { (tx, ty) ->
                drawRect(Color(0xBB1E2A4A), topLeft = Offset(w * tx, h * ty), size = Size(w * 0.14f, h * (1f - ty)))
                drawRect(Color(0xCCFFD54F), topLeft = Offset(w * (tx + 0.04f), h * (ty + 0.08f)), size = Size(w * 0.03f, h * 0.04f))
            }
        }
        PetScene.RAINY_WINDOW -> {
            drawRoundRect(color = Color(0x552C3E50), cornerRadius = corner)
            listOf(0.18f to 0.15f, 0.34f to 0.38f, 0.52f to 0.20f, 0.70f to 0.44f, 0.84f to 0.25f).forEach { (rx, ry) ->
                drawLine(Color(0xAA90CAF9), Offset(w * rx, h * ry), Offset(w * (rx - 0.03f), h * (ry + 0.12f)), strokeWidth = 2.2f, cap = StrokeCap.Round)
            }
        }
        PetScene.SPACE -> {
            drawRoundRect(color = Color(0x880B0D21), cornerRadius = corner)
            drawCircle(Color(0xFF9575CD), radius = minOf(w, h) * 0.11f, center = Offset(w * 0.18f, h * 0.22f))
            listOf(0.45f to 0.12f, 0.72f to 0.20f, 0.86f to 0.40f, 0.30f to 0.60f, 0.62f to 0.54f).forEach { (sx, sy) ->
                drawCircle(Color.White.copy(alpha = 0.85f), radius = minOf(w, h) * 0.015f, center = Offset(w * sx, h * sy))
            }
        }
        PetScene.SAKURA -> {
            drawRoundRect(color = Color(0x38F8BBD0), cornerRadius = corner)
            listOf(0.16f to 0.20f, 0.38f to 0.14f, 0.76f to 0.26f, 0.22f to 0.62f, 0.82f to 0.60f).forEach { (px, py) ->
                drawCircle(Color(0xCCF48FB1), radius = minOf(w, h) * 0.025f, center = Offset(w * px, h * py))
            }
        }
        PetScene.SNOW -> {
            drawRoundRect(color = Color(0x4437474F), cornerRadius = corner)
            drawRect(color = Color(0xAAECEFF1), topLeft = Offset(0f, h * 0.78f), size = Size(w, h * 0.22f))
            listOf(0.15f to 0.18f, 0.35f to 0.30f, 0.55f to 0.16f, 0.75f to 0.34f, 0.86f to 0.20f).forEach { (fx, fy) ->
                drawCircle(Color(0xEEFFFFFF), radius = minOf(w, h) * 0.02f, center = Offset(w * fx, h * fy))
            }
        }
    }
}

private fun DrawScope.drawAccessoryCompose(
    accessory: PetAccessory,
    w: Float,
    h: Float,
    s: Float
) {
    val cx = w / 2f
    when (accessory) {
        PetAccessory.NONE -> Unit
        PetAccessory.BOW -> {
            val bx = cx + s * 0.2f
            val by = h * 0.23f
            val r = s * 0.08f
            drawCircle(Color(0xFFFF6E9E), radius = r, center = Offset(bx - r, by))
            drawCircle(Color(0xFFFF6E9E), radius = r, center = Offset(bx + r, by))
            drawCircle(Color(0xFFFFD1E1), radius = r * 0.55f, center = Offset(bx, by))
        }
        PetAccessory.GLASSES -> {
            val ey = h * 0.49f
            val sep = s * 0.14f
            val stroke = Stroke(width = s * 0.025f)
            drawCircle(Color(0xFF1F242B), radius = s * 0.085f, center = Offset(cx - sep, ey), style = stroke)
            drawCircle(Color(0xFF1F242B), radius = s * 0.085f, center = Offset(cx + sep, ey), style = stroke)
            drawLine(Color(0xFF1F242B), Offset(cx - sep + s * 0.085f, ey), Offset(cx + sep - s * 0.085f, ey), strokeWidth = stroke.width)
        }
        PetAccessory.CAP, PetAccessory.PARTY_HAT, PetAccessory.WIZARD_HAT -> {
            val col = when (accessory) {
                PetAccessory.CAP -> Color(0xFFEF5350)
                PetAccessory.PARTY_HAT -> Color(0xFFFF7043)
                else -> Color(0xFF5E35B1)
            }
            val path = Path().apply {
                moveTo(cx - s * 0.18f, h * 0.26f)
                lineTo(cx, h * 0.08f)
                lineTo(cx + s * 0.18f, h * 0.26f)
                close()
            }
            drawPath(path, col)
        }
        PetAccessory.FLOWER -> {
            drawCircle(Color(0xFFFFA8CC), radius = s * 0.06f, center = Offset(cx + s * 0.20f, h * 0.22f))
            drawCircle(Color(0xFFFFE066), radius = s * 0.028f, center = Offset(cx + s * 0.20f, h * 0.22f))
        }
        PetAccessory.SCARF -> {
            drawRoundRect(
                color = Color(0xFFE53935),
                topLeft = Offset(cx - s * 0.26f, h * 0.68f),
                size = Size(s * 0.52f, s * 0.08f),
                cornerRadius = CornerRadius(s * 0.04f, s * 0.04f)
            )
        }
        PetAccessory.HEADPHONES -> {
            drawCircle(Color(0xFF42A5F5), radius = s * 0.08f, center = Offset(cx - s * 0.34f, h * 0.50f))
            drawCircle(Color(0xFF42A5F5), radius = s * 0.08f, center = Offset(cx + s * 0.34f, h * 0.50f))
        }
        PetAccessory.SUNGLASSES -> {
            val ey = h * 0.49f; val sep = s * 0.14f
            drawCircle(Color(0xFF1F242B), radius = s * 0.09f, center = Offset(cx - sep, ey))
            drawCircle(Color(0xFF1F242B), radius = s * 0.09f, center = Offset(cx + sep, ey))
            drawLine(Color(0xFF1F242B), Offset(cx - sep, ey), Offset(cx + sep, ey), strokeWidth = s * 0.03f)
        }
        PetAccessory.CROWN -> {
            val cw = s * 0.28f
            val ch = s * 0.14f
            val top = h * 0.12f
            val crown = Path().apply {
                moveTo(cx - cw / 2f, top + ch)
                lineTo(cx - cw / 2f, top)
                lineTo(cx - cw * 0.18f, top + ch * 0.48f)
                lineTo(cx, top)
                lineTo(cx + cw * 0.18f, top + ch * 0.48f)
                lineTo(cx + cw / 2f, top)
                lineTo(cx + cw / 2f, top + ch)
                close()
            }
            drawPath(crown, Color(0xFFFFCA45))
            drawCircle(Color(0xFFFF5F7E), radius = s * 0.024f, center = Offset(cx, top + ch * 0.68f))
        }
    }
}

/**
 * Renders the pet in Classic vector or crisp integer-scaled 24x24 Pixel style (zero smoothing)
 * with optional scene, natural palette, and aligned accessory onto a [Bitmap] for the Glance widget.
 */
internal fun renderPetBitmap(
    mood: PetMood,
    accentArgb: Int = 0xFF8EF086.toInt(),
    inkArgb: Int = 0xFF080B08.toInt(),
    sizePx: Int = 192,
    style: PetStyle = PetStyle.CLASSIC,
    species: PixelSpecies = PixelSpecies.CAT,
    accessory: PetAccessory = PetAccessory.NONE,
    scene: PetScene = PetScene.NONE,
    useNaturalPalette: Boolean = false
): Bitmap {
    val safeSize = if (style == PetStyle.PIXEL) {
        val factor = (sizePx / PixelPetSprites.GRID_SIZE).coerceAtLeast(1)
        factor * PixelPetSprites.GRID_SIZE
    } else {
        sizePx.coerceAtLeast(24)
    }
    val bitmap = Bitmap.createBitmap(safeSize, safeSize, Bitmap.Config.ARGB_8888)
    val canvas = AndroidCanvas(bitmap)
    val paint = Paint().apply {
        isAntiAlias = style != PetStyle.PIXEL
        isFilterBitmap = false
    }

    // Scene backdrop
    when (scene) {
        PetScene.NONE -> Unit
        PetScene.STARS -> {
            paint.thisStyleFill()
            paint.color = 0x33161B33
            canvas.drawRoundRect(RectF(0f, 0f, safeSize.toFloat(), safeSize.toFloat()), safeSize * 0.14f, safeSize * 0.14f, paint)
            paint.color = 0xCCFFE9A8.toInt()
            val dots = listOf(0.16f to 0.2f, 0.84f to 0.16f, 0.22f to 0.56f, 0.78f to 0.48f, 0.5f to 0.12f)
            for ((dx, dy) in dots) {
                canvas.drawCircle(safeSize * dx, safeSize * dy, safeSize * 0.02f, paint)
            }
        }
        PetScene.MEADOW -> {
            paint.thisStyleFill()
            paint.color = 0x2A78C9FF
            canvas.drawRoundRect(RectF(0f, 0f, safeSize.toFloat(), safeSize.toFloat()), safeSize * 0.14f, safeSize * 0.14f, paint)
            paint.color = 0x554CC970
            canvas.drawRoundRect(RectF(0f, safeSize * 0.72f, safeSize.toFloat(), safeSize.toFloat()), safeSize * 0.12f, safeSize * 0.12f, paint)
        }
        PetScene.BEACH -> {
            paint.thisStyleFill()
            paint.color = 0x554FC3F7
            canvas.drawRoundRect(RectF(0f, 0f, safeSize.toFloat(), safeSize.toFloat()), safeSize * 0.14f, safeSize * 0.14f, paint)
            paint.color = 0x88FFE082.toInt()
            canvas.drawRect(0f, safeSize * 0.74f, safeSize.toFloat(), safeSize.toFloat(), paint)
        }
        PetScene.NIGHT_CITY -> {
            paint.thisStyleFill()
            paint.color = 0x9912192E.toInt()
            canvas.drawRoundRect(RectF(0f, 0f, safeSize.toFloat(), safeSize.toFloat()), safeSize * 0.14f, safeSize * 0.14f, paint)
        }
        PetScene.RAINY_WINDOW -> {
            paint.thisStyleFill()
            paint.color = 0x662C3E50
            canvas.drawRoundRect(RectF(0f, 0f, safeSize.toFloat(), safeSize.toFloat()), safeSize * 0.14f, safeSize * 0.14f, paint)
        }
        PetScene.SPACE -> {
            paint.thisStyleFill()
            paint.color = 0x990B0D21.toInt()
            canvas.drawRoundRect(RectF(0f, 0f, safeSize.toFloat(), safeSize.toFloat()), safeSize * 0.14f, safeSize * 0.14f, paint)
        }
        PetScene.SAKURA -> {
            paint.thisStyleFill()
            paint.color = 0x44F8BBD0
            canvas.drawRoundRect(RectF(0f, 0f, safeSize.toFloat(), safeSize.toFloat()), safeSize * 0.14f, safeSize * 0.14f, paint)
        }
        PetScene.SNOW -> {
            paint.thisStyleFill()
            paint.color = 0x5537474F
            canvas.drawRoundRect(RectF(0f, 0f, safeSize.toFloat(), safeSize.toFloat()), safeSize * 0.14f, safeSize * 0.14f, paint)
            paint.color = 0xAAECEFF1.toInt()
            canvas.drawRect(0f, safeSize * 0.78f, safeSize.toFloat(), safeSize.toFloat(), paint)
        }
        PetScene.ROOM -> {
            paint.thisStyleFill()
            paint.color = (accentArgb and 0x00FFFFFF) or 0x18000000
            canvas.drawRoundRect(RectF(0f, 0f, safeSize.toFloat(), safeSize.toFloat()), safeSize * 0.14f, safeSize * 0.14f, paint)
            paint.color = 0x338D6E63
            canvas.drawRect(0f, safeSize * 0.76f, safeSize.toFloat(), safeSize.toFloat(), paint)
        }
    }

    if (style == PetStyle.PIXEL) {
        val natural = if (useNaturalPalette) PixelPetSprites.naturalPalette(species) else null
        val body = natural?.body ?: accentArgb
        val dark = natural?.dark ?: darkenArgb(body, 0.72f)
        val light = natural?.light ?: lightenArgb(body, 0.48f)
        val stripe = natural?.stripe ?: darkenArgb(body, 0.56f)
        val blush = natural?.blush ?: 0xFFFF98A8.toInt()
        val grid = PixelPetSprites.grid(species = species, mood = mood)
        val gridSize = PixelPetSprites.GRID_SIZE
        val cell = safeSize / gridSize
        paint.style = Paint.Style.FILL

        for (r in 0 until gridSize) {
            val row = grid[r]
            for (c in 0 until gridSize) {
                val ch = row[c]
                if (ch == '.') continue
                paint.color = when (ch) {
                    'B' -> body
                    'D' -> dark
                    'L' -> light
                    'S' -> stripe
                    'E' -> 0xFF15191F.toInt()
                    'P' -> blush
                    'T' -> 0xFF72D6FF.toInt()
                    'W' -> 0xFFFFFFFF.toInt()
                    else -> body
                }
                canvas.drawRect(
                    (c * cell).toFloat(),
                    (r * cell).toFloat(),
                    ((c + 1) * cell).toFloat(),
                    ((r + 1) * cell).toFloat(),
                    paint
                )
            }
        }
        drawAccessoryBitmap(canvas, paint, accessory, species, cell)
    } else {
        val cx = safeSize / 2f
        val cy = safeSize * 0.54f
        val bodyR = safeSize * 0.36f
        paint.style = Paint.Style.FILL
        paint.color = accentArgb
        canvas.drawCircle(cx, cy, bodyR, paint)
        paint.color = inkArgb
        val eyeY = cy - bodyR * 0.14f
        val eyeSep = bodyR * 0.34f
        canvas.drawCircle(cx - eyeSep, eyeY, bodyR * 0.1f, paint)
        canvas.drawCircle(cx + eyeSep, eyeY, bodyR * 0.1f, paint)
    }

    return bitmap
}

private fun Paint.thisStyleFill() {
    this.style = Paint.Style.FILL
}

private fun drawAccessoryBitmap(
    canvas: AndroidCanvas,
    paint: Paint,
    accessory: PetAccessory,
    species: PixelSpecies,
    cell: Int
) {
    val anchors = PixelPetSprites.accessoryAnchors(species)
    val cr = anchors.crownRow; val cc = anchors.crownCol
    val gr = anchors.glassesRow; val gc = anchors.glassesCol
    fun px(r: Int, c: Int, color: Int) {
        if (r !in 0 until PixelPetSprites.GRID_SIZE || c !in 0 until PixelPetSprites.GRID_SIZE) return
        paint.color = color
        canvas.drawRect((c * cell).toFloat(), (r * cell).toFloat(), ((c + 1) * cell).toFloat(), ((r + 1) * cell).toFloat(), paint)
    }
    paint.style = Paint.Style.FILL
    when (accessory) {
        PetAccessory.NONE -> Unit
        PetAccessory.BOW -> {
            val r = anchors.bowRow; val c = anchors.bowCol
            px(r, c - 1, 0xFFFF6E9E.toInt()); px(r + 1, c - 1, 0xFFFF6E9E.toInt())
            px(r, c, 0xFFFFD1E1.toInt())
            px(r, c + 1, 0xFFFF6E9E.toInt()); px(r + 1, c + 1, 0xFFFF6E9E.toInt())
        }
        PetAccessory.FLOWER -> {
            val r = anchors.bowRow; val c = anchors.bowCol
            px(r - 1, c, 0xFFFFA8CC.toInt()); px(r + 1, c, 0xFFFFA8CC.toInt())
            px(r, c - 1, 0xFFFFA8CC.toInt()); px(r, c + 1, 0xFFFFA8CC.toInt())
            px(r, c, 0xFFFFE066.toInt())
        }
        PetAccessory.GLASSES -> {
            val frame = 0xFF1F242B.toInt(); val lens = 0x8899E2FF.toInt()
            for (i in 0..2) {
                px(gr - 1, gc + i, frame); px(gr + 1, gc + i, frame)
                px(gr - 1, gc + 7 + i, frame); px(gr + 1, gc + 7 + i, frame)
            }
            px(gr, gc, frame); px(gr, gc + 1, lens); px(gr, gc + 2, frame)
            for (i in 3..6) px(gr, gc + i, frame)
            px(gr, gc + 7, frame); px(gr, gc + 8, lens); px(gr, gc + 9, frame)
        }
        PetAccessory.SUNGLASSES -> {
            val frame = 0xFF12161C.toInt(); val tint = 0xFF283447.toInt(); val shine = 0xFF90CAF9.toInt()
            for (i in 0..3) {
                px(gr - 1, gc + i, frame); px(gr, gc + i, tint); px(gr + 1, gc + i, frame)
                px(gr - 1, gc + 6 + i, frame); px(gr, gc + 6 + i, tint); px(gr + 1, gc + 6 + i, frame)
            }
            px(gr, gc + 1, shine); px(gr, gc + 7, shine)
            px(gr - 1, gc + 4, frame); px(gr - 1, gc + 5, frame)
        }
        PetAccessory.CAP -> {
            val capMain = 0xFFEF5350.toInt(); val brim = 0xFFB71C1C.toInt()
            for (i in 0..8) px(cr + 2, cc - 1 + i, capMain)
            for (i in 1..7) px(cr + 1, cc - 1 + i, capMain)
            for (i in 0..10) px(cr + 3, cc - 1 + i, brim)
        }
        PetAccessory.SCARF -> {
            val scarfMain = 0xFFE53935.toInt(); val stripe = 0xFFFFD54F.toInt()
            val sr = gr + 3
            for (c in 7..16) px(sr, c, if (c % 2 == 0) scarfMain else stripe)
            px(sr + 1, 14, scarfMain); px(sr + 2, 14, scarfMain)
            px(sr + 1, 15, stripe); px(sr + 2, 15, scarfMain)
        }
        PetAccessory.HEADPHONES -> {
            val band = 0xFF42A5F5.toInt(); val cup = 0xFF263238.toInt(); val pad = 0xFF90CAF9.toInt()
            for (c in 5..18) px(cr + 1, c, band)
            for (r in (cr + 2)..gr) { px(r, 4, cup); px(r, 19, cup) }
            px(gr - 1, 5, pad); px(gr, 5, pad); px(gr - 1, 18, pad); px(gr, 18, pad)
        }
        PetAccessory.PARTY_HAT -> {
            val cone = 0xFFFF7043.toInt(); val stripe = 0xFFFFEE58.toInt(); val pom = 0xFFFFEB3B.toInt()
            px(cr - 1, cc + 3, pom)
            px(cr, cc + 2, cone); px(cr, cc + 3, stripe); px(cr, cc + 4, cone)
            for (i in 1..5) px(cr + 1, cc + i, if (i % 2 == 0) stripe else cone)
            for (i in 0..6) px(cr + 2, cc + i, cone)
        }
        PetAccessory.WIZARD_HAT -> {
            val hat = 0xFF5E35B1.toInt(); val star = 0xFFFFD54F.toInt(); val brim = 0xFF311B92.toInt()
            px(cr - 2, cc + 4, star)
            px(cr - 1, cc + 3, hat); px(cr - 1, cc + 4, hat)
            px(cr, cc + 2, hat); px(cr, cc + 3, star); px(cr, cc + 4, hat)
            for (i in 1..5) px(cr + 1, cc + i, hat)
            for (i in -1..7) px(cr + 2, cc + i, brim)
        }
        PetAccessory.CROWN -> {
            val gold = 0xFFFFCA45.toInt(); val gem = 0xFFFF5F7E.toInt()
            px(cr, cc, gold); px(cr, cc + 3, gold); px(cr, cc + 6, gold)
            for (i in 0..6) { px(cr + 1, cc + i, gold); px(cr + 2, cc + i, gold) }
            px(cr + 1, cc + 3, gem)
        }
    }
}

internal fun resolvePetColorArgb(option: PetColorOption, mood: PetMood): Int =
    option.argb ?: moodColorHex(mood)

internal fun moodColorHex(mood: PetMood): Int = when (mood) {
    PetMood.HAPPY -> 0xFF8EF086.toInt()
    PetMood.OKAY -> 0xFFFFC861.toInt()
    PetMood.SAD -> 0xFFFF7A7A.toInt()
    PetMood.ASLEEP -> 0xFF8FB8FF.toInt()
}

private fun darkenArgb(argb: Int, factor: Float): Int {
    val a = (argb ushr 24) and 0xFF
    val r = (((argb ushr 16) and 0xFF) * factor).toInt().coerceIn(0, 255)
    val g = (((argb ushr 8) and 0xFF) * factor).toInt().coerceIn(0, 255)
    val b = ((argb and 0xFF) * factor).toInt().coerceIn(0, 255)
    return (a shl 24) or (r shl 16) or (g shl 8) or b
}

private fun lightenArgb(argb: Int, amount: Float): Int {
    val a = (argb ushr 24) and 0xFF
    val r = ((argb ushr 16) and 0xFF)
    val g = ((argb ushr 8) and 0xFF)
    val b = (argb and 0xFF)
    val nr = (r + ((255 - r) * amount)).toInt().coerceIn(0, 255)
    val ng = (g + ((255 - g) * amount)).toInt().coerceIn(0, 255)
    val nb = (b + ((255 - b) * amount)).toInt().coerceIn(0, 255)
    return (a shl 24) or (nr shl 16) or (ng shl 8) or nb
}
