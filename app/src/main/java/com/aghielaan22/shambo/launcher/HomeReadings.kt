package com.aghielaan22.shambo.launcher

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.aghielaan22.shambo.appearance.LocalAppearance
import com.aghielaan22.shambo.appearance.glassSurface
import com.aghielaan22.shambo.system.SystemSnapshot
import com.aghielaan22.shambo.system.rememberSystemReadings
import com.aghielaan22.shambo.ui.theme.TerminalPalette

@Composable
internal fun HomeReadings(palette: TerminalPalette, loadSystem: suspend () -> SystemSnapshot) {
    val snapshot by rememberSystemReadings(loadSystem, intervalMillis = 10_000L)
    Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.spacedBy(8.dp)
    ) {
        Reading("Battery", snapshot?.battery?.percent, palette, Modifier.weight(1f))
        Reading("Memory", snapshot?.memory?.percent, palette, Modifier.weight(1f))
    }
}

@Composable
private fun Reading(
    label: String,
    percent: Int?,
    palette: TerminalPalette,
    modifier: Modifier = Modifier
) {
    val padding = LocalAppearance.current.cardPadding.dp
    Column(
        modifier = modifier.glassSurface(palette, elevationMultiplier = .4f).padding(padding),
        verticalArrangement = Arrangement.spacedBy(5.dp)
    ) {
        Text(label, color = palette.muted, fontSize = 12.sp)
        Text(
            text = percent?.let { "$it%" } ?: "—",
            color = palette.text,

            fontWeight = FontWeight.SemiBold,
            fontSize = 22.sp
        )

        Canvas(Modifier.fillMaxWidth().height(4.dp)) {
            val segments = 12
            val segmentPitch = size.width / segments
            val segmentWidth = segmentPitch * 0.78f
            val reached = (percent ?: 0) * segments / 100f
            for (index in 0 until segments) {
                val fill = (reached - index).coerceIn(0f, 1f)
                val start = Offset(index * segmentPitch, 0f)
                drawRect(palette.line, start, Size(segmentWidth, size.height))
                if (fill > 0f) {
                    drawRect(palette.primary, start, Size(segmentWidth * fill, size.height))
                }
            }
        }
    }
}
