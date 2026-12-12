package com.aghielaan22.shambo.apps

import android.graphics.Bitmap
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.combinedClickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.produceState
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.aghielaan22.shambo.appearance.LocalAppearance
import com.aghielaan22.shambo.ui.theme.TerminalPalette

@Composable
internal fun AppRow(
    app: LauncherApp,
    palette: TerminalPalette,
    loadIcon: suspend (LauncherApp) -> Bitmap?,
    onPin: (() -> Unit)? = null,
    showIcon: Boolean = true,
    longClickLabel: String = "Pin action",
    onLaunch: () -> Unit
) {
    Row(
        Modifier.fillMaxWidth().heightIn(min = 48.dp)
            .combinedClickable(role = Role.Button, onLongClickLabel = longClickLabel, onLongClick = onPin, onClick = onLaunch)
            .padding(vertical = 7.dp),
        verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        if (showIcon) LauncherAppIcon(app, palette, loadIcon, Modifier.size(36.dp))
        Column(Modifier.weight(1f)) {
            Text(app.label, color = palette.text, style = MaterialTheme.typography.titleSmall)
            if (LocalAppearance.current.showPackages) {
                Text(app.packageName, color = palette.muted, style = MaterialTheme.typography.bodySmall)
            }
        }
    }
}

@Composable
internal fun AppTile(
    app: LauncherApp,
    palette: TerminalPalette,
    loadIcon: suspend (LauncherApp) -> Bitmap?,
    onOptions: (() -> Unit)? = null,
    onLaunch: () -> Unit
) {
    Column(
        Modifier.fillMaxWidth().heightIn(min = 96.dp).clip(MaterialTheme.shapes.small)
            .combinedClickable(
                role = Role.Button, onLongClickLabel = "App actions",
                onLongClick = onOptions, onClick = onLaunch
            ).padding(vertical = 9.dp, horizontal = 3.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(6.dp, Alignment.CenterVertically)
    ) {
        LauncherAppIcon(app, palette, loadIcon, Modifier.size(44.dp))
        Text(app.label, textAlign = TextAlign.Center, maxLines = 2, overflow = TextOverflow.Ellipsis,
            style = MaterialTheme.typography.labelMedium, color = palette.text)
        if (LocalAppearance.current.showPackages) {
            Text(app.packageName, maxLines = 1, overflow = TextOverflow.Ellipsis,
                style = MaterialTheme.typography.labelSmall, color = palette.muted)
        }
    }
}

@Composable
internal fun LauncherAppIcon(
    app: LauncherApp,
    palette: TerminalPalette,
    loadIcon: suspend (LauncherApp) -> Bitmap?,
    modifier: Modifier
) {
    val iconSettings = IconPreferences.settings
    val icon by produceState<Bitmap?>(null, app.component, iconSettings, palette.primary) { value = loadIcon(app) }
    val bitmap = icon
    if (bitmap == null) {
        Box(modifier.background(palette.line, MaterialTheme.shapes.small), contentAlignment = Alignment.Center) {
            Text(app.label.firstOrNull()?.uppercaseChar()?.toString() ?: "›", color = palette.primary)
        }
    } else {
        val image = remember(bitmap) { bitmap.asImageBitmap() }
        Image(image, contentDescription = null, modifier = modifier)
    }
}
