package com.aghielaan22.shambo.widgets

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.test.ext.junit.runners.AndroidJUnit4
import com.aghielaan22.shambo.appearance.Appearance
import com.aghielaan22.shambo.appearance.colors
import com.aghielaan22.shambo.features.Workspace
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class WorkspaceStackDeviceTest {
    @get:Rule val compose = createComposeRule()

    @Test
    fun stackShowsOneCardAndChangesItWithAccessibleControls() {
        val entries = listOf(
            HomeWidget.AppCard("music", AppCardKind.LABEL),
            HomeWidget.AppCard("archive", AppCardKind.ZARCHIVER)
        )
        compose.setContent {
            MaterialTheme {
                WorkspaceWidgetStack(Workspace("study", "Study"), entries, false, Appearance().colors()) { entry, _ ->
                    Text((entry as HomeWidget.AppCard).app.title)
                }
            }
        }
        compose.onNodeWithText(AppCardKind.LABEL.title).assertIsDisplayed()
        compose.onNodeWithText(AppCardKind.ZARCHIVER.title).assertDoesNotExist()
        compose.onNodeWithContentDescription("Next card in stack").performClick()
        compose.onNodeWithText(AppCardKind.LABEL.title).assertDoesNotExist()
        compose.onNodeWithText(AppCardKind.ZARCHIVER.title).assertIsDisplayed()
        compose.onNodeWithContentDescription("Previous card in stack").performClick()
        compose.onNodeWithText(AppCardKind.LABEL.title).assertIsDisplayed()
    }
}
