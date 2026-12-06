package com.aghielaan22.shambo.launcher

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.detectDragGesturesAfterLongPress
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.onLongClick
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Popup
import com.aghielaan22.shambo.ui.theme.TerminalPalette

@Composable
internal fun ThumbMenu(
    palette: TerminalPalette,
    activeWorkspace: Boolean,
    onCommand: (String) -> Unit,
    modifier: Modifier = Modifier,
    content: @Composable (Modifier) -> Unit
) {
    val targets = if (activeWorkspace) {
        listOf("Resume" to "resume", "Timer" to "focus 25", "Space" to "workspace", "Scan" to "big brother scan")
    } else {
        listOf("Spaces" to "workspace", "Timer" to "focus 25", "Photo" to "big brother", "Scan" to "big brother scan")
    }
    val latest = rememberUpdatedState(targets)
    val run = rememberUpdatedState(onCommand)
    var open by remember { mutableStateOf(false) }
    var selected by remember { mutableIntStateOf(-1) }

    fun choose(index: Int) {
        open = false
        selected = -1
        latest.value.getOrNull(index)?.let { run.value(it.second) }
    }

    BoxWithConstraints(modifier) {
        val width = maxWidth
        content(
            Modifier.semantics {
                onLongClick("Show quick actions") {
                    open = true
                    true
                }
            }.pointerInput(Unit) {
                detectDragGesturesAfterLongPress(
                    onDragStart = { open = true; selected = -1 },
                    onDragCancel = { open = false; selected = -1 },
                    onDragEnd = { if (selected >= 0) choose(selected) },
                    onDrag = { change, _ ->
                        change.consume()
                        selected = thumbTarget(change.position.x, size.width, latest.value.size)
                    }
                )
            }
        )
        if (open) {
            val offset = with(LocalDensity.current) { -62.dp.roundToPx() }
            Popup(alignment = Alignment.TopStart, offset = IntOffset(0, offset), onDismissRequest = {
                open = false
                selected = -1
            }) {
                Surface(
                    shape = RoundedCornerShape(6.dp), color = palette.panel,
                    border = BorderStroke(1.dp, palette.line)
                ) {
                    Row(Modifier.width(width)) {
                        targets.forEachIndexed { index, target ->
                            Box(
                                Modifier.weight(1f).heightIn(min = 52.dp)
                                    .background(if (selected == index) palette.line else palette.panel)
                                    .clickable { choose(index) }.padding(horizontal = 2.dp),
                                contentAlignment = Alignment.Center
                            ) {
                                Text(target.first, color = palette.primary, fontSize = 11.sp)
                            }
                        }
                    }
                }
            }
        }
    }
}

internal fun thumbTarget(x: Float, width: Int, count: Int): Int =
    if (width <= 0 || count <= 0) -1 else (x / width * count).toInt().coerceIn(0, count - 1)
