package com.aghielaan22.shambo.launcher

import android.content.Context
import android.graphics.Bitmap
import androidx.compose.foundation.combinedClickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.sizeIn
import androidx.compose.foundation.layout.widthIn
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import androidx.core.content.edit
import com.aghielaan22.shambo.appearance.LocalAppearance
import com.aghielaan22.shambo.appearance.glassSurface
import com.aghielaan22.shambo.apps.LauncherApp
import com.aghielaan22.shambo.apps.LauncherAppIcon
import com.aghielaan22.shambo.ui.theme.TerminalPalette

internal const val DOCK_FAVORITES_LIMIT = 4

internal fun toggleDockComponent(
    favorites: List<String>,
    component: String,
    installed: Set<String>?
): List<String>? {
    if (component in favorites) return favorites - component
    val available = if (favorites.size >= DOCK_FAVORITES_LIMIT && installed != null) {
        favorites.filter { it in installed }
    } else favorites
    return if (available.size < DOCK_FAVORITES_LIMIT) available + component else null
}

internal class DockFavoritesStore(context: Context) {
    private val preferences = context.getSharedPreferences("home_dock", Context.MODE_PRIVATE)

    fun read(): List<String> = (preferences.all["favorites"] as? String).orEmpty()
        .lineSequence().filter(String::isNotBlank).distinct().take(DOCK_FAVORITES_LIMIT).toList()

    fun write(favorites: List<String>) {
        preferences.edit { putString("favorites", favorites.joinToString("\n")) }
    }
}

@Composable
internal fun DockFavorites(
    apps: List<LauncherApp>,
    palette: TerminalPalette,
    loadIcon: suspend (LauncherApp) -> Bitmap?,
    onLaunch: (LauncherApp) -> Unit,
    onOptions: (LauncherApp) -> Unit
) {
    if (apps.isEmpty()) return
    val shape = MaterialTheme.shapes.small
    Box(Modifier.fillMaxWidth().padding(horizontal = LocalAppearance.current.horizontalGutter.dp),
        contentAlignment = Alignment.Center) {
        Row(
            Modifier.widthIn(max = 360.dp).fillMaxWidth().glassSurface(palette, elevationMultiplier = .34f)
                .padding(horizontal = 4.dp, vertical = 2.dp),
            horizontalArrangement = Arrangement.SpaceEvenly,
            verticalAlignment = Alignment.CenterVertically
        ) {
            apps.forEach { app ->
                Box(
                    Modifier.sizeIn(minWidth = 48.dp, minHeight = 48.dp).clip(shape)
                        .combinedClickable(
                            role = Role.Button, onLongClickLabel = "Dock options",
                            onLongClick = { onOptions(app) }, onClick = { onLaunch(app) }
                        ).semantics { contentDescription = app.label },
                    contentAlignment = Alignment.Center
                ) { LauncherAppIcon(app, palette, loadIcon, Modifier.size(33.dp)) }
            }
        }
    }
}
