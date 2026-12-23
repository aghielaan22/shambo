package com.aghielaan22.shambo.backup

import java.time.Instant
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import java.util.Locale

internal const val BACKUP_FORMAT = 1
internal const val BACKUP_MANIFEST = "manifest.json"
internal const val BACKUP_UNLOCK_PET = "files/unlock_pet.json"

/**
 * Preference files saved in a backup. Keep in sync with the stores that own them:
 * AppearanceStore, FolderController, DockFavoritesStore, Gestures, IconPreferences and LabelWidgetPrefs.
 */
internal val BACKUP_PREFERENCES = listOf(
    "shambo_preferences",
    "launcher_folders",
    "home_dock",
    "shambo_gestures",
    "shambo_icons",
    "shambo_label_widget"
)

/**
 * Data files saved as-is, from archive name to the path inside noBackupFilesDir. Keep in sync with
 * MoneyStore, WidgetLayoutStore, WorkspaceStore, AppearanceStore and CustomFontStore.
 */
internal val BACKUP_FILES = mapOf(
    "money.json" to "shambo_money_v1.json",
    "widgets.json" to "home_widgets_v1.json",
    "workspaces.json" to "shambo/workspaces.json",
    "wallpaper.jpg" to "shambo_backdrop.jpg",
    "typeface.bin" to "shambo_typeface"
)

internal sealed interface BackupEntry {
    data object Manifest : BackupEntry
    data class Preferences(val name: String) : BackupEntry
    data class DataFile(val archiveName: String) : BackupEntry
    data class Photo(val id: String) : BackupEntry
    data object UnlockPet : BackupEntry
}

internal fun isSafeEntryName(name: String): Boolean =
    name.isNotEmpty() && !name.startsWith("/") && '\\' !in name &&
        name.split('/').none { it.isEmpty() || it == ".." || it == "." }

/** Maps an archive entry name to something SHAMBO knows how to restore. Anything else is ignored. */
internal fun classifyEntry(name: String): BackupEntry? {
    if (!isSafeEntryName(name)) return null
    if (name == BACKUP_MANIFEST) return BackupEntry.Manifest
    if (name == BACKUP_UNLOCK_PET) return BackupEntry.UnlockPet
    if (name.startsWith("prefs/") && name.endsWith(".json")) {
        val preferences = name.removePrefix("prefs/").removeSuffix(".json")
        return if (preferences in BACKUP_PREFERENCES) BackupEntry.Preferences(preferences) else null
    }
    if (name.startsWith("files/")) {
        val file = name.removePrefix("files/")
        return if (file in BACKUP_FILES) BackupEntry.DataFile(file) else null
    }
    if (name.startsWith("photos/") && name.endsWith(".jpg")) {
        val id = name.removePrefix("photos/").removeSuffix(".jpg")
        return if (id.isNotEmpty() && id.length <= 128 && '/' !in id) BackupEntry.Photo(id) else null
    }
    return null
}

internal fun backupFileName(epochMillis: Long, zone: ZoneId = ZoneId.systemDefault()): String =
    "shambo-backup-" +
        DateTimeFormatter.ofPattern("yyyyMMdd-HHmm", Locale.ROOT).withZone(zone)
            .format(Instant.ofEpochMilli(epochMillis)) + ".zip"
