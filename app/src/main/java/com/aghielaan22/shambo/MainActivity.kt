package com.aghielaan22.shambo

import android.content.ClipData
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts
import androidx.core.view.OneShotPreDrawListener
import androidx.core.view.doOnPreDraw
import androidx.lifecycle.ViewModelProvider
import com.aghielaan22.shambo.bigbrother.CaptureInput
import com.aghielaan22.shambo.bigbrother.CaptureMode
import com.aghielaan22.shambo.bigbrother.CaptureSource
import com.aghielaan22.shambo.features.FeaturePage
import com.aghielaan22.shambo.launcher.LauncherScreen
import com.aghielaan22.shambo.launcher.LauncherViewModel
import com.aghielaan22.shambo.widgets.AndroidWidgetHost
import java.io.File

class MainActivity : ComponentActivity() {
    private val launcher by lazy { ViewModelProvider(this)[LauncherViewModel::class.java] }
    private val captureInput by lazy { CaptureInput(this) }
    private var captureMode: CaptureMode? = null
    private var cameraFile: File? = null
    private var widgetPreDraw: OneShotPreDrawListener? = null
    private var widgetsListening = false
    private var widgetStartAttempts = 0
    private var hasResumed = false
    private var widgetRestorePending = true
    private var recreated = false

    private val startWidgets = Runnable(::startWidgetHost)

    private fun startWidgetHost() {
        if (widgetRestorePending) {
            launcher.homeWidgets.restore(wasRecreated = recreated)
            widgetRestorePending = false
        }
        widgetsListening = launcher.homeWidgets.startListening()
        widgetStartAttempts++
        if (!widgetsListening && widgetStartAttempts == 1) {
            window.decorView.postDelayed(startWidgets, 750L)
        }
    }

    private val takePicture = registerForActivityResult(GrantingTakePicture()) { saved ->
        val file = cameraFile
        val mode = captureMode
        cameraFile = null
        captureMode = null
        if (file != null) {
            val uri = captureInput.uri(file)
            revokeUriPermission(uri, Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_WRITE_URI_PERMISSION)
            if (saved && mode != null && file.length() > 0L) {
                launcher.features.acceptCapture(mode, uri, file)
            } else {
                file.delete()
                if (saved) launcher.features.notice("The camera returned an empty photo. Try again or choose an image.")
            }
        }
    }

    private val chooseImage = registerForActivityResult(ActivityResultContracts.GetContent()) { uri ->
        val mode = captureMode
        captureMode = null
        if (uri != null && mode != null) launcher.features.acceptCapture(mode, uri, null)
    }

    private val widgetBinding = registerForActivityResult(ActivityResultContracts.StartActivityForResult()) {
        launcher.homeWidgets.onBindResult(this, it.resultCode, it.data)
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val captureModeName = savedInstanceState?.getString("captureMode")
        captureMode = CaptureMode.entries.firstOrNull { it.name == captureModeName }
        cameraFile = captureInput.restoreCameraFile(savedInstanceState?.getString("captureFile"))
        captureMode?.let { mode ->
            if (launcher.features.page == null) launcher.features.show(FeaturePage.BigBrother(mode.section))
        }
        recreated = savedInstanceState != null
        setContent {
            LauncherScreen(
                launcher,
                onAddWidget = { launcher.homeWidgets.add(this, it, widgetBinding::launch) },
                onConfigureWidget = { launcher.homeWidgets.reconfigure(this, it) },
                onCaptureInput = ::startCapture
            )
        }
    }

    private fun startCapture(mode: CaptureMode, source: CaptureSource) {
        if (captureMode != null || launcher.features.capturing) return
        launcher.features.clearNotice()
        captureMode = mode
        try {
            when (source) {
                CaptureSource.CAMERA -> {
                    val file = captureInput.newCameraFile()
                    cameraFile = file
                    takePicture.launch(captureInput.uri(file))
                }
                CaptureSource.GALLERY -> chooseImage.launch("image/*")
            }
        } catch (_: Exception) {
            cameraFile?.delete()
            cameraFile = null
            captureMode = null
            launcher.features.notice(
                if (source == CaptureSource.CAMERA) "Camera unavailable. You can choose a saved image instead."
                else "No image picker is available on this device."
            )
        }
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        outState.putString("captureMode", captureMode?.name)
        outState.putString("captureFile", cameraFile?.name)
    }

    override fun onStart() {
        super.onStart()
        widgetStartAttempts = 0
        val decor = window.decorView
        // Give Home a frame before synchronous calls into the Android widget service.
        widgetPreDraw = decor.doOnPreDraw {
            widgetPreDraw = null
            decor.post(startWidgets)
        }
    }

    override fun onResume() {
        super.onResume()
        if (hasResumed) launcher.refreshAppsOnForeground()
        hasResumed = true
    }

    override fun onStop() {
        widgetPreDraw?.removeListener()
        widgetPreDraw = null
        window.decorView.removeCallbacks(startWidgets)
        if (widgetsListening) {
            launcher.homeWidgets.stopListening()
            widgetsListening = false
        }
        super.onStop()
    }

    override fun onDestroy() {
        launcher.homeWidgets.releaseViews()
        super.onDestroy()
    }

    @Suppress("DEPRECATION", "OVERRIDE_DEPRECATION")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        if (requestCode == AndroidWidgetHost.CONFIGURE_REQUEST) {
            launcher.homeWidgets.onConfigureResult(resultCode, data)
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        if (intent.action == Intent.ACTION_MAIN && intent.hasCategory(Intent.CATEGORY_HOME)) {
            launcher.returnHome()
        }
    }
}

private class GrantingTakePicture : ActivityResultContracts.TakePicture() {
    override fun createIntent(context: Context, input: Uri): Intent = super.createIntent(context, input).apply {
        clipData = ClipData.newRawUri("SHAMBO camera input", input)
        addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_WRITE_URI_PERMISSION)
    }
}
