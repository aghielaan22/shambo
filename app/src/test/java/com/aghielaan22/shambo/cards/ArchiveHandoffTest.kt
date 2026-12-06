package com.aghielaan22.shambo.cards

import org.junit.Assert.assertEquals
import org.junit.Test

class ArchiveHandoffTest {
    @Test
    fun detectsZipAndRarEvenWithGenericProviderMimeTypes() {
        assertEquals(listOf("application/zip", "application/x-zip-compressed"), archiveMimeTypes("Photos.ZIP", "application/octet-stream"))
        assertEquals(listOf("application/x-rar-compressed", "application/vnd.rar"), archiveMimeTypes(null, "application/x-rar-compressed"))
        assertEquals(listOf("application/gzip", "application/x-gzip"), archiveMimeTypes("logs.tar.gz", null))
    }

    @Test
    fun ignoresDocumentsThatDoNotIdentifyAnArchive() {
        assertEquals(emptyList<String>(), archiveMimeTypes("archive.zip.pdf", "application/pdf"))
        assertEquals(emptyList<String>(), archiveMimeTypes(null, "application/octet-stream"))
    }
}
