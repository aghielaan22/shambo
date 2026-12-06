package com.aghielaan22.shambo.cards

import android.content.ActivityNotFoundException
import android.content.ClipData
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.provider.OpenableColumns
import java.util.Locale
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

internal val ZARCHIVER_PACKAGES = listOf("ru.zdevs.zarchiver", "ru.zdevs.zarchiver.pro")

private val archiveTypes = mapOf(
    ".tar.gz" to "application/gzip", ".tar.bz2" to "application/x-bzip2", ".tar.xz" to "application/x-xz",
    ".tar.zst" to "application/zstd", ".zip" to "application/zip", ".7z" to "application/x-7z-compressed",
    ".rar" to "application/vnd.rar", ".tar" to "application/x-tar", ".gz" to "application/gzip",
    ".bz2" to "application/x-bzip2", ".xz" to "application/x-xz", ".zst" to "application/zstd",
    ".tgz" to "application/gzip", ".tbz2" to "application/x-bzip2", ".txz" to "application/x-xz"
)

private val archiveMimeAliases = listOf(
    listOf("application/zip", "application/x-zip-compressed"),
    listOf("application/vnd.rar", "application/x-rar-compressed"),
    listOf("application/gzip", "application/x-gzip")
)

internal fun archiveMimeTypes(name: String?, type: String?): List<String> {
    val filename = name.orEmpty().lowercase(Locale.ROOT)
    val reported = type?.lowercase(Locale.ROOT)?.takeIf { mime ->
        mime in archiveTypes.values || archiveMimeAliases.any { mime in it }
    }
    val detected = archiveTypes.entries.firstOrNull { (extension, _) -> filename.endsWith(extension) }?.value
    val candidates = listOfNotNull(reported, detected)
    return (candidates + candidates.flatMap { mime -> archiveMimeAliases.firstOrNull { mime in it }.orEmpty() }).distinct()
}

internal suspend fun openArchive(context: Context, uri: Uri): String? {
    if (uri.scheme != "content") return "Choose an archive from Android’s file picker."
    val mimeTypes = withContext(Dispatchers.IO) {
        val resolver = context.contentResolver
        try {
            val name = resolver.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)?.use { cursor ->
                if (cursor.moveToFirst()) cursor.getString(0) else null
            }
            archiveMimeTypes(name, resolver.getType(uri))
        } catch (_: RuntimeException) {
            null
        }
    } ?: return "Could not read the selected document."
    if (mimeTypes.isEmpty()) return "Choose an archive such as ZIP, 7z, RAR, or TAR."

    for (packageName in ZARCHIVER_PACKAGES) {
        for (mimeType in mimeTypes) {
            val intent = Intent(Intent.ACTION_VIEW).apply {
                setPackage(packageName)
                setDataAndType(uri, mimeType)
                addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                clipData = ClipData.newRawUri("Selected archive", uri)
            }
            if (context.tryOpen(intent)) return null
        }
    }
    return "ZArchiver could not open this archive from SHAMBO. Open ZArchiver to browse for it."
}

internal fun Context.appLaunchIntent(packages: List<String>): Intent? =
    packages.firstNotNullOfOrNull { packageManager.getLaunchIntentForPackage(it) }

internal fun Context.tryOpen(intent: Intent): Boolean = try {
    startActivity(intent)
    true
} catch (_: ActivityNotFoundException) {
    false
} catch (_: SecurityException) {
    false
} catch (_: IllegalArgumentException) {
    false
}
