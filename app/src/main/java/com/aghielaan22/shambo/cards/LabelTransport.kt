package com.aghielaan22.shambo.cards

import android.content.ComponentName
import android.content.Context
import androidx.annotation.OptIn
import androidx.core.content.ContextCompat
import androidx.media3.common.Player
import androidx.media3.common.util.UnstableApi
import androidx.media3.session.MediaController
import androidx.media3.session.SessionToken
import kotlinx.coroutines.channels.awaitClose
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.callbackFlow

internal sealed interface LabelTransport {
    data object Connecting : LabelTransport
    data object Unavailable : LabelTransport
    data class Ready(val player: MediaController, val commands: Player.Commands, val playing: Boolean) : LabelTransport
}

@OptIn(UnstableApi::class)
internal fun labelTransport(context: Context): Flow<LabelTransport> = callbackFlow {
    val token = runCatching {
        SessionToken(context, ComponentName(LABEL_PACKAGE, "$LABEL_PACKAGE.PlaybackService"))
    }.getOrNull()
    if (token == null) {
        trySend(LabelTransport.Unavailable)
        close()
        return@callbackFlow
    }
    val executor = ContextCompat.getMainExecutor(context)
    var controller: MediaController? = null
    val playerListener = object : Player.Listener {
        override fun onEvents(player: Player, events: Player.Events) {
            val active = controller ?: return
            trySend(active.transportState())
        }
    }
    val future = runCatching {
        MediaController.Builder(context, token)
            .setListener(object : MediaController.Listener {
                override fun onDisconnected(controller: MediaController) {
                    trySend(LabelTransport.Unavailable)
                }
            })
            .buildAsync()
    }.getOrElse {
        trySend(LabelTransport.Unavailable)
        close()
        return@callbackFlow
    }
    future.addListener({
        if (future.isCancelled) return@addListener
        val player = runCatching { future.get() }.getOrNull()
        if (player == null) {
            trySend(LabelTransport.Unavailable)
        } else {
            controller = player
            player.addListener(playerListener)
            trySend(player.transportState())
        }
    }, executor)
    awaitClose {
        executor.execute {
            controller?.removeListener(playerListener)
            MediaController.releaseFuture(future)
        }
    }
}

private fun MediaController.transportState(): LabelTransport.Ready = LabelTransport.Ready(
    this,
    availableCommands,
    playWhenReady && playbackState != Player.STATE_ENDED && playerError == null
)

private fun PlaybackAction.command(commands: Player.Commands): Int? = when (this) {
    PlaybackAction.PREVIOUS -> when {
        commands.contains(Player.COMMAND_SEEK_TO_PREVIOUS) -> Player.COMMAND_SEEK_TO_PREVIOUS
        commands.contains(Player.COMMAND_SEEK_TO_PREVIOUS_MEDIA_ITEM) -> Player.COMMAND_SEEK_TO_PREVIOUS_MEDIA_ITEM
        else -> null
    }
    PlaybackAction.NEXT -> when {
        commands.contains(Player.COMMAND_SEEK_TO_NEXT_MEDIA_ITEM) -> Player.COMMAND_SEEK_TO_NEXT_MEDIA_ITEM
        commands.contains(Player.COMMAND_SEEK_TO_NEXT) -> Player.COMMAND_SEEK_TO_NEXT
        else -> null
    }
    PlaybackAction.PLAY, PlaybackAction.PAUSE -> Player.COMMAND_PLAY_PAUSE.takeIf(commands::contains)
}

internal fun PlaybackAction.supported(transport: LabelTransport.Ready): Boolean = command(transport.commands) != null

internal fun PlaybackAction.send(transport: LabelTransport.Ready): Boolean {
    val controller = transport.player
    return runCatching {
        when (command(controller.availableCommands)) {
            Player.COMMAND_SEEK_TO_PREVIOUS -> controller.seekToPrevious()
            Player.COMMAND_SEEK_TO_PREVIOUS_MEDIA_ITEM -> controller.seekToPreviousMediaItem()
            Player.COMMAND_SEEK_TO_NEXT_MEDIA_ITEM -> controller.seekToNextMediaItem()
            Player.COMMAND_SEEK_TO_NEXT -> controller.seekToNext()
            Player.COMMAND_PLAY_PAUSE -> if (this == PlaybackAction.PAUSE) {
                controller.pause()
            } else {
                if (controller.playbackState == Player.STATE_ENDED &&
                    controller.isCommandAvailable(Player.COMMAND_SEEK_TO_DEFAULT_POSITION)
                ) controller.seekToDefaultPosition()
                if (controller.playbackState == Player.STATE_IDLE &&
                    controller.isCommandAvailable(Player.COMMAND_PREPARE)
                ) controller.prepare()
                controller.play()
            }
            else -> return false
        }
        true
    }.getOrDefault(false)
}

internal fun LabelTransport.Ready.canSeek(): Boolean = commands.contains(Player.COMMAND_SEEK_IN_CURRENT_MEDIA_ITEM)

internal fun LabelTransport.Ready.seek(positionMs: Long): Boolean = runCatching {
    if (!player.isCommandAvailable(Player.COMMAND_SEEK_IN_CURRENT_MEDIA_ITEM)) return false
    player.seekTo(positionMs)
    true
}.getOrDefault(false)
