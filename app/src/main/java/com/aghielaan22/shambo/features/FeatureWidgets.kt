package com.aghielaan22.shambo.features

import android.content.Context
import android.content.Intent
import android.net.Uri
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextField
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.core.net.toUri
import com.aghielaan22.shambo.appearance.glassSurface
import com.aghielaan22.shambo.ui.components.glassTextFieldColors
import com.aghielaan22.shambo.ui.theme.TerminalPalette

@Composable
internal fun Entry(
    value: String,
    label: String,
    palette: TerminalPalette,
    multiline: Boolean = false,
    onChange: (String) -> Unit
) {
    Column(
        modifier = Modifier.fillMaxWidth(),
        verticalArrangement = Arrangement.spacedBy(4.dp)
    ) {
        Text(
            text = label,
            color = palette.muted,
            style = MaterialTheme.typography.labelSmall
        )
        TextField(
            value = value,
            onValueChange = onChange,
            singleLine = !multiline,
            placeholder = { Text(label, color = palette.muted.copy(alpha = 0.7f)) },
            modifier = Modifier
                .fillMaxWidth()
                .glassSurface(palette, minimumOpacity = 0.34f, elevationMultiplier = 0.2f),
            colors = glassTextFieldColors(palette)
        )
    }
}

@Composable
internal fun WorkspacePicker(spaces: List<Workspace>, selected: String, onSelect: (String) -> Unit) {
    var open by remember { mutableStateOf(false) }
    Column {
        val name = spaces.firstOrNull { it.id == selected }?.name ?: "Inbox"
        OutlinedButton(onClick = { open = true }) { Text("Workspace · $name") }
        DropdownMenu(expanded = open, onDismissRequest = { open = false }) {
            DropdownMenuItem(text = { Text("Inbox") }, onClick = { onSelect(""); open = false })
            spaces.forEach { space ->
                DropdownMenuItem(text = { Text(space.name) }, onClick = { onSelect(space.id); open = false })
            }
        }
    }
}

@Composable
internal fun SavedItems(items: List<SavedItem>, onSelect: (String) -> Unit) {
    items.forEach { item ->
        OutlinedButton(onClick = { onSelect(item.id) }, modifier = Modifier.fillMaxWidth()) {
            Text("${item.title} · ${item.category.ifBlank { item.kind.displayName() }}")
        }
    }
}

internal fun ItemKind.displayName(): String = name.lowercase().replaceFirstChar { it.uppercase() }

internal fun webAddress(value: String): Uri? {
    val uri = value.trim().toUri()
    return uri.takeIf { (it.scheme.equals("https", true) || it.scheme.equals("http", true)) && !it.host.isNullOrBlank() }
}

internal fun openWeb(context: Context, value: String): Boolean {
    val uri = webAddress(value) ?: return false
    return try {
        context.startActivity(Intent(Intent.ACTION_VIEW, uri))
        true
    } catch (_: RuntimeException) {
        false
    }
}
