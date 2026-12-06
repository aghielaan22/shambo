package com.aghielaan22.shambo.system

import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.sp
import android.text.format.Formatter
import com.aghielaan22.shambo.ui.components.TerminalCard
import com.aghielaan22.shambo.ui.components.TerminalDivider
import com.aghielaan22.shambo.ui.theme.TerminalPalette

@Composable
internal fun SystemPanel(palette: TerminalPalette, loadSystem: suspend () -> SystemSnapshot) {
    val metrics by rememberSystemReadings(loadSystem)
    val snapshot = metrics
    val context = LocalContext.current

    TerminalCard(title = "System monitor", palette = palette) {
        if (snapshot == null) {
            Text("Reading device status…", color = palette.muted)
        } else {
            val battery = snapshot.battery
            val batteryStatus = if (battery?.percent != null) {
                "${battery.percent}% · ${battery.powerStatus}"
            } else {
                "Battery level unavailable"
            }
            Metric("Battery", batteryStatus, palette)
            TerminalDivider(palette.line)
            val memory = snapshot.memory
            val memoryStatus = if (memory == null) {
                "Memory status unavailable"
            } else {
                val used = memory.usedBytes / BYTES_PER_MIB
                val total = memory.totalBytes / BYTES_PER_MIB
                "${memory.percent}% · $used / $total MiB"
            }
            Metric("Memory", memoryStatus, palette)
            snapshot.battery?.temperatureTenthsC?.let {
                Metric("Battery temperature", "${it / 10.0} °C", palette)
            }
            snapshot.thermalStatus?.let { Metric("Thermal status", it, palette) }
            snapshot.powerSaver?.let { Metric("Battery Saver", if (it) "On" else "Off", palette) }
            snapshot.storage?.let {
                val free = Formatter.formatShortFileSize(context, it.availableBytes)
                val total = Formatter.formatShortFileSize(context, it.totalBytes)
                Metric("Internal storage", "$free free of $total", palette)
            }
            snapshot.network?.let {
                Metric("Network", it.transport + if (it.transport != "Offline" && !it.validated) " · Internet unverified" else "", palette)
            }
        }
    }
}

@Composable
private fun Metric(label: String, value: String, palette: TerminalPalette) {
    Text(label, color = palette.muted, fontSize = 12.sp)
    Text(value, color = palette.text)
}

private const val BYTES_PER_MIB = 1024L * 1024L
