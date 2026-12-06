package com.aghielaan22.shambo.features

import android.app.role.RoleManager
import android.content.Context
import android.content.Intent
import android.os.Build
import android.provider.Settings
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.material3.Button
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.platform.LocalContext
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.compose.LocalLifecycleOwner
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
    TerminalCard("Home and appearance", palette) {
        OutlinedButton(onClick = { runCommand("appearance") }) { Text("Appearance and layout") }
        OutlinedButton(onClick = { runCommand("home") }) { Text("Home and widgets") }
    }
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
