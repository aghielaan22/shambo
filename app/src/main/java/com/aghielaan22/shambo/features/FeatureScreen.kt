package com.aghielaan22.shambo.features
import com.aghielaan22.shambo.unlockpet.UnlockPetScreen

import androidx.activity.compose.BackHandler
import androidx.activity.compose.LocalOnBackPressedDispatcherOwner
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.graphics.BlendMode
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.CompositingStrategy
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.aghielaan22.shambo.appearance.LocalAppearance
import com.aghielaan22.shambo.appearance.glassSurface
import com.aghielaan22.shambo.apps.AppCatalog
import com.aghielaan22.shambo.money.BillSplitScreen
import com.aghielaan22.shambo.money.MoneyScreen
import com.aghielaan22.shambo.bigbrother.CaptureMode
import com.aghielaan22.shambo.bigbrother.CaptureSource
import com.aghielaan22.shambo.bigbrother.BigBrotherModeBar
import com.aghielaan22.shambo.bigbrother.BigBrotherScreen
import com.aghielaan22.shambo.tools.CalculatorScreen
import com.aghielaan22.shambo.ui.theme.TerminalPalette
import com.aghielaan22.shambo.widgets.HomeWidget

@Composable
internal fun FeatureScreen(
    page: FeaturePage,
    controller: FeatureController,
    catalog: AppCatalog,
    palette: TerminalPalette,
    runCommand: (String) -> Unit,
    onPinWidget: (HomeWidget) -> Boolean,
    onCaptureInput: (CaptureMode, CaptureSource) -> Unit
) {
    val data by controller.data.collectAsState()
    val appearance = LocalAppearance.current
    val gutter = appearance.horizontalGutter.dp
    val backDispatcher = LocalOnBackPressedDispatcherOwner.current?.onBackPressedDispatcher
    BackHandler(onBack = controller::back)
    Column(Modifier.fillMaxSize().statusBarsPadding().navigationBarsPadding().imePadding()) {
        Row(
            Modifier.fillMaxWidth().padding(horizontal = gutter, vertical = 5.dp)
                .glassSurface(palette, elevationMultiplier = .3f).padding(horizontal = 10.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            val title = when (page) {
                is FeaturePage.BigBrother -> "Big Brother"
                is FeaturePage.Workspaces -> "WORKSPACES"
                is FeaturePage.Recipes -> "RECIPES"
                is FeaturePage.Find -> "FIND"
                is FeaturePage.Item -> "SAVED ITEM"
                FeaturePage.Brief -> "BRIEFING"
                is FeaturePage.Guide -> "GUIDE"
                is FeaturePage.Money -> "MONEY"
                is FeaturePage.SplitBill -> "SPLIT BILL"
                is FeaturePage.Calculator -> "CALCULATOR"
                is FeaturePage.Pet -> "UNLOCK PET"
                FeaturePage.Tools -> "TOOLS"
                FeaturePage.Settings -> "SETTINGS"
            }
            Text(title, color = palette.primary, fontSize = 20.sp, fontWeight = FontWeight.Bold,
                modifier = Modifier.weight(1f))
            if (page !is FeaturePage.Guide && !controller.editor) {
                TextButton(onClick = { controller.show(FeaturePage.Guide(page)) }) { Text("Guide") }
            }
            TextButton(onClick = { backDispatcher?.onBackPressed() ?: controller.back() }) { Text("Back") }
        }
        if (page is FeaturePage.BigBrother) BigBrotherModeBar(page, controller)
        key(page) {
            Column(
                Modifier.fillMaxWidth()
                    .weight(1f)
                    .graphicsLayer(compositingStrategy = CompositingStrategy.Offscreen)
                    .drawWithContent {
                        drawContent()
                        val fadeHeight = 20.dp.toPx().coerceAtMost(size.height * 0.25f)
                        if (fadeHeight > 0f) {
                            drawRect(
                                brush = Brush.verticalGradient(
                                    0f to Color.Transparent,
                                    1f to Color.Black,
                                    startY = 0f,
                                    endY = fadeHeight
                                ),
                                blendMode = BlendMode.DstIn
                            )
                        }
                    }
                    .verticalScroll(rememberScrollState())
                    .padding(horizontal = gutter, vertical = appearance.sectionGap.dp),
                verticalArrangement = Arrangement.spacedBy(appearance.sectionGap.dp)
            ) {
                controller.message?.let { Text(it, color = palette.secondary) }
                val snapshot = data
                if (page is FeaturePage.Guide) {
                    GuideScreen(page.parent, palette, runCommand)
                } else if (page is FeaturePage.Money) {
                    val receipt = snapshot?.items?.firstOrNull { it.id == page.receiptId && it.kind == ItemKind.PHOTO }
                    if (page.receiptId != null && receipt == null) {
                        Text(if (snapshot == null) "Loading receipt…" else "This receipt is unavailable.")
                    } else MoneyScreen(
                        controller.money, receipt,
                        snapshot?.items.orEmpty(), palette, page.month, controller::back,
                        onOpenReceipt = { id, month -> controller.show(FeaturePage.Item(id, page.copy(month = month))) },
                        onSplitBill = { month -> controller.show(FeaturePage.SplitBill(page.copy(month = month))) }
                    )
                } else if (page is FeaturePage.SplitBill) {
                    BillSplitScreen(palette)
                } else if (page is FeaturePage.Calculator) {
                    CalculatorScreen(palette)
                } else if (page == FeaturePage.Tools) {
                    ToolsScreen(palette, controller)
                } else if (page == FeaturePage.Settings) {
                    LauncherSettings(palette, runCommand)
                } else if (snapshot == null) {
                    Text("Loading workspace data…")
                } else {
                    when (page) {
                        is FeaturePage.Guide, is FeaturePage.Money, is FeaturePage.SplitBill,
                        is FeaturePage.Calculator, FeaturePage.Settings, FeaturePage.Tools -> Unit
                        is FeaturePage.BigBrother -> BigBrotherScreen(page, snapshot, controller, palette, onCaptureInput)
                        is FeaturePage.Workspaces -> WorkspaceScreen(page, snapshot, controller, palette)
                        is FeaturePage.Recipes -> RecipeScreen(page, snapshot, controller, palette)
                        is FeaturePage.Pet -> UnlockPetScreen(palette = palette)
                        FeaturePage.Brief -> BriefScreen(snapshot, controller, catalog, palette)
                        is FeaturePage.Find -> {
                            val results = snapshot.items.filter { it.matches(page.query) }
                            Text(if (page.query.isBlank()) "Saved items" else "Results for ${page.query}")
                            if (results.isEmpty()) Text("No matching saved items.")
                            SavedItems(results, controller::openItem)
                        }
                        is FeaturePage.Item -> {
                            val item = snapshot.items.firstOrNull { it.id == page.id }
                            if (item == null) Text("This item is unavailable.")
                            else ItemScreen(item, snapshot, controller, palette, runCommand, onPinWidget)
                        }
                    }
                }
            }
        }
    }
}
