package com.aghielaan22.shambo.launcher

import androidx.compose.foundation.gestures.detectVerticalDragGestures
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.ui.Modifier
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.unit.dp

@Composable
internal fun Modifier.launcherSwipe(down: Boolean, onSwipe: () -> Unit): Modifier {
    val action by rememberUpdatedState(onSwipe)
    return pointerInput(down) {
        var distance = 0f
        detectVerticalDragGestures(
            onDragStart = { distance = 0f },
            onVerticalDrag = { _, delta -> distance += delta },
            onDragEnd = {
                val directedDistance = if (down) distance else -distance
                if (directedDistance >= 40.dp.toPx()) action()
            }
        )
    }
}
