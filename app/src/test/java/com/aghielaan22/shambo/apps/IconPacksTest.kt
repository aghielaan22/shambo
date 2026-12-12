package com.aghielaan22.shambo.apps

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertNull
import org.junit.Test

class IconPacksTest {
    @Test
    fun normalizesComponentInfoEntries() {
        assertEquals(
            "com.example.app/com.example.app.Main",
            normalizeComponent("ComponentInfo{com.example.app/com.example.app.Main}")
        )
    }

    @Test
    fun expandsRelativeActivityNames() {
        assertEquals("com.example.app/com.example.app.Main", normalizeComponent("com.example.app/.Main"))
    }

    @Test
    fun ignoresEntriesWithoutAComponent() {
        assertNull(normalizeComponent(":CALENDAR"))
        assertNull(normalizeComponent("ComponentInfo{}"))
        assertNull(normalizeComponent("ComponentInfo{com.example.app/}"))
    }

    @Test
    fun cacheKeyChangesOnlyWhenIconsWould() {
        val system = IconSettings(IconStyle.SYSTEM, pack = "com.froxot.cuscon")
        assertEquals(system.cacheKey, IconSettings(IconStyle.SYSTEM, pack = "other").cacheKey)
        val packed = IconSettings(IconStyle.PACK, pack = "com.froxot.cuscon")
        assertNotEquals(packed.cacheKey, IconSettings(IconStyle.PACK, pack = "other").cacheKey)
        assertNotEquals(system.cacheKey, packed.cacheKey)
    }

    @Test
    fun styleCyclesAndUnknownNamesFallBackToSystem() {
        assertEquals(IconStyle.THEMED, IconStyle.SYSTEM.next())
        assertEquals(IconStyle.SYSTEM, IconStyle.PACK.next())
        assertEquals(IconStyle.SYSTEM, IconStyle.fromName("GONE"))
    }
}
