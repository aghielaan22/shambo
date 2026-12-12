package com.aghielaan22.shambo.apps

import com.aghielaan22.shambo.cards.LABEL_PACKAGE
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class SavedAppComponentTest {
    private val labelApp = LauncherApp("LAbel", LABEL_PACKAGE, "$LABEL_PACKAGE.ModernEntry")

    @Test
    fun oldLabelShortcutResolvesToTheOnlyNewEntry() {
        assertEquals(labelApp, listOf(labelApp).resolveSavedComponent("$LABEL_PACKAGE/$LABEL_PACKAGE.MainActivity"))
        assertNull(listOf(labelApp).resolveSavedComponent("com.example/com.example.MainActivity"))
    }

    @Test
    fun ambiguousReplacementDoesNotLaunchAnArbitraryEntry() {
        val second = labelApp.copy(activityName = "$LABEL_PACKAGE.OtherEntry")
        val installed = listOf(labelApp, second)
        assertNull(installed.resolveSavedComponent("$LABEL_PACKAGE/$LABEL_PACKAGE.MainActivity"))
        assertEquals(second, installed.resolveSavedComponent(second.component))
    }
}
