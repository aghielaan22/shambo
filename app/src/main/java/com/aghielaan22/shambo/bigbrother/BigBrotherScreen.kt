package com.aghielaan22.shambo.bigbrother

import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.text.selection.SelectionContainer
import androidx.compose.material3.Button
import androidx.compose.material3.FilterChip
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import com.aghielaan22.shambo.appearance.LocalAppearance
import com.aghielaan22.shambo.features.Entry
import com.aghielaan22.shambo.features.FeatureController
import com.aghielaan22.shambo.features.FeaturePage
import com.aghielaan22.shambo.features.ItemKind
import com.aghielaan22.shambo.features.SavedItems
import com.aghielaan22.shambo.features.WorkspaceData
import com.aghielaan22.shambo.features.matches
import com.aghielaan22.shambo.features.openWeb
import com.aghielaan22.shambo.features.webAddress
import com.aghielaan22.shambo.ui.components.TerminalCard
import com.aghielaan22.shambo.ui.theme.TerminalPalette

@Composable
internal fun BigBrotherModeBar(page: FeaturePage.BigBrother, controller: FeatureController) {
    FlowRow(
        modifier = Modifier.padding(horizontal = LocalAppearance.current.horizontalGutter.dp),
        horizontalArrangement = Arrangement.spacedBy(8.dp)
    ) {
        listOf("" to "Photo", "scan" to "Scan", "library" to "Library").forEach { (section, label) ->
            FilterChip(
                selected = section == page.section,
                onClick = { if (section != page.section) controller.show(FeaturePage.BigBrother(section)) },
                label = { Text(label) }
            )
        }
    }
}

@Composable
internal fun BigBrotherScreen(
    page: FeaturePage.BigBrother,
    data: WorkspaceData,
    controller: FeatureController,
    palette: TerminalPalette,
    onCaptureInput: (CaptureMode, CaptureSource) -> Unit
) {
    when (page.section) {
        "library" -> {
            var query by rememberSaveable(page.query) { mutableStateOf(page.query) }
            Entry(query, "Search captures", palette) { query = it }
            val matches = data.items.filter {
                (it.kind == ItemKind.PHOTO || it.kind == ItemKind.SCAN) && it.matches(query.trim())
            }
            if (matches.isEmpty()) {
                Text(if (query.isBlank()) "Your photos and scans will appear here." else "No captures match that search.")
            }
            SavedItems(matches) { id -> controller.show(FeaturePage.Item(id, page.copy(query = query))) }
        }
        else -> {
            val mode = if (page.section == "scan") CaptureMode.SCAN else CaptureMode.PHOTO
            if (mode == CaptureMode.SCAN) {
                Text("Take or choose a photo with a QR code or barcode, then review the result.")
            } else {
                Text("Take or import a photo to read its text and save it to your workspace.")
            }
            FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Button(enabled = !controller.capturing, onClick = { onCaptureInput(mode, CaptureSource.CAMERA) }) {
                    Text("Take photo")
                }
                OutlinedButton(enabled = !controller.capturing, onClick = { onCaptureInput(mode, CaptureSource.GALLERY) }) {
                    Text("Choose image")
                }
            }
            if (controller.capturing) Text("Processing image…")
            page.scanResults.forEach { result ->
                ScanResult(result, controller, palette)
            }
        }
    }
}

@Composable
private fun ScanResult(result: String, controller: FeatureController, palette: TerminalPalette) {
    val context = LocalContext.current
    val link = webAddress(result)
    TerminalCard("Scan result", palette) {
        SelectionContainer { Text(result) }
        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            OutlinedButton(onClick = { copyCaptureText(context, "Barcode", result) }) { Text("Copy") }
            if (link != null) OutlinedButton(onClick = {
                if (!openWeb(context, result)) controller.notice("No app could open this link.")
            }) { Text("Open link") }
            Button(enabled = !controller.capturing, onClick = {
                val title = link?.host ?: result.lineSequence().firstOrNull { it.isNotBlank() }?.take(60) ?: "Scan"
                controller.saveScan(title, result)
            }) { Text("Save scan") }
        }
    }
}

internal fun copyCaptureText(context: Context, label: String, text: String) {
    context.getSystemService(ClipboardManager::class.java)?.setPrimaryClip(ClipData.newPlainText(label, text))
}
