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
    Text(kind.title, style = MaterialTheme.typography.titleMedium, color = palette.primary)
    when (kind) {
        AppCardKind.LABEL -> LabelCard(palette)
        AppCardKind.ZARCHIVER -> ArchiveCard(palette)
    }
}

@Composable
private fun LabelCard(palette: TerminalPalette) {
    val context = LocalContext.current
    val owner = LocalLifecycleOwner.current
    val launchIntent = rememberLaunchIntent(context, listOf(LABEL_PACKAGE))
    var message by remember { mutableStateOf<String?>(null) }
    if (launchIntent == null) {
        Text("Install LAbel to use this card.", color = palette.muted)
        return
    }

    val playback by produceState<LabelMedia>(LabelMedia.Loading, context, owner) {
        owner.repeatOnLifecycle(Lifecycle.State.RESUMED) {
            labelMedia(context).collect { value = it }
        }
    }
    when (val player = playback) {
        LabelMedia.Loading -> Text("Checking playback…", color = palette.muted)
        LabelMedia.AccessRequired -> {
            Text("Enable SHAMBO in Android’s Notification access to show and control LAbel playback.", color = palette.secondary)
            OutlinedButton(onClick = {
                message = if (context.tryOpen(Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS))) null
                else "Open Notification access in Android Settings."
            }) { Text("Notification access") }
        }
        LabelMedia.Idle -> Text("Start playing something in LAbel.", color = palette.muted)
        LabelMedia.Unavailable -> Text("Playback status is unavailable.", color = palette.muted)
        is LabelMedia.Active -> LabelControls(player, palette) { action ->
            message = if (action.send(player)) null else "LAbel could not accept that action."
        }
    }
    TextButton(onClick = {
        message = if (context.tryOpen(launchIntent)) null else "Could not open LAbel."
    }) { Text("Open LAbel") }
    message?.let { Text(it, color = MaterialTheme.colorScheme.error) }
}

@Composable
private fun LabelControls(player: LabelMedia.Active, palette: TerminalPalette, send: (PlaybackAction) -> Unit) {
    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
        player.artwork?.let { art ->
            Image(
                remember(art) { art.asImageBitmap() }, contentDescription = null, contentScale = ContentScale.Crop,
                modifier = Modifier.size(48.dp).clip(RoundedCornerShape(6.dp))
            )
        }
        Column(Modifier.weight(1f)) {
            Text(player.title, style = MaterialTheme.typography.titleMedium, maxLines = 2, overflow = TextOverflow.Ellipsis)
            if (player.artist.isNotBlank()) Text(player.artist, color = palette.muted, maxLines = 1, overflow = TextOverflow.Ellipsis)
        }
    }
    val playAction = if (player.playing) PlaybackAction.PAUSE else PlaybackAction.PLAY
    FlowRow(horizontalArrangement = Arrangement.spacedBy(5.dp)) {
        val available = listOf(PlaybackAction.PREVIOUS to "Previous", playAction to if (player.playing) "Pause" else "Play",
            PlaybackAction.NEXT to "Next")
        available.filter { (action, _) -> action.supported(player.actions) }.forEach { (action, label) ->
            OutlinedButton(onClick = { send(action) }) { Text(label) }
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
private fun rememberLaunchIntent(context: Context, packages: List<String>): Intent? {
    val owner = LocalLifecycleOwner.current
    val intent by produceState(context.appLaunchIntent(packages), context, packages, owner) {
        owner.repeatOnLifecycle(Lifecycle.State.RESUMED) {
            value = context.appLaunchIntent(packages)
        }
    }
    return intent
}
