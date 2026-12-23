package com.aghielaan22.shambo.backup

import java.time.ZoneId
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class BackupFormatTest {
    @Test
    fun recognizesEveryEntryKindSaved() {
        assertEquals(BackupEntry.Manifest, classifyEntry("manifest.json"))
        assertEquals(BackupEntry.Preferences("home_dock"), classifyEntry("prefs/home_dock.json"))
        assertEquals(BackupEntry.DataFile("money.json"), classifyEntry("files/money.json"))
        assertEquals(BackupEntry.Photo("3f2a-9b"), classifyEntry("photos/3f2a-9b.jpg"))
        assertEquals(BackupEntry.UnlockPet, classifyEntry(BACKUP_UNLOCK_PET))
    }

    @Test
    fun everyKnownPreferenceAndFileRoundTripsThroughItsEntryName() {
        BACKUP_PREFERENCES.forEach {
            assertEquals(BackupEntry.Preferences(it), classifyEntry("prefs/$it.json"))
        }
        BACKUP_FILES.keys.forEach {
            assertEquals(BackupEntry.DataFile(it), classifyEntry("files/$it"))
        }
    }

    @Test
    fun ignoresUnknownEntries() {
        assertNull(classifyEntry("prefs/some_other_app.json"))
        assertNull(classifyEntry("files/secret.txt"))
        assertNull(classifyEntry("readme.txt"))
        assertNull(classifyEntry("photos/"))
    }

    @Test
    fun rejectsUnsafeEntryNames() {
        assertFalse(isSafeEntryName("../manifest.json"))
        assertFalse(isSafeEntryName("photos/../../evil.jpg"))
        assertFalse(isSafeEntryName("/manifest.json"))
        assertFalse(isSafeEntryName("photos\\evil.jpg"))
        assertFalse(isSafeEntryName(""))
        assertTrue(isSafeEntryName("photos/ok.jpg"))
        assertNull(classifyEntry("photos/../evil.jpg"))
    }

    @Test
    fun namesBackupsByLocalDateAndTime() {
        val name = backupFileName(1_765_100_100_000L, ZoneId.of("UTC"))
        assertEquals("shambo-backup-20251207-0935.zip", name)
    }
}
