package com.aghielaan22.shambo.palette

import com.aghielaan22.shambo.apps.AppCatalog
import com.aghielaan22.shambo.apps.LauncherApp
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class PaletteSearchTest {
    private val camera = LauncherApp("Camera", "com.example.camera", "CameraActivity")
    private val cameraTools = LauncherApp("Camera Tools", "com.example.tools", "ToolsActivity")
    private val scanner = LauncherApp("Document Camera", "com.example.scanner", "ScannerActivity")
    private val catalog = AppCatalog.Ready(listOf(scanner, cameraTools, camera))

    @Test
    fun ranksLabelMatchesAndDoesNotSubmitAmbiguousPartialInput() {
        val partial = PaletteSearch.find("cam", catalog)
        assertEquals(listOf(cameraTools, camera, scanner), partial.apps)
        assertNull(partial.submit)

        val exact = PaletteSearch.find("Camera", catalog)
        assertEquals(camera, exact.apps.first())
        assertEquals(PaletteAction.App(camera), exact.submit)
    }

    @Test
    fun fullComponentTargetsOneOfTwoAppsWithTheSameLabel() {
        val otherCamera = camera.copy(packageName = "com.other.camera")
        val duplicates = AppCatalog.Ready(listOf(camera, otherCamera))

        assertNull(PaletteSearch.find("Camera", duplicates).submit)
        assertEquals(PaletteAction.App(otherCamera), PaletteSearch.find(otherCamera.component, duplicates).submit)
    }

    @Test
    fun compactQueriesMatchLabelsWithPunctuationSpacesAndAccents() {
        val touchNGo = LauncherApp("Touch ’n Go eWallet", "com.example.wallet", "WalletActivity")
        val cafe = LauncherApp("Café Finder", "com.example.food", "FoodActivity")
        val apps = AppCatalog.Ready(listOf(touchNGo, cafe))

        assertEquals(PaletteAction.App(touchNGo), PaletteSearch.find("touchngo", apps).submit)
        assertEquals(PaletteAction.App(cafe), PaletteSearch.find("cafe finder", apps).submit)
        assertTrue(PaletteSearch.find("---", apps).apps.isEmpty())
    }

    @Test
    fun normalizedMatchesKeepExactLabelsFirstAndRequireAChoiceWhenAmbiguous() {
        val accented = LauncherApp("Café", "com.example.food", "FoodActivity")
        val literal = LauncherApp("Cafe", "com.example.other", "OtherActivity")
        val exact = PaletteSearch.find("Cafe", AppCatalog.Ready(listOf(accented, literal)))

        assertEquals(listOf(literal, accented), exact.apps)
        assertEquals(PaletteAction.App(literal), exact.submit)

        val ambiguous = PaletteSearch.find("ca-fe", AppCatalog.Ready(listOf(accented, literal)))
        assertEquals(listOf(accented, literal), ambiguous.apps)
        assertNull(ambiguous.submit)
    }

    @Test
    fun incompleteCommandFillsFieldAndOpenWithArgumentOffersAppRows() {
        val completion = PaletteSearch.find("op", catalog)
        assertEquals(PaletteAction.Complete("open "), completion.commands.single().action)
        assertNull(PaletteSearch.find("open ", catalog).submit)

        val open = PaletteSearch.find("open cam", catalog)
        assertEquals(listOf(cameraTools, camera, scanner), open.apps)
        assertTrue(open.commands.isEmpty())
        assertEquals(PaletteAction.Command("open cam"), open.submit)
    }

    @Test
    fun themeSuggestionsAndExplicitCommandsUseTheExistingCommandForm() {
        val theme = PaletteSearch.find("THEmE cy", catalog)
        assertEquals(listOf(PaletteAction.Command("theme cyan")), theme.commands.map { it.action })
        assertEquals(PaletteAction.Command("theme cyan"), theme.submit)
        assertEquals(
            PaletteAction.Command("theme RETRO AMBER"),
            PaletteSearch.find("  theme RETRO AMBER ", catalog).submit
        )
    }

    @Test
    fun appNamesCanStartWithACommandThatDoesNotTakeArguments() {
        val widget = LauncherApp("Battery Widget", "com.example.widget", "WidgetActivity")
        val apps = AppCatalog.Ready(listOf(widget))
        assertEquals(PaletteAction.App(widget), PaletteSearch.find("battery widget", apps).submit)
        assertEquals(PaletteAction.Command("battery"), PaletteSearch.find("battery", apps).submit)
    }

    @Test
    fun emptyInputShowsQuickCommandsWhileKeepingTheKeyboardActionDisabled() {
        val results = PaletteSearch.find(" ", AppCatalog.Loading)
        assertEquals(listOf("apps", "system", "battery", "help", "features"), results.commands.map { it.text })
        assertTrue(results.apps.isEmpty())
        assertFalse(results.searchesApps)
        assertNull(results.submit)
    }

    @Test
    fun failedCatalogStillAllowsBuiltInCommands() {
        val app = PaletteSearch.find("camera", AppCatalog.Failed)
        assertTrue(app.searchesApps)
        assertNull(app.submit)

        val command = PaletteSearch.find("system", AppCatalog.Failed)
        assertFalse(command.searchesApps)
        assertEquals(PaletteAction.Command("system"), command.submit)
    }
}
