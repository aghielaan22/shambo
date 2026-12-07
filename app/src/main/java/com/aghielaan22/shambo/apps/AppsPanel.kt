package com.aghielaan22.shambo.apps

import android.graphics.Bitmap
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.unit.dp
import com.aghielaan22.shambo.appearance.AppIndexStyle
import com.aghielaan22.shambo.appearance.LocalAppearance
import com.aghielaan22.shambo.ui.components.TerminalCard
import com.aghielaan22.shambo.ui.components.TerminalDivider
import com.aghielaan22.shambo.ui.components.terminalFieldColors
import com.aghielaan22.shambo.ui.theme.TerminalPalette

@Composable
internal fun AppsPanel(
    palette: TerminalPalette,
    catalog: AppCatalog,
    query: String,
    launchError: String?,
    onQueryChange: (String) -> Unit,
    onRefresh: () -> Unit,
    onLaunch: (LauncherApp) -> Unit,
    onAppOptions: (LauncherApp) -> Unit,
    onFolders: () -> Unit,
    notice: String?,
    loadIcon: suspend (LauncherApp) -> Bitmap?,
    modifier: Modifier = Modifier
) {
    val appIndex = LocalAppearance.current.appIndex
    val focus = LocalFocusManager.current
    TerminalCard(title = "App drawer", palette = palette, modifier = modifier) {
        notice?.let { Text(it, color = palette.secondary) }
        if (launchError != null) {
            Text(launchError, color = palette.secondary)
        }

        when (catalog) {
            AppCatalog.Loading -> {
                Text("Scanning for apps…", color = palette.secondary)
                TextButton(onClick = onFolders) { Text("Folders") }
            }
            AppCatalog.Failed -> {
                Text("Could not load installed apps.", color = palette.secondary)
                TextButton(onClick = onFolders) { Text("Folders") }
                TextButton(onClick = onRefresh) { Text("Retry", color = palette.primary) }
            }
            is AppCatalog.Ready -> {
                val search = query.trim()
                val filtered = remember(catalog.apps, search) {
                    if (search.isEmpty()) catalog.apps else catalog.apps.filter { it.matches(search) }
                }
                val quickLaunch = filtered.singleOrNull()?.takeIf { search.isNotEmpty() }

                OutlinedTextField(
                    value = query,
                    onValueChange = onQueryChange,
                    modifier = Modifier.fillMaxWidth(),
                    label = { Text("Search apps") },
                    trailingIcon = if (query.isNotEmpty()) {
                        { TextButton(onClick = { onQueryChange("") }) { Text("Clear") } }
                    } else null,
                    keyboardOptions = KeyboardOptions(imeAction = if (quickLaunch != null) ImeAction.Go else ImeAction.Search),
                    keyboardActions = KeyboardActions(
                        onSearch = { focus.clearFocus() },
                        onGo = {
                            focus.clearFocus()
                            quickLaunch?.let(onLaunch)
                        }
                    ),
                    singleLine = true,
                    colors = terminalFieldColors(palette)
                )
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text("${filtered.size} apps", color = palette.muted, modifier = Modifier.weight(1f))
                    TextButton(onClick = { focus.clearFocus(); onFolders() }) { Text("Folders") }
                    TextButton(onClick = onRefresh) { Text("Refresh", color = palette.primary) }
                }

                if (filtered.isEmpty()) {
                    val message = if (catalog.apps.isEmpty()) "No launchable apps found." else "No matching apps."
                    Text(message, color = palette.muted)
                } else if (appIndex == AppIndexStyle.GRID) {
                    LazyVerticalGrid(
                        GridCells.Adaptive(84.dp), modifier = Modifier.weight(1f).fillMaxSize(),
                        horizontalArrangement = Arrangement.spacedBy(5.dp)
                    ) {
                        items(filtered, key = { it.component }) { app ->
                            AppTile(app, palette, loadIcon, onOptions = { focus.clearFocus(); onAppOptions(app) }) {
                                focus.clearFocus()
                                onLaunch(app)
                            }
                        }
                    }
                } else {
                    LazyColumn(Modifier.weight(1f).fillMaxSize()) {
                        items(filtered, key = { it.component }) { app ->
                            AppRow(
                                app, palette, loadIcon, onPin = { focus.clearFocus(); onAppOptions(app) },
                                showIcon = appIndex != AppIndexStyle.LABELS, longClickLabel = "App actions"
                            ) {
                                focus.clearFocus()
                                onLaunch(app)
                            }
                            TerminalDivider(palette.line)
                        }
                    }
                }
            }
        }
    }
}
