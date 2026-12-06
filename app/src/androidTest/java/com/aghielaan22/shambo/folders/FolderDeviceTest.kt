package com.aghielaan22.shambo.folders

import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.hasText
import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
import androidx.compose.ui.test.performTextInput
import androidx.lifecycle.ViewModelProvider
import androidx.test.ext.junit.runners.AndroidJUnit4
import com.aghielaan22.shambo.MainActivity
import com.aghielaan22.shambo.apps.PublishedShortcut
import com.aghielaan22.shambo.launcher.LauncherViewModel
import java.util.UUID
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class FolderDeviceTest {
    @get:Rule val compose = createAndroidComposeRule<MainActivity>()

    @Test
    fun aFolderCreatedInTheDrawerAppearsOnHomeAndIsWrittenToStorage() {
        val title = "Folder ${UUID.randomUUID().toString().take(8)}"
        try {
            compose.onNode(hasText("Apps") and SemanticsMatcher.keyIsDefined(SemanticsProperties.Selected)).performClick()
            compose.onNodeWithText("Folders").performClick()
            compose.onNodeWithText("New folder").performClick()
            compose.onNodeWithText("Folder name").performTextInput(title)
            compose.onNodeWithText("Save").performClick()
            compose.onNodeWithText("Close").performClick()
            compose.onNode(hasText("Home") and SemanticsMatcher.keyIsDefined(SemanticsProperties.Selected)).performClick()
            compose.onNodeWithText(title).performScrollTo().assertIsDisplayed()
            compose.activityRule.scenario.onActivity { activity ->
                assertEquals(title, FolderController(activity).folders.single { it.name == title }.name)
            }
        } finally {
            compose.activityRule.scenario.onActivity { activity ->
                val controller = ViewModelProvider(activity)[LauncherViewModel::class.java].appFolders
                controller.folders.firstOrNull { it.name == title }?.let { controller.remove(it.id) }
            }
        }
    }

    @Test
    fun folderCodecKeepsAppComponentsAndPublishedShortcutIdsInOrder() {
        val entries = listOf(
            FolderEntry.App("example/example.Main", "Mail"),
            FolderEntry.Shortcut(PublishedShortcut("example", "new-message", "New message"))
        )
        val folders = listOf(AppFolder("work", "Work", entries))
        assertEquals(folders, FolderJson.decode(FolderJson.encode(folders)))
    }
}
