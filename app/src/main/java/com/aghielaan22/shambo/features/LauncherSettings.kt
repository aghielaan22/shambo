package com.aghielaan22.shambo.features

import android.app.role.RoleManager
import android.content.Context
import android.content.Intent
import android.os.Build
import android.provider.Settings
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.material3.Button
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.compose.LocalLifecycleOwner
import com.aghielaan22.shambo.apps.IconPackInfo
import com.aghielaan22.shambo.backup.BackupCard
import com.aghielaan22.shambo.apps.IconPacks
import com.aghielaan22.shambo.apps.IconPreferences
import com.aghielaan22.shambo.apps.IconSettings
import com.aghielaan22.shambo.apps.IconStyle
import com.aghielaan22.shambo.launcher.GestureAction
import com.aghielaan22.shambo.launcher.Gestures
import com.aghielaan22.shambo.launcher.ShamboAccessibilityService
import com.aghielaan22.shambo.ui.components.TerminalCard
import com.aghielaan22.shambo.ui.theme.TerminalPalette

@Composable
internal fun LauncherSettings(palette: TerminalPalette, runCommand: (String) -> Unit) {
    val context = LocalContext.current
    val isHome = rememberDefaultHome()
    var error by remember { mutableStateOf(false) }
    val chooseHome = rememberLauncherForActivityResult(ActivityResultContracts.StartActivityForResult()) {}
    TerminalCard("Default launcher", palette) {
        Text(if (isHome) "SHAMBO is your default Home app." else "Choose SHAMBO to open when you press Home.")
        Button(onClick = {
            error = runCatching { chooseHome.launch(homeChoice(context, isHome)) }.isFailure
        }) { Text(if (isHome) "Android Home settings" else "Set as default Home") }
        if (error) Text("Could not open Home settings on this device.")
    }
    IconSettingsCard(palette)
    GestureSettings(palette)
    BackupCard(palette)
    TerminalCard("Home and appearance", palette) {
        OutlinedButton(onClick = { runCommand("appearance") }) { Text("Appearance and layout") }
        OutlinedButton(onClick = { runCommand("home") }) { Text("Home and widgets") }
    }
}

@Composable
private fun IconSettingsCard(palette: TerminalPalette) {
    val context = LocalContext.current
    remember(context) { IconPreferences.load(context) }
    val settings = IconPreferences.settings
    val packs = rememberIconPacks()
    TerminalCard("Icons", palette) {
        Row(
            Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            Text("Icon style", Modifier.weight(1f))
            OutlinedButton(onClick = {
                val style = settings.style.next()
                val pack = if (style == IconStyle.PACK && settings.pack.isBlank()) {
                    packs.firstOrNull()?.packageName.orEmpty()
                } else settings.pack
                IconPreferences.update(context, IconSettings(style, pack))
            }) { Text(settings.style.label) }
        }
        when (settings.style) {
            IconStyle.SYSTEM -> Text("Every app keeps its own icon.", color = palette.muted)
            IconStyle.THEMED -> Text(
                "Tints icons with your theme color. Needs Android 13 or newer, and apps that offer a " +
                    "themed icon. Other apps keep their normal icon.",
                color = palette.muted
            )
            IconStyle.PACK -> {
                if (packs.isEmpty()) {
                    Text("No icon packs found. Install Cuscon from F-Droid or Google Play, then come back.")
                } else {
                    packs.forEach { pack ->
                        val selected = pack.packageName == settings.pack
                        OutlinedButton(onClick = {
                            IconPreferences.update(context, IconSettings(IconStyle.PACK, pack.packageName))
                        }) { Text(if (selected) "\u2713 ${pack.label}" else pack.label) }
                    }
                    if (settings.pack.isNotBlank() && packs.none { it.packageName == settings.pack }) {
                        Text("The chosen icon pack is not installed, so system icons are shown.", color = palette.muted)
                    }
                    Text(
                        "Icons are read from the installed pack. Apps the pack does not cover keep their own icon.",
                        color = palette.muted
                    )
                }
            }
        }
    }
}

@Composable
private fun rememberIconPacks(): List<IconPackInfo> {
    val context = LocalContext.current
    val lifecycle = LocalLifecycleOwner.current.lifecycle
    var packs by remember(context) { mutableStateOf(IconPacks.installed(context)) }
    DisposableEffect(lifecycle, context) {
        val observer = LifecycleEventObserver { _, event ->
            if (event == Lifecycle.Event.ON_RESUME) packs = IconPacks.installed(context)
        }
        lifecycle.addObserver(observer)
        onDispose { lifecycle.removeObserver(observer) }
    }
    return packs
}

@Composable
private fun GestureSettings(palette: TerminalPalette) {
    val context = LocalContext.current
    remember(context) { Gestures.load(context) }
    val config = Gestures.config
    val enabled = rememberAccessibilityEnabled()
    var error by remember { mutableStateOf(false) }
    TerminalCard("Gestures", palette) {
        Text("Tap an action to change it.", color = palette.muted)
        GestureRow("Double tap Home", config.doubleTapHome) {
            Gestures.update(context, config.copy(doubleTapHome = it))
        }
        GestureRow("Swipe down on header", config.swipeDownHeader) {
            Gestures.update(context, config.copy(swipeDownHeader = it))
        }
        GestureRow("Swipe up on dock", config.swipeUpDock) {
            Gestures.update(context, config.copy(swipeUpDock = it))
        }
        if (enabled) {
            Text("Lock screen and notification gestures are ready.")
        } else {
            Text("Lock screen and notifications need Accessibility access. SHAMBO does not read your screen.")
            if (Build.VERSION.SDK_INT >= 33) {
                Text(
                    "If Android says this is a restricted setting, open SHAMBO in App info, " +
                        "tap the menu and choose Allow restricted settings.",
                    color = palette.muted
                )
            }
            Button(onClick = {
                error = runCatching {
                    context.startActivity(
                        Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                    )
                }.isFailure
            }) { Text("Open Accessibility settings") }
            if (error) Text("Could not open Accessibility settings on this device.")
        }
    }
}

@Composable
private fun GestureRow(label: String, action: GestureAction, onChange: (GestureAction) -> Unit) {
    Row(
        Modifier.fillMaxWidth(),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(8.dp)
    ) {
        Text(label, Modifier.weight(1f))
        OutlinedButton(onClick = { onChange(action.next()) }) { Text(action.label) }
    }
}

@Composable
private fun rememberAccessibilityEnabled(): Boolean {
    val context = LocalContext.current
    val lifecycle = LocalLifecycleOwner.current.lifecycle
    var enabled by remember(context) { mutableStateOf(ShamboAccessibilityService.isEnabled(context)) }
    DisposableEffect(lifecycle, context) {
        val observer = LifecycleEventObserver { _, event ->
            if (event == Lifecycle.Event.ON_RESUME) enabled = ShamboAccessibilityService.isEnabled(context)
        }
        lifecycle.addObserver(observer)
        onDispose { lifecycle.removeObserver(observer) }
    }
    return enabled
}

@Composable
internal fun rememberDefaultHome(): Boolean {
    val context = LocalContext.current
    val lifecycle = LocalLifecycleOwner.current.lifecycle
    var isHome by remember(context) { mutableStateOf(isDefaultHome(context)) }
    DisposableEffect(lifecycle, context) {
        val observer = LifecycleEventObserver { _, event ->
            if (event == Lifecycle.Event.ON_RESUME) isHome = isDefaultHome(context)
        }
        lifecycle.addObserver(observer)
        onDispose { lifecycle.removeObserver(observer) }
    }
    return isHome
}

private fun isDefaultHome(context: Context): Boolean {
    if (Build.VERSION.SDK_INT >= 29) {
        val roles = context.getSystemService(RoleManager::class.java)
        if (roles?.isRoleAvailable(RoleManager.ROLE_HOME) == true) return roles.isRoleHeld(RoleManager.ROLE_HOME)
    }
    val intent = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME)
    return intent.resolveActivity(context.packageManager)?.packageName == context.packageName
}

private fun homeChoice(context: Context, isHome: Boolean): Intent {
    if (!isHome && Build.VERSION.SDK_INT >= 29) {
        val roles = context.getSystemService(RoleManager::class.java)
        if (roles?.isRoleAvailable(RoleManager.ROLE_HOME) == true) return roles.createRequestRoleIntent(RoleManager.ROLE_HOME)
    }
    return Intent(Settings.ACTION_HOME_SETTINGS)
}
