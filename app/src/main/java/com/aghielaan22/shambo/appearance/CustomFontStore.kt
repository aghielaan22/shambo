package com.aghielaan22.shambo.appearance

import android.content.Context
import android.graphics.Typeface
import android.net.Uri
import android.util.AtomicFile
import java.io.File
import java.io.IOException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

internal class CustomFontStore(private val context: Context) {
    private val font = AtomicFile(File(context.noBackupFilesDir, "shambo_typeface"))

    val installed: Boolean get() = font.baseFile.exists()

    suspend fun read(): Typeface? = withContext(Dispatchers.IO) {
        if (!installed) null else runCatching { Typeface.Builder(font.baseFile).build() }.getOrNull()
    }

    suspend fun import(uri: Uri) = withContext(Dispatchers.IO) {
        val staged = File.createTempFile("shambo-font", ".tmp", context.cacheDir)
        try {
            val input = context.contentResolver.openInputStream(uri) ?: throw IOException("Could not read the font")
            input.use { source ->
                staged.outputStream().use { output ->
                    val buffer = ByteArray(8192)
                    var size = 0
                    while (true) {
                        val read = source.read(buffer)
                        if (read < 0) break
                        size += read
                        if (size > 12 * 1024 * 1024) throw IOException("Font exceeds 12 MB")
                        output.write(buffer, 0, read)
                    }
                }
            }
            if (Typeface.Builder(staged).build() == null) throw IOException("Could not decode the font")
            val output = font.startWrite()
            try {
                staged.inputStream().use { it.copyTo(output) }
                font.finishWrite(output)
            } catch (failure: Exception) {
                font.failWrite(output)
                throw failure
            }
        } finally {
            staged.delete()
        }
    }
}
