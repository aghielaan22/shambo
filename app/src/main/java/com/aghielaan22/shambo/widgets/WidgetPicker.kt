package com.aghielaan22.shambo.widgets

import androidx.compose.foundation.clickable
import androidx.compose.foundation.Image
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.produceState
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.unit.dp
import com.aghielaan22.shambo.appearance.GlassBottomSheet
import com.aghielaan22.shambo.features.Workspace
import com.aghielaan22.shambo.ui.theme.TerminalPalette
import kotlinx.coroutines.CancellationException

@OptIn(ExperimentalMaterial3Api::class)
@Composable
internal fun WidgetPicker(
    widgets: HomeWidgetController, palette: TerminalPalette,
    onSelect: (WidgetProvider) -> Unit, onClose: () -> Unit,
    workspace: Workspace? = null,
    onAddCard: (AppCardKind, String?) -> Boolean = { _, _ -> false }
) {
    var query by rememberSaveable { mutableStateOf("") }
    var workspaceTarget by rememberSaveable(workspace?.id) { mutableStateOf(workspace != null) }
    val target = workspace?.id.takeIf { workspaceTarget }
    val catalog by produceState<Result<List<WidgetProvider>>?>(null, widgets, widgets.providerRevision) {
        value = try {
            Result.success(widgets.host.providers())
        } catch (error: CancellationException) {
            throw error
        } catch (error: Exception) {
            Result.failure(error)
        }
    }
    val sheet = rememberModalBottomSheetState(skipPartiallyExpanded = true)
    GlassBottomSheet(palette, sheet, onClose) {
        Column(Modifier.fillMaxWidth().padding(start = 16.dp, end = 16.dp, bottom = 16.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp)) {
            Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                Text("Add a widget", Modifier.weight(1f), style = MaterialTheme.typography.titleLarge)
                TextButton(onClick = onClose) { Text("Close") }
            }
            OutlinedTextField(
                value = query, onValueChange = { query = it }, singleLine = true,
                label = { Text("Search installed widgets") }, modifier = Modifier.fillMaxWidth()
            )
            val setupPending = widgets.layout.pending != null
            val result = catalog
            val providers = result?.getOrNull().orEmpty()
            val matches = providers.filter { it.appName.contains(query.trim(), true) || it.label.contains(query.trim(), true) }
            val cardMatches = AppCardKind.entries.filter { it.title.contains(query.trim(), true) }
            LazyColumn(Modifier.fillMaxWidth().heightIn(max = 440.dp), verticalArrangement = Arrangement.spacedBy(5.dp)) {
                if (cardMatches.isNotEmpty()) {
                    item {
                        Text("SHAMBO app cards", style = MaterialTheme.typography.titleSmall, color = palette.primary)
                        if (workspace != null) {
                            FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                FilterChip(!workspaceTarget, { workspaceTarget = false }, label = { Text("Home") })
                                FilterChip(workspaceTarget, { workspaceTarget = true }, label = { Text("${workspace.name} stack") })
                            }
                        }
                        FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                            val destination = target?.let(WidgetPlacement::Workspace) ?: WidgetPlacement.Home
                            cardMatches.forEach { kind ->
                                val added = widgets.layout.widgets.any { entry ->
                                    entry is HomeWidget.AppCard && entry.app == kind && widgets.layout.placement(entry.key) == destination
                                }
                                OutlinedButton(enabled = !added, onClick = { if (onAddCard(kind, target)) onClose() }) {
                                    Text(if (added) "${kind.title} · Added" else kind.title)
                                }
                            }
                        }
                        widgets.error?.let { Text(it, color = MaterialTheme.colorScheme.error) }
                    }
                }
                item {
                    Text("Android widgets", style = MaterialTheme.typography.titleSmall, color = palette.primary)
                    if (setupPending) {
                        Text("A widget setup is still open.")
                        TextButton(onClick = widgets::cancelPendingSetup) { Text("Cancel widget setup") }
                    }
                }
                when {
                    result == null -> item { Text("Finding installed widgets…") }
                    result.isFailure -> item { Text("Could not read Android’s widget list.") }
                    providers.isEmpty() -> item { Text("None of your installed apps expose a Home widget.") }
                    matches.isEmpty() -> item { Text("No matching Android widgets.") }
                    else -> {
                    items(matches, key = { it.key }) { provider ->
                        Row(
                            Modifier.fillMaxWidth().heightIn(min = 66.dp)
                                .clickable(enabled = !setupPending, role = Role.Button,
                                    onClickLabel = "Add widget", onClick = { onSelect(provider) })
                                .padding(vertical = 8.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(12.dp)
                        ) {
                            WidgetPreview(provider, widgets.host)
                            Column {
                                Text(provider.label, style = MaterialTheme.typography.titleMedium)
                                if (provider.appName != provider.label) {
                                    Text(provider.appName, color = palette.secondary, style = MaterialTheme.typography.bodySmall)
                                }
                            }
                        }
                    }
                    }
                }
            }
        }
    }
}

@Composable
private fun WidgetPreview(provider: WidgetProvider, host: AndroidWidgetHost) {
    val bitmap by produceState<android.graphics.Bitmap?>(null, provider) { value = host.preview(provider) }
    val image = remember(bitmap) { bitmap?.asImageBitmap() }
    Box(Modifier.size(70.dp, 48.dp), contentAlignment = Alignment.Center) {
        if (image != null) Image(image, contentDescription = null)
        else Text(provider.label.take(1), style = MaterialTheme.typography.titleLarge)
    }
}
