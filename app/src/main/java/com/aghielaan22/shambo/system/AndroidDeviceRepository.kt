package com.aghielaan22.shambo.system

import android.app.ActivityManager
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.os.BatteryManager
import android.os.Build
import android.os.PowerManager
import android.os.StatFs
import android.util.Log
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

internal data class BatterySnapshot(val percent: Int?, val powerStatus: String, val temperatureTenthsC: Int? = null) {
    fun consoleOutput(): String =
        if (percent == null) {
            "BATTERY LEVEL UNAVAILABLE"
        } else {
            "BATTERY STATUS\n\nLEVEL    // $percent%\nPOWER    // $powerStatus"
        }
}

internal data class MemorySnapshot(val usedBytes: Long, val totalBytes: Long) {
    val percent: Int get() = (usedBytes * 100 / totalBytes).toInt()
}

internal data class StorageSnapshot(val availableBytes: Long, val totalBytes: Long)

internal data class NetworkSnapshot(val transport: String, val validated: Boolean)

internal data class SystemSnapshot(
    val battery: BatterySnapshot?,
    val memory: MemorySnapshot?,
    val storage: StorageSnapshot? = null,
    val network: NetworkSnapshot? = null,
    val powerSaver: Boolean? = null,
    val thermalStatus: String? = null
)

internal class AndroidDeviceRepository(private val context: Context) {
    suspend fun loadBattery(): BatterySnapshot? = withContext(Dispatchers.IO) { readBattery() }

    suspend fun loadSystem(includeDetails: Boolean = true): SystemSnapshot = withContext(Dispatchers.IO) {
        val battery = readBattery()
        val memory = readMemory()
        if (!includeDetails) return@withContext SystemSnapshot(battery, memory)
        val power = context.getSystemService(PowerManager::class.java)
        SystemSnapshot(
            battery = battery,
            memory = memory,
            storage = readStorage(),
            network = readNetwork(),
            powerSaver = power?.isPowerSaveMode,
            thermalStatus = if (Build.VERSION.SDK_INT >= 29) {
                when (power?.currentThermalStatus) {
                    PowerManager.THERMAL_STATUS_NONE -> "Normal"
                    PowerManager.THERMAL_STATUS_LIGHT -> "Light"
                    PowerManager.THERMAL_STATUS_MODERATE -> "Moderate"
                    PowerManager.THERMAL_STATUS_SEVERE -> "Severe"
                    PowerManager.THERMAL_STATUS_CRITICAL -> "Critical"
                    PowerManager.THERMAL_STATUS_EMERGENCY -> "Emergency"
                    PowerManager.THERMAL_STATUS_SHUTDOWN -> "Shutdown"
                    else -> null
                }
            } else null
        )
    }

    private fun readBattery(): BatterySnapshot? {
        val intent = try {
            context.registerReceiver(null, IntentFilter(Intent.ACTION_BATTERY_CHANGED))
        } catch (error: SecurityException) {
            Log.w(TAG, "Battery status unavailable", error)
            null
        } ?: return null

        val level = intent.getIntExtra(BatteryManager.EXTRA_LEVEL, -1)
        val scale = intent.getIntExtra(BatteryManager.EXTRA_SCALE, -1)
        val percent = if (level in 0..scale && scale > 0) (level * 100L / scale).toInt() else null
        val powerStatus = when (intent.getIntExtra(BatteryManager.EXTRA_STATUS, -1)) {
            BatteryManager.BATTERY_STATUS_CHARGING -> "CHARGING"
            BatteryManager.BATTERY_STATUS_FULL -> "FULL"
            BatteryManager.BATTERY_STATUS_DISCHARGING -> "DISCHARGING"
            BatteryManager.BATTERY_STATUS_NOT_CHARGING -> "NOT CHARGING"
            else -> "UNKNOWN"
        }

        val temperature = intent.getIntExtra(BatteryManager.EXTRA_TEMPERATURE, Int.MIN_VALUE)
            .takeIf { it != Int.MIN_VALUE }
        return BatterySnapshot(percent, powerStatus, temperature)
    }

    private fun readMemory(): MemorySnapshot? {
        val manager = context.getSystemService(ActivityManager::class.java) ?: return null
        val info = ActivityManager.MemoryInfo()
        try {
            manager.getMemoryInfo(info)
        } catch (error: SecurityException) {
            Log.w(TAG, "Memory status unavailable", error)
            return null
        }
        if (info.totalMem <= 0) return null
        val available = info.availMem.coerceIn(0L, info.totalMem)
        return MemorySnapshot(usedBytes = info.totalMem - available, totalBytes = info.totalMem)
    }

    private fun readStorage(): StorageSnapshot? = try {
        val stats = StatFs(context.filesDir.absolutePath)
        StorageSnapshot(stats.availableBytes, stats.totalBytes)
    } catch (_: IllegalArgumentException) {
        null
    }

    private fun readNetwork(): NetworkSnapshot? {
        val manager = context.getSystemService(ConnectivityManager::class.java) ?: return null
        return try {
            val capabilities = manager.getNetworkCapabilities(manager.activeNetwork)
            val transport = when {
                capabilities == null -> "Offline"
                capabilities.hasTransport(NetworkCapabilities.TRANSPORT_VPN) -> "VPN"
                capabilities.hasTransport(NetworkCapabilities.TRANSPORT_WIFI) -> "Wi-Fi"
                capabilities.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR) -> "Mobile data"
                capabilities.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET) -> "Ethernet"
                else -> "Connected"
            }
            NetworkSnapshot(transport, capabilities?.hasCapability(NetworkCapabilities.NET_CAPABILITY_VALIDATED) == true)
        } catch (_: SecurityException) {
            null
        }
    }

    private companion object {
        const val TAG = "ShamboSystem"
    }
}
