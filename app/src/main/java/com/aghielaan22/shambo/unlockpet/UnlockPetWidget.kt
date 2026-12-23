package com.aghielaan22.shambo.unlockpet

import android.content.Context
import android.graphics.Color as AndroidColor
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.glance.GlanceId
import androidx.glance.GlanceModifier
import androidx.glance.Image
import androidx.glance.ImageProvider
import androidx.glance.LocalContext
import androidx.glance.LocalSize
import androidx.glance.action.ActionParameters
import androidx.glance.action.actionStartActivity
import androidx.glance.action.clickable
import androidx.glance.appwidget.GlanceAppWidget
import androidx.glance.appwidget.GlanceAppWidgetManager
import androidx.glance.appwidget.GlanceAppWidgetReceiver
import androidx.glance.appwidget.SizeMode
import androidx.glance.appwidget.action.ActionCallback
import androidx.glance.appwidget.action.actionRunCallback
import androidx.glance.appwidget.cornerRadius
import androidx.glance.appwidget.provideContent
import androidx.glance.appwidget.updateAll
import androidx.glance.background
import androidx.glance.layout.Alignment
import androidx.glance.layout.Box
import androidx.glance.layout.Column
import androidx.glance.layout.Row
import androidx.glance.layout.Spacer
import androidx.glance.layout.fillMaxSize
import androidx.glance.layout.fillMaxWidth
import androidx.glance.layout.height
import androidx.glance.layout.padding
import androidx.glance.layout.size
import androidx.glance.layout.width
import androidx.glance.text.FontWeight
import androidx.glance.text.Text
import androidx.glance.text.TextStyle
import androidx.glance.unit.ColorProvider
import com.aghielaan22.shambo.MainActivity
import java.time.Instant
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import kotlinx.coroutines.runBlocking

class StartFocusWidgetAction : ActionCallback {
    override suspend fun onAction(
        context: Context,
        glanceId: GlanceId,
        parameters: ActionParameters
    ) {
        PetRepository(context).startFocus(25)
    }
}

class PatPetWidgetAction : ActionCallback {
    override suspend fun onAction(
        context: Context,
        glanceId: GlanceId,
        parameters: ActionParameters
    ) {
        PetRepository(context).patFromWidget()
    }
}

class UnlockPetWidget : GlanceAppWidget() {

    override val sizeMode: SizeMode = SizeMode.Exact

    override suspend fun provideGlance(context: Context, id: GlanceId) {
        val store = PetStore(context)
        val initial = store.read()
        val appWidgetId = runCatching {
            GlanceAppWidgetManager(context).getAppWidgetId(id)
        }.getOrDefault(0)
        val config = store.loadWidgetConfig(appWidgetId)

        provideContent {
            val snap by store.snapshot.collectAsState(initial = initial)
            WidgetBody(snap = snap, config = config)
        }
    }

    companion object {
        suspend fun refreshAll(context: Context) {
            UnlockPetWidget().updateAll(context)
        }
    }
}

@Composable
private fun WidgetBody(snap: PetSnapshot, config: WidgetInstanceConfig) {
    val context = LocalContext.current
    val size = LocalSize.current
    val state = snap.state
    val settings = snap.settings
    val density = context.resources.displayMetrics.density.coerceAtLeast(1f)

    val minDimDp = minOf(size.width.value, size.height.value).coerceAtLeast(72f)
    val isTiny = size.width < 120.dp || size.height < 110.dp
    val petDp = when {
        config.layout == WidgetLayout.PET_ONLY || config.layout == WidgetLayout.SCENE ->
            (minDimDp * 0.78f).coerceIn(56f, 220f).dp
        isTiny -> (minDimDp * 0.72f).coerceIn(48f, 120f).dp
        else -> (minDimDp * 0.48f).coerceIn(52f, 130f).dp
    }

    val rawPetPx = (petDp.value * density).toInt().coerceAtLeast(PixelPetSprites.GRID_SIZE * 2)
    val bitmapSizePx = if (settings.petStyle == PetStyle.PIXEL) {
        (rawPetPx / PixelPetSprites.GRID_SIZE).coerceAtLeast(2) * PixelPetSprites.GRID_SIZE
    } else {
        rawPetPx
    }

    val petArgb = resolvePetColorArgb(settings.petColor, state.mood)
    val moodArgb = moodColorHex(state.mood)
    val effectiveAccessory = if (settings.petAccessory != PetAccessory.NONE && !state.isAccessoryOwned(settings.petAccessory)) {
        PetAccessory.NONE
    } else {
        settings.petAccessory
    }
    val effectiveScene = if (config.sceneBackground != PetScene.NONE && state.isSceneOwned(config.sceneBackground)) {
        config.sceneBackground
    } else {
        PetScene.NONE
    }

    val bitmap = renderPetBitmap(
        mood = state.mood,
        accentArgb = petArgb,
        inkArgb = 0xFF080B08.toInt(),
        sizePx = bitmapSizePx,
        style = settings.petStyle,
        species = settings.pixelSpecies,
        accessory = effectiveAccessory,
        scene = effectiveScene,
        useNaturalPalette = settings.petColor == PetColorOption.NATURAL
    )

    val bgAlpha = (config.opacity.coerceIn(PetSettings.MIN_WIDGET_OPACITY, 1f) * 255).toInt()
    val bgColor = Color(AndroidColor.argb(bgAlpha, 12, 16, 14))
    val primaryTextColor = when (config.textColor) {
        WidgetTextColor.LIGHT -> Color(0xFFF5F8F6)
        WidgetTextColor.DARK -> Color(0xFF101412)
        WidgetTextColor.ACCENT -> Color(petArgb)
        WidgetTextColor.AUTO -> Color(0xFFF2F6F4)
    }
    val mutedTextColor = primaryTextColor.copy(alpha = 0.72f)
    val moodColor = Color(moodArgb)

    val goalDelta = settings.dailyUnlockGoal - state.unlocksToday
    val unlockSummary = if (goalDelta >= 0) {
        "${state.unlocksToday}/${settings.dailyUnlockGoal} ($goalDelta left)"
    } else {
        "${state.unlocksToday}/${settings.dailyUnlockGoal} (${-goalDelta} over)"
    }
    val streak = PetEngine.currentStreak(state.history)
    val focusEndLabel = state.focusEndMs?.let { endMs ->
        runCatching {
            Instant.ofEpochMilli(endMs)
                .atZone(ZoneId.systemDefault())
                .toLocalTime()
                .format(DateTimeFormatter.ofPattern("HH:mm"))
        }.getOrNull()
    }

    val tapAction = when (config.tapAction) {
        WidgetTapAction.OPEN_PET -> actionStartActivity<MainActivity>()
        WidgetTapAction.START_FOCUS -> actionRunCallback<StartFocusWidgetAction>()
        WidgetTapAction.PAT -> actionRunCallback<PatPetWidgetAction>()
    }

    Box(
        modifier = GlanceModifier
            .fillMaxSize()
            .cornerRadius(config.cornerRadiusDp.dp)
            .background(bgColor)
            .clickable(tapAction)
            .padding(if (isTiny) 6.dp else 10.dp),
        contentAlignment = Alignment.Center
    ) {
        when (config.layout) {
            WidgetLayout.PET_ONLY, WidgetLayout.SCENE -> {
                Column(
                    modifier = GlanceModifier.fillMaxSize(),
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Image(
                        provider = ImageProvider(bitmap),
                        contentDescription = settings.petName,
                        modifier = GlanceModifier.size(petDp)
                    )
                    if (config.layout == WidgetLayout.SCENE && config.showName) {
                        Spacer(GlanceModifier.height(4.dp))
                        Text(
                            text = settings.petName,
                            style = TextStyle(color = ColorProvider(primaryTextColor), fontSize = 12.sp, fontWeight = FontWeight.Medium)
                        )
                    }
                }
            }

            WidgetLayout.STATS -> {
                Column(
                    modifier = GlanceModifier.fillMaxSize(),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically, modifier = GlanceModifier.fillMaxWidth()) {
                        Image(
                            provider = ImageProvider(bitmap),
                            contentDescription = settings.petName,
                            modifier = GlanceModifier.size(petDp * 0.85f)
                        )
                        Spacer(GlanceModifier.width(8.dp))
                        Column(modifier = GlanceModifier.defaultWeight()) {
                            if (config.showName) {
                                Text(settings.petName, style = TextStyle(color = ColorProvider(primaryTextColor), fontSize = 14.sp, fontWeight = FontWeight.Bold))
                            }
                            if (config.showMood) {
                                Text(state.mood.label, style = TextStyle(color = ColorProvider(moodColor), fontSize = 12.sp))
                            }
                            if (config.showHealth) {
                                Text("HP ${state.health}%", style = TextStyle(color = ColorProvider(primaryTextColor), fontSize = 11.sp))
                            }
                        }
                    }
                    Spacer(GlanceModifier.height(6.dp))
                    if (config.showUnlocks) {
                        Text(unlockSummary, style = TextStyle(color = ColorProvider(mutedTextColor), fontSize = 11.sp))
                    }
                    if (config.showStreak || config.showCoins) {
                        val meta = buildList {
                            if (config.showStreak) add("Streak ${formatCount(streak, "day")}")
                            if (config.showCoins) add(formatCount(state.coins, "coin"))
                        }.joinToString(" · ")
                        Text(meta, style = TextStyle(color = ColorProvider(mutedTextColor), fontSize = 11.sp))
                    }
                    Spacer(GlanceModifier.height(4.dp))
                    FocusStatusRow(focusEndLabel, primaryTextColor, moodColor)
                }
            }

            WidgetLayout.CARD -> {
                Row(
                    modifier = GlanceModifier.fillMaxSize(),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Image(
                        provider = ImageProvider(bitmap),
                        contentDescription = settings.petName,
                        modifier = GlanceModifier.size(petDp)
                    )
                    if (!isTiny) {
                        Spacer(GlanceModifier.width(8.dp))
                        Column(modifier = GlanceModifier.defaultWeight()) {
                            if (config.showName) {
                                Text(settings.petName, style = TextStyle(color = ColorProvider(primaryTextColor), fontSize = 14.sp, fontWeight = FontWeight.Bold))
                            }
                            if (config.showMood) {
                                Text(state.mood.label, style = TextStyle(color = ColorProvider(moodColor), fontSize = 12.sp))
                            }
                            if (config.showHealth) {
                                Text("HP ${state.health}%", style = TextStyle(color = ColorProvider(primaryTextColor), fontSize = 11.sp))
                            }
                            if (config.showUnlocks) {
                                Text(unlockSummary, style = TextStyle(color = ColorProvider(mutedTextColor), fontSize = 11.sp))
                            }
                            if (config.showStreak) {
                                Text("Streak: ${formatCount(streak, "day")}", style = TextStyle(color = ColorProvider(mutedTextColor), fontSize = 11.sp))
                            }
                            if (config.showCoins) {
                                Text(formatCount(state.coins, "coin"), style = TextStyle(color = ColorProvider(mutedTextColor), fontSize = 11.sp))
                            }
                            Spacer(GlanceModifier.height(2.dp))
                            FocusStatusRow(focusEndLabel, primaryTextColor, moodColor)
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun FocusStatusRow(
    focusEndLabel: String?,
    primaryTextColor: Color,
    accentColor: Color
) {
    if (focusEndLabel != null) {
        Text(
            text = "Focusing until $focusEndLabel",
            style = TextStyle(color = ColorProvider(accentColor), fontSize = 11.sp, fontWeight = FontWeight.Medium)
        )
    } else {
        Box(
            modifier = GlanceModifier
                .cornerRadius(8.dp)
                .background(accentColor.copy(alpha = 0.22f))
                .clickable(actionRunCallback<StartFocusWidgetAction>())
                .padding(horizontal = 8.dp, vertical = 3.dp)
        ) {
            Text(
                text = "Focus 25m",
                style = TextStyle(color = ColorProvider(primaryTextColor), fontSize = 10.sp, fontWeight = FontWeight.Medium)
            )
        }
    }
}

class UnlockPetWidgetReceiver : GlanceAppWidgetReceiver() {
    override val glanceAppWidget: GlanceAppWidget = UnlockPetWidget()

    override fun onEnabled(context: Context) {
        super.onEnabled(context)
        UnlockPetScheduler.ensureScheduled(context)
        runBlocking {
            UnlockPetWidget.refreshAll(context)
        }
    }
}
