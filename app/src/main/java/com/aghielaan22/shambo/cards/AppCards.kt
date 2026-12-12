package com.aghielaan22.shambo.cards

import android.content.Context
import android.content.Intent
import android.provider.Settings
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.Image
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.produceState
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.compose.LocalLifecycleOwner
import androidx.lifecycle.repeatOnLifecycle
import com.aghielaan22.shambo.ui.theme.TerminalPalette
import com.aghielaan22.shambo.widgets.AppCardKind
import kotlinx.coroutines.launch

@Composable
internal fun AppCardContent(kind: AppCardKind, palette: TerminalPalette) {
    when (kind) {
        AppCardKind.LABEL -> LabelWidget(palette)
        AppCardKind.ZARCHIVER -> {
            Text(kind.title, style = MaterialTheme.typography.titleMedium, color = palette.primary)
            ArchiveCard(palette)
        }
    }
}

@Composable
private fun ArchiveCard(palette: TerminalPalette) {
    val context = LocalContext.current
    val launchIntent = rememberLaunchIntent(context, ZARCHIVER_PACKAGES)
    val scope = rememberCoroutineScope()
    var message by remember { mutableStateOf<String?>(null) }
    var busy by remember { mutableStateOf(false) }
    val picker = rememberLauncherForActivityResult(ActivityResultContracts.OpenDocument()) { uri ->
        if (uri != null) {
            busy = true
            scope.launch {
                try {
                    message = openArchive(context, uri)
                } finally {
                    busy = false
                }
            }
        }
    }
    if (launchIntent == null) {
        Text("Install ZArchiver or ZArchiver Donate to use this card.", color = palette.muted)
        return
    }
    FlowRow(horizontalArrangement = Arrangement.spacedBy(5.dp)) {
        OutlinedButton(enabled = !busy, onClick = {
            message = null
            runCatching { picker.launch(arrayOf("*/*")) }.onFailure { message = "Android’s file picker is unavailable." }
        }) { Text(if (busy) "Opening archive…" else "Choose archive") }
        TextButton(onClick = {
            message = if (context.tryOpen(launchIntent)) null else "Could not open ZArchiver."
        }) { Text("Open ZArchiver") }
    }
    message?.let { Text(it, color = MaterialTheme.colorScheme.error) }
}

@Composable
internal fun rememberLaunchIntent(context: Context, packages: List<String>): Intent? {
    val owner = LocalLifecycleOwner.current
    val intent by produceState(context.appLaunchIntent(packages), context, packages, owner) {
        owner.repeatOnLifecycle(Lifecycle.State.RESUMED) {
            value = context.appLaunchIntent(packages)
        }
    }
    return intent
}
