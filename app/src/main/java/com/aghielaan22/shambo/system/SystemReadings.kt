package com.aghielaan22.shambo.system

import androidx.compose.runtime.Composable
import androidx.compose.runtime.State
import androidx.compose.runtime.produceState
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.compose.LocalLifecycleOwner
import androidx.lifecycle.repeatOnLifecycle
import kotlinx.coroutines.delay

@Composable
internal fun rememberSystemReadings(
    loadSystem: suspend () -> SystemSnapshot, intervalMillis: Long = 3_000L
): State<SystemSnapshot?> {
    val lifecycle = LocalLifecycleOwner.current.lifecycle

    return produceState<SystemSnapshot?>(null, lifecycle, loadSystem, intervalMillis) {
        lifecycle.repeatOnLifecycle(Lifecycle.State.RESUMED) {
            while (true) {
                value = loadSystem()
                delay(intervalMillis)
            }
        }
    }
}
