package com.aghielaan22.shambo.features

import android.content.Intent
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.material3.Button
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Text
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.aghielaan22.shambo.appearance.AppearanceStore
import com.aghielaan22.shambo.appearance.AppearanceTheme
import com.aghielaan22.shambo.appearance.colors
import com.aghielaan22.shambo.handoff.HandoffSheet
import kotlinx.coroutines.CancellationException

class CaptureShareActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val text = intent.takeIf { it.action == Intent.ACTION_SEND && it.type == "text/plain" }
            ?.getCharSequenceExtra(Intent.EXTRA_TEXT)?.toString()?.trim()?.take(10_000).orEmpty()
        if (text.isBlank()) {
            finish()
            return
        }
        val address = text.takeIf { it.none(Char::isWhitespace) }?.let(::webAddress)
        val title = intent.getStringExtra(Intent.EXTRA_SUBJECT)?.trim()?.takeIf(String::isNotBlank)
            ?: address?.host.orEmpty()
        val store = WorkspaceStore.get(this)
        val appearanceStore = AppearanceStore(this)
        val appearance = appearanceStore.read()
        val palette = appearance.colors()

        setContent {
            val data by store.data.collectAsState()
            var loadFailed by remember { mutableStateOf(false) }
            var loadAttempt by remember { mutableIntStateOf(0) }
            LaunchedEffect(loadAttempt) {
                loadFailed = false
                try {
                    store.load()
                } catch (error: CancellationException) {
                    throw error
                } catch (_: Exception) {
                    loadFailed = true
                }
            }
            AppearanceTheme(appearance, palette, appearanceStore) {
                Column(
                    Modifier.fillMaxSize().safeDrawingPadding(),
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.spacedBy(10.dp, Alignment.CenterVertically)
                ) {
                    val workspaces = data
                    when {
                        workspaces != null -> HandoffSheet(
                            sourceText = text,
                            sourceTitle = title,
                            spaces = workspaces.spaces,
                            defaultWorkspaceId = workspaces.activeId,
                            store = store,
                            palette = palette,
                            onSaved = { finish() },
                            onClose = ::finish
                        )
                        loadFailed -> {
                            Text("Could not load SHAMBO storage.")
                            Button(onClick = { loadAttempt++ }) { Text("Try again") }
                            Button(onClick = ::finish) { Text("Close") }
                        }
                        else -> CircularProgressIndicator()
                    }
                }
            }
        }
    }
}
