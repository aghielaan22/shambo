package com.aghielaan22.shambo.backup

import android.content.Context
import android.net.Uri
import android.util.AtomicFile
import java.io.BufferedInputStream
import java.io.BufferedOutputStream
import java.io.ByteArrayOutputStream
import java.io.File
import java.io.FileNotFoundException
import java.io.IOException
import java.io.InputStream
import java.io.OutputStream
import java.util.zip.ZipEntry
import java.util.zip.ZipInputStream
import java.util.zip.ZipOutputStream
import kotlinx.coroutines.Dispatchers
import com.aghielaan22.shambo.unlockpet.PetStore
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject

internal data class PhotoSummary(val count: Int, val bytes: Long)

internal data class BackupSummary(val photos: Int)

internal class BackupManager(context: Context) {
    private val context = context.applicationContext
    private val root: File = this.context.noBackupFilesDir

    fun photoSummary(): PhotoSummary {
        val photos = photoFiles()
        return PhotoSummary(photos.size, photos.sumOf { it.length() })
    }

    suspend fun export(target: Uri, includePhotos: Boolean): BackupSummary = withContext(Dispatchers.IO) {
        val output = context.contentResolver.openOutputStream(target, "wt")
            ?: throw IOException("Could not open the backup file.")
        var photoCount = 0
        ZipOutputStream(BufferedOutputStream(output)).use { zip ->
            fun put(name: String, bytes: ByteArray) {
                zip.putNextEntry(ZipEntry(name))
                zip.write(bytes)
                zip.closeEntry()
            }

            val manifest = JSONObject()
                .put("app", "SHAMBO")
                .put("format", BACKUP_FORMAT)
                .put("createdAt", System.currentTimeMillis())
                .put("includesPhotos", includePhotos)
            put(BACKUP_MANIFEST, manifest.toString().encodeToByteArray())

            BACKUP_PREFERENCES.forEach { name ->
                val values = context.getSharedPreferences(name, Context.MODE_PRIVATE).all
                if (values.isNotEmpty()) put("prefs/$name.json", encodePreferences(values))
            }

            BACKUP_FILES.forEach { (archiveName, relativePath) ->
                val bytes = try {
                    AtomicFile(File(root, relativePath)).readFully()
                } catch (_: FileNotFoundException) {
                    return@forEach
                }
                val saved = if (archiveName == "widgets.json") {
                    withoutHostedWidgets(bytes.decodeToString()).encodeToByteArray()
                } else bytes
                put("files/$archiveName", saved)
            }

            runCatching { PetStore(context).exportBackupJson() }.getOrNull()?.let { petJson ->
                put(BACKUP_UNLOCK_PET, petJson.encodeToByteArray())
            }

            if (includePhotos) {
                photoFiles().forEach { photo ->
                    zip.putNextEntry(ZipEntry("photos/${photo.nameWithoutExtension}.jpg"))
                    photo.inputStream().use { it.copyTo(zip) }
                    zip.closeEntry()
                    photoCount++
                }
            }
        }
        BackupSummary(photoCount)
    }

    /**
     * Checks the whole archive first and only then replaces live data, so a damaged or foreign
     * file cannot leave SHAMBO half restored. The caller must restart the app afterwards.
     */
    suspend fun restore(source: Uri): BackupSummary = withContext(Dispatchers.IO) {
        val staging = File(root, "restore_staging")
        staging.deleteRecursively()
        if (!staging.mkdirs()) throw IOException("Could not prepare the restore.")
        try {
            val preferences = LinkedHashMap<String, ByteArray>()
            val files = LinkedHashMap<String, File>()
            val photos = LinkedHashMap<String, File>()
            var unlockPetJson: String? = null
            var manifestFound = false
            var remaining = MAX_TOTAL_BYTES
            val input = context.contentResolver.openInputStream(source)
                ?: throw IOException("Could not open the backup file.")
            ZipInputStream(BufferedInputStream(input)).use { zip ->
                while (true) {
                    val entry = zip.nextEntry ?: break
                    if (entry.isDirectory) continue
                    when (val kind = classifyEntry(entry.name) ?: continue) {
                        BackupEntry.Manifest -> {
                            val manifest = JSONObject(zip.readSmall().decodeToString())
                            if (manifest.optString("app") != "SHAMBO") throw IOException("This is not a SHAMBO backup.")
                            if (manifest.optInt("format") != BACKUP_FORMAT) {
                                throw IOException("This backup was made by a newer version of SHAMBO.")
                            }
                            manifestFound = true
                        }
                        is BackupEntry.Preferences -> {
                            val bytes = zip.readSmall()
                            JSONObject(bytes.decodeToString())
                            preferences[kind.name] = bytes
                        }
                        is BackupEntry.DataFile -> {
                            val staged = File(staging, "file_${files.size}")
                            remaining -= zip.copyLimited(staged, remaining)
                            if (kind.archiveName.endsWith(".json")) JSONObject(staged.readText())
                            files[kind.archiveName] = staged
                        }
                        BackupEntry.UnlockPet -> {
                            val raw = zip.readSmall().decodeToString()
                            JSONObject(raw)
                            unlockPetJson = raw
                        }
                        is BackupEntry.Photo -> {
                            val staged = File(staging, "photo_${photos.size}")
                            remaining -= zip.copyLimited(staged, remaining)
                            photos[kind.id] = staged
                        }
                    }
                }
            }
            if (!manifestFound) throw IOException("This is not a SHAMBO backup.")
            if (preferences.isEmpty() && files.isEmpty() && photos.isEmpty() && unlockPetJson == null) {
                throw IOException("This backup is empty.")
            }

            files.forEach { (archiveName, staged) ->
                val target = File(root, BACKUP_FILES.getValue(archiveName))
                target.parentFile?.mkdirs()
                replaceAtomically(staged, target)
            }
            if (photos.isNotEmpty()) File(root, "shambo").mkdirs()
            photos.forEach { (id, staged) ->
                val target = File(root, "shambo/$id.jpg")
                if (!staged.renameTo(target)) staged.copyTo(target, overwrite = true)
            }
            preferences.forEach { (name, bytes) -> applyPreferences(name, bytes) }
            unlockPetJson?.let { PetStore(context).restoreBackupJson(it) }
            BackupSummary(photos.size)
        } finally {
            staging.deleteRecursively()
        }
    }

    private fun photoFiles(): List<File> =
        File(root, "shambo").listFiles().orEmpty().filter { it.isFile && it.extension == "jpg" }

    private fun replaceAtomically(source: File, target: File) {
        val atomic = AtomicFile(target)
        val stream = atomic.startWrite()
        try {
            source.inputStream().use { it.copyTo(stream) }
            atomic.finishWrite(stream)
        } catch (error: Exception) {
            atomic.failWrite(stream)
            throw error
        }
    }

    private fun encodePreferences(values: Map<String, *>): ByteArray {
        val encoded = JSONObject()
        values.forEach { (key, value) ->
            val entry = when (value) {
                is String -> JSONObject().put("t", "s").put("v", value)
                is Int -> JSONObject().put("t", "i").put("v", value)
                is Long -> JSONObject().put("t", "l").put("v", value)
                is Float -> JSONObject().put("t", "f").put("v", value.toDouble())
                is Boolean -> JSONObject().put("t", "b").put("v", value)
                is Set<*> -> JSONObject().put("t", "set").put("v", JSONArray(value.map { it.toString() }))
                else -> null
            }
            if (entry != null) encoded.put(key, entry)
        }
        return encoded.toString().encodeToByteArray()
    }

    private fun applyPreferences(name: String, bytes: ByteArray) {
        val encoded = JSONObject(bytes.decodeToString())
        val editor = context.getSharedPreferences(name, Context.MODE_PRIVATE).edit().clear()
        encoded.keys().forEach { key ->
            val entry = encoded.optJSONObject(key) ?: return@forEach
            when (entry.optString("t")) {
                "s" -> editor.putString(key, entry.getString("v"))
                "i" -> editor.putInt(key, entry.getInt("v"))
                "l" -> editor.putLong(key, entry.getLong("v"))
                "f" -> editor.putFloat(key, entry.getDouble("v").toFloat())
                "b" -> editor.putBoolean(key, entry.getBoolean("v"))
                "set" -> {
                    val values = entry.getJSONArray("v")
                    editor.putStringSet(key, (0 until values.length()).map { values.getString(it) }.toSet())
                }
            }
        }
        if (!editor.commit()) throw IOException("Could not restore $name.")
    }

    /** Android widgets are tied to ids on this device, so a backup keeps only SHAMBO's own cards. */
    private fun withoutHostedWidgets(raw: String): String {
        val layout = JSONObject(raw)
        val widgets = layout.optJSONArray("widgets") ?: JSONArray()
        val kept = JSONArray()
        for (index in 0 until widgets.length()) {
            val widget = widgets.optJSONObject(index) ?: continue
            if (widget.optString("type") != "android") kept.put(widget)
        }
        layout.put("widgets", kept)
        layout.remove("pending")
        return layout.toString()
    }

    private fun InputStream.readSmall(): ByteArray {
        val buffer = ByteArrayOutputStream()
        val chunk = ByteArray(8192)
        var total = 0
        while (true) {
            val read = read(chunk)
            if (read < 0) break
            total += read
            if (total > MAX_SMALL_BYTES) throw IOException("The backup contains an unexpectedly large entry.")
            buffer.write(chunk, 0, read)
        }
        return buffer.toByteArray()
    }

    private fun InputStream.copyLimited(target: File, limit: Long): Long {
        var total = 0L
        target.outputStream().use { out: OutputStream ->
            val chunk = ByteArray(16384)
            while (true) {
                val read = read(chunk)
                if (read < 0) break
                total += read
                if (total > limit) throw IOException("The backup is larger than SHAMBO can restore.")
                out.write(chunk, 0, read)
            }
        }
        return total
    }

    private companion object {
        const val MAX_SMALL_BYTES = 16 * 1024 * 1024
        const val MAX_TOTAL_BYTES = 1024L * 1024 * 1024
    }
}
