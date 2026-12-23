package com.aghielaan22.shambo.unlockpet

import android.content.Context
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
import androidx.glance.action.actionStartActivity
import androidx.glance.action.clickable
import androidx.glance.appwidget.GlanceAppWidget
import androidx.glance.appwidget.GlanceAppWidgetReceiver
import androidx.glance.appwidget.cornerRadius
import androidx.glance.appwidget.provideContent
import androidx.glance.appwidget.updateAll
import androidx.glance.background
import androidx.glance.layout.Alignment
import androidx.glance.layout.Column
import androidx.glance.layout.Row
import androidx.glance.layout.Spacer
import androidx.glance.layout.fillMaxSize
import androidx.glance.layout.padding
import androidx.glance.layout.size
import androidx.glance.layout.width
import androidx.glance.text.FontWeight
import androidx.glance.text.Text
import androidx.glance.text.TextStyle
import androidx.glance.unit.ColorProvider
import com.aghielaan22.shambo.MainActivity

/**
 * Glance home screen widget for Unlock Pet.
 * Shows the pet avatar, name, mood, health, and today's unlock count.
 * Tapping opens SHAMBO's MainActivity.
 */
internal class UnlockPetWidget : GlanceAppWidget() {

    override suspend fun provideGlance(context: Context, id: GlanceId) {
        val store = PetStore(context.applicationContext)
        val initial = store.read()
        provideContent {
            val snapshot by store.snapshot.collectAsState(initial = initial)
            UnlockPetWidgetContent(snapshot)
        }
    }

    companion object {
        suspend fun refreshAll(context: Context) {
            UnlockPetWidget().updateAll(context.applicationContext)
        }
    }
}

@Composable
private fun UnlockPetWidgetContent(snapshot: PetSnapshot) {
    val state = snapshot.state
    val settings = snapshot.settings
    val accentHex = moodColorHex(state.mood)
    val accentColor = Color(accentHex)
    val bgColor = Color(0xFF0E140E)
    val textColor = Color(0xFFEAF7E4)
    val mutedColor = Color(0xFF9EB59B)

    val bitmap = renderPetBitmap(
        mood = state.mood,
        accentArgb = accentHex,
        inkArgb = 0xFF080B08.toInt(),
        sizePx = 160
    )

    Row(
        modifier = GlanceModifier
            .fillMaxSize()
            .background(bgColor)
            .cornerRadius(20.dp)
            .padding(12.dp)
            .clickable(actionStartActivity<MainActivity>()),
        verticalAlignment = Alignment.CenterVertically
    ) {
        Image(
            provider = ImageProvider(bitmap),
            contentDescription = "${settings.petName} is ${state.mood.label}",
            modifier = GlanceModifier.size(64.dp)
        )
        Spacer(modifier = GlanceModifier.width(12.dp))
        Column(verticalAlignment = Alignment.CenterVertically) {
            Text(
                text = settings.petName,
                style = TextStyle(
                    color = ColorProvider(textColor),
                    fontSize = 16.sp,
                    fontWeight = FontWeight.Bold
                )
            )
            Text(
                text = state.mood.label,
                style = TextStyle(
                    color = ColorProvider(accentColor),
                    fontSize = 13.sp,
                    fontWeight = FontWeight.Medium
                )
            )
            Text(
                text = "HP ${state.health}/100 · ${state.unlocksToday}/${settings.dailyUnlockGoal}",
                style = TextStyle(
                    color = ColorProvider(mutedColor),
                    fontSize = 12.sp
                )
            )
        }
    }
}

class UnlockPetWidgetReceiver : GlanceAppWidgetReceiver() {
    override val glanceAppWidget: GlanceAppWidget = UnlockPetWidget()

    override fun onEnabled(context: Context) {
        super.onEnabled(context)
        UnlockPetScheduler.ensureScheduled(context)
    }
}
