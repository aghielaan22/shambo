package com.aghielaan22.shambo.appearance

import androidx.activity.compose.BackHandler
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.FilterChip
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.unit.dp
import com.aghielaan22.shambo.launcher.HomeClock
import com.aghielaan22.shambo.launcher.LauncherViewModel
import com.aghielaan22.shambo.ui.theme.TerminalPalette

private enum class StudioTab(val label: String) {
    LOOK("Look"), GLASS("Glass"), CLOCK("Clock"), TYPE("Type"), LAYOUT("Layout")
}

@Composable
internal fun AppearanceStudio(model: LauncherViewModel, palette: TerminalPalette, onClose: () -> Unit) {
    var tab by rememberSaveable { mutableStateOf(StudioTab.LOOK) }
    val appearance = model.appearance
    val pickWallpaper = rememberLauncherForActivityResult(ActivityResultContracts.OpenDocument()) { uri ->
        uri?.let(model::importWallpaper)
    }
    val pickFont = rememberLauncherForActivityResult(ActivityResultContracts.OpenDocument()) { uri ->
        uri?.let(model::importFont)
    }
    val fontReady = remember(model.fontRevision) { model.appearanceStore.customFont.installed }
    val wallpaperReady = remember(model.wallpaperRevision) { model.appearanceStore.hasWallpaper }
    val anchoredPreview = LocalConfiguration.current.screenHeightDp >= 560 &&
        (tab == StudioTab.GLASS || tab == StudioTab.CLOCK)
    BackHandler(onBack = onClose)
    Box(Modifier.fillMaxSize().safeDrawingPadding().imePadding(), contentAlignment = Alignment.TopCenter) {
        Column(Modifier.widthIn(max = 640.dp).fillMaxSize()) {
            Row(
                Modifier.fillMaxWidth().padding(start = 20.dp, end = 12.dp, top = 6.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text("Appearance", modifier = Modifier.weight(1f), style = MaterialTheme.typography.headlineSmall)
                TextButton(onClick = onClose) { Text("Done") }
            }
            Row(
                Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()).padding(horizontal = 20.dp),
                horizontalArrangement = Arrangement.spacedBy(6.dp)
            ) {
                StudioTab.entries.forEach { page ->
                    FilterChip(selected = tab == page, onClick = { tab = page }, label = { Text(page.label) })
                }
            }
            if (anchoredPreview) {
                Box(Modifier.fillMaxWidth().padding(horizontal = 20.dp, vertical = 6.dp)) {
                    HomeClock(palette, preview = true)
                }
            }
            key(tab) {
                Column(
                    Modifier.weight(1f).fillMaxWidth().verticalScroll(rememberScrollState())
                        .padding(start = 20.dp, end = 20.dp, top = 10.dp, bottom = 24.dp),
                    verticalArrangement = Arrangement.spacedBy(13.dp)
                ) {
                    if (!anchoredPreview && (tab == StudioTab.LOOK || tab == StudioTab.GLASS || tab == StudioTab.CLOCK)) {
                        HomeClock(palette, preview = true)
                    }
                    when (tab) {
                        StudioTab.LOOK -> LookControls(
                            a = appearance, palette = palette, onChange = model::updateAppearance,
                            onWallpaper = { pickWallpaper.launch(arrayOf("image/*")) },
                            wallpaperReady = wallpaperReady,
                            wallpaperBusy = model.wallpaperBusy,
                            wallpaperMessage = model.wallpaperMessage
                        )
                        StudioTab.GLASS -> GlassControls(appearance.glass, palette,
                            deviceLensMode(LocalView.current.isHardwareAccelerated)) {
                            model.updateAppearance(appearance.copy(glass = it))
                        }
                        StudioTab.CLOCK -> ClockControls(appearance.clock, palette, fontReady) {
                            model.updateAppearance(appearance.copy(clock = it))
                        }
                        StudioTab.TYPE -> TypographyControls(
                            appearance, palette, fontReady, model.fontBusy, model.fontMessage,
                            onImport = { pickFont.launch(arrayOf("*/*")) }, onChange = model::updateAppearance
                        )
                        StudioTab.LAYOUT -> LayoutControls(appearance, palette, model::updateAppearance)
                    }
                }
            }
        }
    }
}
