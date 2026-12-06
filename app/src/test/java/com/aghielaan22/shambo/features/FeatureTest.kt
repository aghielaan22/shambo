package com.aghielaan22.shambo.features

import com.aghielaan22.shambo.apps.AppCatalog
import com.aghielaan22.shambo.console.TerminalCommandEngine
import com.aghielaan22.shambo.console.TerminalCommandResult
import com.aghielaan22.shambo.launcher.ThemeProfile
import com.aghielaan22.shambo.launcher.thumbTarget
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class FeatureTest {
    private fun execute(input: String) =
        TerminalCommandEngine.execute(input, AppCatalog.Loading, ThemeProfile.GREEN, emptyList())

    @Test
    fun bigBrotherCommandsOpenTheNewCaptureModes() {
        assertEquals(TerminalCommandResult.Feature(FeatureRequest.BigBrother()), execute("big brother"))
        assertEquals(TerminalCommandResult.Feature(FeatureRequest.BigBrother("scan")), execute("Big Brother SCAN"))
        assertEquals(TerminalCommandResult.Feature(FeatureRequest.BigBrother("library", "FYP expenses")),
            execute("BIG   BROTHER find FYP expenses"))
        assertEquals(listOf("big brother"), TerminalCommandEngine.suggestions("big br", AppCatalog.Loading))
        assertEquals(listOf("big brother scan"), TerminalCommandEngine.suggestions("big brother sc", AppCatalog.Loading))
    }

    @Test
    fun recipesSupportPreviewAndDirectRun() {
        assertEquals(TerminalCommandResult.Feature(FeatureRequest.Recipes("Study session")), execute("recipe Study session"))
        assertEquals(TerminalCommandResult.Feature(FeatureRequest.Recipes("Study session", run = true)),
            execute("run Study session"))
        assertFalse(TerminalCommandEngine.canRun("run"))
    }

    @Test
    fun focusDurationIsValidated() {
        assertEquals(TerminalCommandResult.Feature(FeatureRequest.Focus(25)), execute("focus"))
        assertEquals(TerminalCommandResult.Feature(FeatureRequest.Focus(60)), execute("focus 60"))
        assertFalse(TerminalCommandEngine.canRun("focus -2"))
        assertFalse(TerminalCommandEngine.canRun("focus 181"))
    }

    @Test
    fun resumePreservesTheWorkspaceName() {
        assertEquals(TerminalCommandResult.Feature(FeatureRequest.Workspaces("FYP project", resume = true)),
            execute("resume FYP project"))
    }

    @Test
    fun capturesAreSearchableByChosenCategoryAndRecognizedText() {
        val item = SavedItem(kind = ItemKind.PHOTO, title = "Photo", category = "FYP expenses", body = "RM 12.00")
        assertTrue(item.matches("fyp expenses"))
        assertTrue(item.matches("rm 12"))
        assertFalse(item.matches("whiteboard"))
    }

    @Test
    fun thumbTargetsStayInBounds() {
        assertEquals(0, thumbTarget(-5f, 240, 4))
        assertEquals(2, thumbTarget(149f, 240, 4))
        assertEquals(3, thumbTarget(260f, 240, 4))
        assertEquals(-1, thumbTarget(0f, 0, 4))
    }
}
