package com.aghielaan22.shambo.appearance

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.ImageDecoder
import android.graphics.Matrix
import android.net.Uri
import android.os.Build
import android.util.AtomicFile
import androidx.core.content.edit
import androidx.exifinterface.media.ExifInterface
import com.aghielaan22.shambo.launcher.ThemeProfile
import java.io.File
import java.io.IOException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONException

internal class AppearanceStore(private val context: Context) {
    private val preferences = context.getSharedPreferences("shambo_preferences", Context.MODE_PRIVATE)
    private val wallpaper = AtomicFile(File(context.noBackupFilesDir, "shambo_backdrop.jpg"))
    val customFont = CustomFontStore(context)

    val hasWallpaper: Boolean get() = wallpaper.baseFile.exists()

    fun read(): Appearance {
        val saved = preferences.all
        val legacy = saved["theme_index"] as? Int ?: 0
        val profile = ThemeProfile.entries.firstOrNull { it.preferenceValue == legacy } ?: ThemeProfile.GREEN
        val defaults = Appearance(palette = profile)
        val appearance = saved["appearance_v1"] as? String ?: return defaults
        return try {
            AppearanceCodec.decode(appearance, defaults)
        } catch (_: JSONException) {
            defaults
        }
    }

    fun write(appearance: Appearance) {
        preferences.edit {
            putInt("theme_index", appearance.palette.preferenceValue)
            putString("appearance_v1", AppearanceCodec.encode(appearance))
        }
    }

    suspend fun readWallpaper(): Bitmap? = withContext(Dispatchers.IO) {
        try {
            wallpaper.openRead().use { BitmapFactory.decodeStream(it) }
        } catch (_: IOException) {
            null
        }
    }

    suspend fun importWallpaper(uri: Uri) = withContext(Dispatchers.IO) {
        val bitmap = if (Build.VERSION.SDK_INT >= 28) {
            val source = ImageDecoder.createSource(context.contentResolver, uri)
            ImageDecoder.decodeBitmap(source) { decoder, info, _ ->
                decoder.allocator = ImageDecoder.ALLOCATOR_SOFTWARE
                decoder.setTargetSampleSize(sampleSize(maxOf(info.size.width, info.size.height)))
            }
        } else {
            decodeLegacy(uri)
        }
        try {
            val output = wallpaper.startWrite()
            try {
                if (!bitmap.compress(Bitmap.CompressFormat.JPEG, 91, output)) {
                    throw IOException("Could not encode the wallpaper")
                }
                wallpaper.finishWrite(output)
            } catch (failure: Exception) {
                wallpaper.failWrite(output)
                throw failure
            }
        } finally {
            bitmap.recycle()
        }
    }

    private fun decodeLegacy(uri: Uri): Bitmap {
        val resolver = context.contentResolver
        val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
        resolver.openInputStream(uri)?.use { BitmapFactory.decodeStream(it, null, bounds) }
        val options = BitmapFactory.Options().apply {
            inSampleSize = sampleSize(maxOf(bounds.outWidth, bounds.outHeight))
        }
        val raw = resolver.openInputStream(uri)?.use { BitmapFactory.decodeStream(it, null, options) }
            ?: throw IOException("Could not read the wallpaper")
        val exif = try {
            resolver.openInputStream(uri)?.use { ExifInterface(it) }
        } catch (_: IOException) {
            null
        } ?: return raw
        if (exif.rotationDegrees == 0 && !exif.isFlipped) return raw
        val transform = Matrix().apply {
            if (exif.isFlipped) postScale(-1f, 1f)
            postRotate(exif.rotationDegrees.toFloat())
        }
        val oriented = Bitmap.createBitmap(raw, 0, 0, raw.width, raw.height, transform, true)
        if (oriented !== raw) raw.recycle()
        return oriented
    }

    private fun sampleSize(side: Int): Int {
        var sample = 1
        while (side / sample > 2048) sample *= 2
        return sample
    }
}

