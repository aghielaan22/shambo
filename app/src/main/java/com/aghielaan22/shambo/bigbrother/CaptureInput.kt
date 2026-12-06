package com.aghielaan22.shambo.bigbrother

import android.content.Context
import android.net.Uri
import androidx.core.content.FileProvider
import java.io.File
import java.io.IOException

internal enum class CaptureMode(val section: String) { PHOTO(""), SCAN("scan") }

internal enum class CaptureSource { CAMERA, GALLERY }

class CaptureInputProvider : FileProvider()

internal class CaptureInput(private val context: Context) {
    private val directory get() = File(context.cacheDir, "capture-input")

    fun newCameraFile(): File {
        val folder = directory
        if (!folder.isDirectory && !folder.mkdirs()) throw IOException("Capture directory unavailable")
        return File.createTempFile("camera-", ".jpg", folder)
    }

    fun restoreCameraFile(name: String?): File? =
        name?.takeIf { it.startsWith("camera-") && it.endsWith(".jpg") && File(it).name == it }
            ?.let { File(directory, it) }

    fun uri(file: File): Uri = FileProvider.getUriForFile(context, "${context.packageName}.capture.input", file)
}
