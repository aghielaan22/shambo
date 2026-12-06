package com.aghielaan22.shambo.bigbrother

import android.content.ContentResolver
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.ImageDecoder
import android.graphics.Matrix
import android.net.Uri
import android.os.Build
import androidx.exifinterface.media.ExifInterface
import com.google.android.gms.tasks.Task
import com.google.mlkit.vision.barcode.BarcodeScanning
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.label.ImageLabeling
import com.google.mlkit.vision.label.defaults.ImageLabelerOptions
import com.google.mlkit.vision.text.TextRecognition
import com.google.mlkit.vision.text.latin.TextRecognizerOptions
import java.io.File
import java.io.IOException
import kotlin.coroutines.resume
import kotlin.coroutines.resumeWithException
import kotlin.coroutines.suspendCoroutine
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

internal class CaptureImages(private val resolver: ContentResolver) {
    suspend fun saveJpeg(uri: Uri, file: File): Unit = withContext(Dispatchers.IO) {
        val bitmap = decode(uri, 3072)
        try {
            val saved = file.outputStream().use { bitmap.compress(Bitmap.CompressFormat.JPEG, 92, it) }
            if (!saved) throw IOException("JPEG encoding failed")
        } finally {
            bitmap.recycle()
        }
    }

    suspend fun read(uri: Uri): CaptureReading = withContext(Dispatchers.IO) {
        val bitmap = decode(uri, 2048)
        try {
            val image = InputImage.fromBitmap(bitmap, 0)
            val recognizer = TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS)
            val text = try {
                recognizer.process(image).resultWhenComplete().text.trim().take(24_000)
            } finally {
                recognizer.close()
            }
            val labeler = ImageLabeling.getClient(ImageLabelerOptions.DEFAULT_OPTIONS)
            val tags = try {
                labeler.process(image).resultWhenComplete()
                    .filter { it.confidence >= .6f }.take(6).map { it.text }
            } catch (cancelled: CancellationException) {
                throw cancelled
            } catch (_: Exception) {
                emptyList()
            } finally {
                labeler.close()
            }
            CaptureReading(text, tags)
        } finally {
            bitmap.recycle()
        }
    }

    suspend fun scan(uri: Uri): List<String> = withContext(Dispatchers.IO) {
        val bitmap = decode(uri, 2560)
        try {
            val scanner = BarcodeScanning.getClient()
            try {
                scanner.process(InputImage.fromBitmap(bitmap, 0)).resultWhenComplete()
                    .mapNotNull { it.rawValue?.takeIf(String::isNotBlank) }.distinct().take(20)
            } finally {
                scanner.close()
            }
        } finally {
            bitmap.recycle()
        }
    }

    suspend fun thumbnail(uri: Uri): Bitmap? = withContext(Dispatchers.IO) {
        try {
            decode(uri, 1200)
        } catch (_: IOException) {
            null
        } catch (_: SecurityException) {
            null
        } catch (_: IllegalArgumentException) {
            null
        }
    }

    private fun decode(uri: Uri, limit: Int): Bitmap {
        if (Build.VERSION.SDK_INT >= 28) {
            return ImageDecoder.decodeBitmap(ImageDecoder.createSource(resolver, uri)) { decoder, info, _ ->
                decoder.allocator = ImageDecoder.ALLOCATOR_SOFTWARE
                val side = maxOf(info.size.width, info.size.height)
                if (side > limit) {
                    val scale = limit.toDouble() / side
                    decoder.setTargetSize(
                        (info.size.width * scale).toInt().coerceAtLeast(1),
                        (info.size.height * scale).toInt().coerceAtLeast(1)
                    )
                }
            }
        }

        val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
        resolver.openInputStream(uri)?.use { BitmapFactory.decodeStream(it, null, bounds) }
        var sample = 1
        while (maxOf(bounds.outWidth, bounds.outHeight) / sample > limit) sample *= 2
        val options = BitmapFactory.Options().apply { inSampleSize = sample }
        val bitmap = resolver.openInputStream(uri)?.use { BitmapFactory.decodeStream(it, null, options) }
            ?: throw IOException("The image could not be decoded")
        val exif = try {
            resolver.openInputStream(uri)?.use { ExifInterface(it) }
        } catch (_: IOException) {
            null
        }
        if (exif == null || exif.rotationDegrees == 0 && !exif.isFlipped) return bitmap
        try {
            val rotation = Matrix().apply {
                if (exif.isFlipped) postScale(-1f, 1f)
                postRotate(exif.rotationDegrees.toFloat())
            }
            val oriented = Bitmap.createBitmap(bitmap, 0, 0, bitmap.width, bitmap.height, rotation, true)
            if (oriented !== bitmap) bitmap.recycle()
            return oriented
        } catch (error: RuntimeException) {
            bitmap.recycle()
            throw error
        }
    }
}

internal data class CaptureReading(val text: String, val tags: List<String>)

// Wait until ML Kit has finished using the input bitmap before closing its client or recycling the bitmap.
private suspend fun <T> Task<T>.resultWhenComplete(): T = suspendCoroutine { continuation ->
    addOnCompleteListener { completed ->
        if (completed.isSuccessful) continuation.resume(completed.result)
        else continuation.resumeWithException(completed.exception ?: IOException("Image analysis was cancelled"))
    }
}
