package com.aghielaan22.shambo.cards

import android.content.ComponentName
import android.content.Context
import android.graphics.Bitmap
import android.media.MediaMetadata
import android.media.session.MediaController
import android.media.session.MediaSessionManager
import android.media.session.PlaybackState
import android.os.Handler
import android.os.Looper
import android.view.KeyEvent
import androidx.core.app.NotificationManagerCompat
import com.aghielaan22.shambo.features.BriefNotificationService
import kotlinx.coroutines.channels.awaitClose
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.callbackFlow

internal const val LABEL_PACKAGE = "com.aghielaan22.label"

internal sealed interface LabelMedia {
    data object Loading : LabelMedia
    data object AccessRequired : LabelMedia
    data object Idle : LabelMedia
    data object Unavailable : LabelMedia

    data class Active(
        val controller: MediaController,
        val title: String,
        val artist: String,
        val artwork: Bitmap?,
        val playing: Boolean,
        val actions: Long,
        val album: String = "",
        val durationMs: Long = 0L,
        val positionMs: Long = 0L,
        val positionUpdatedAt: Long = 0L,
        val speed: Float = 1f
    ) : LabelMedia
}

/** The sharpest artwork LAbel offers, falling back to the small notification icon. */
private fun bestArtwork(metadata: MediaMetadata?): Bitmap? {
    if (metadata == null) return null
    val sharpest = listOf(
        MediaMetadata.METADATA_KEY_ALBUM_ART,
        MediaMetadata.METADATA_KEY_ART,
        MediaMetadata.METADATA_KEY_DISPLAY_ICON
    ).mapNotNull { metadata.getBitmap(it) }.maxByOrNull { it.width * it.height }
    return sharpest ?: metadata.description?.iconBitmap
}

internal fun labelMedia(context: Context): Flow<LabelMedia> = callbackFlow {
    val manager = context.getSystemService(MediaSessionManager::class.java)
    if (manager == null) {
        trySend(LabelMedia.Unavailable)
        close()
        return@callbackFlow
    }
    if (context.packageName !in NotificationManagerCompat.getEnabledListenerPackages(context)) {
        trySend(LabelMedia.AccessRequired)
        close()
        return@callbackFlow
    }

    val component = ComponentName(context, BriefNotificationService::class.java)
    val handler = Handler(Looper.getMainLooper())
    var selected: MediaController? = null
    var callback: MediaController.Callback? = null

    fun publish() {
        val player = selected
        if (player == null) {
            trySend(LabelMedia.Idle)
            return
        }
        try {
            val metadata = player.metadata
            val state = player.playbackState
            val description = metadata?.description
            val title = description?.title?.toString().orEmpty().ifBlank { "LAbel" }
            val artist = metadata?.getString(MediaMetadata.METADATA_KEY_ARTIST)
                ?: description?.subtitle?.toString().orEmpty()
            trySend(LabelMedia.Active(
                player, title, artist, bestArtwork(metadata),
                when (state?.state) {
                    PlaybackState.STATE_PLAYING, PlaybackState.STATE_BUFFERING, PlaybackState.STATE_CONNECTING -> true
                    else -> false
                },
                state?.actions ?: 0L,
                metadata?.getString(MediaMetadata.METADATA_KEY_ALBUM).orEmpty(),
                (metadata?.getLong(MediaMetadata.METADATA_KEY_DURATION) ?: 0L).coerceAtLeast(0L),
                state?.position ?: 0L,
                state?.lastPositionUpdateTime ?: 0L,
                state?.playbackSpeed ?: 1f
            ))
        } catch (_: RuntimeException) {
            trySend(LabelMedia.Unavailable)
        }
    }

    fun release() {
        val old = callback
        if (old != null) runCatching { selected?.unregisterCallback(old) }
        selected = null
        callback = null
    }

    fun bind(controllers: List<MediaController>?) {
        try {
            val next = controllers?.firstOrNull { it.packageName == LABEL_PACKAGE }
            if (selected?.sessionToken != next?.sessionToken) {
                release()
                if (next != null) {
                    val observer = object : MediaController.Callback() {
                        override fun onMetadataChanged(metadata: MediaMetadata?) {
                            if (callback === this) publish()
                        }
                        override fun onPlaybackStateChanged(state: PlaybackState?) {
                            if (callback === this) publish()
                        }
                        override fun onSessionDestroyed() {
                            if (callback !== this) return
                            release()
                            publish()
                        }
                    }
                    next.registerCallback(observer, handler)
                    selected = next
                    callback = observer
                }
            }
            publish()
        } catch (_: RuntimeException) {
            trySend(LabelMedia.Unavailable)
        }
    }

    val listener = MediaSessionManager.OnActiveSessionsChangedListener(::bind)
    var registered = false
    try {
        manager.addOnActiveSessionsChangedListener(listener, component, handler)
        registered = true
        bind(manager.getActiveSessions(component))
    } catch (_: SecurityException) {
        val enabled = context.packageName in NotificationManagerCompat.getEnabledListenerPackages(context)
        trySend(if (enabled) LabelMedia.Unavailable else LabelMedia.AccessRequired)
    } catch (_: RuntimeException) {
        trySend(LabelMedia.Unavailable)
    }
    awaitClose {
        if (registered) runCatching { manager.removeOnActiveSessionsChangedListener(listener) }
        release()
    }
}

internal enum class PlaybackAction(val flag: Long) {
    PREVIOUS(PlaybackState.ACTION_SKIP_TO_PREVIOUS),
    PLAY(PlaybackState.ACTION_PLAY),
    PAUSE(PlaybackState.ACTION_PAUSE),
    NEXT(PlaybackState.ACTION_SKIP_TO_NEXT);

    fun supported(actions: Long): Boolean = actions and flag != 0L ||
        (this == PLAY || this == PAUSE) && actions and PlaybackState.ACTION_PLAY_PAUSE != 0L

    fun send(player: LabelMedia.Active): Boolean {
        if (!supported(player.actions)) return false
        return try {
            val controller = player.controller
            if (player.actions and flag == 0L) {
                val down = controller.dispatchMediaButtonEvent(KeyEvent(KeyEvent.ACTION_DOWN, KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE))
                val up = controller.dispatchMediaButtonEvent(KeyEvent(KeyEvent.ACTION_UP, KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE))
                down || up
            } else {
                val controls = controller.transportControls
                when (this) {
                    PREVIOUS -> controls.skipToPrevious()
                    PLAY -> controls.play()
                    PAUSE -> controls.pause()
                    NEXT -> controls.skipToNext()
                }
                true
            }
        } catch (_: RuntimeException) {
            false
        }
    }
}
