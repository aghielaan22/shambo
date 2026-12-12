package com.aghielaan22.shambo.launcher

import android.content.Intent
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.hasClickAction
import androidx.compose.ui.test.hasText
import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.lifecycle.ViewModelProvider
import androidx.test.ext.junit.runners.AndroidJUnit4
import com.aghielaan22.shambo.MainActivity
import com.aghielaan22.shambo.widgets.HomeWidget
import com.aghielaan22.shambo.widgets.WidgetLayoutStore
import com.aghielaan22.shambo.widgets.WidgetPlacement
import java.time.LocalDate
import java.util.UUID
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class ControlDeckDeviceTest {
    @get:Rule val compose = createAndroidComposeRule<MainActivity>()

    @Test
    fun appDrawerBackReturnsToHome() {
        compose.onNode(hasText("Apps") and SemanticsMatcher.keyIsDefined(SemanticsProperties.Selected)).performClick()
        compose.onNodeWithText("App drawer").assertIsDisplayed()
        compose.activityRule.scenario.onActivity { it.onBackPressedDispatcher.onBackPressed() }
        compose.onNodeWithText("Edit Home").assertIsDisplayed()
    }

    @Test
    fun backClearsAppSearchBeforeGoingHome() {
        compose.onNode(hasText("Apps") and SemanticsMatcher.keyIsDefined(SemanticsProperties.Selected)).performClick()
        compose.activityRule.scenario.onActivity { activity ->
            ViewModelProvider(activity)[LauncherViewModel::class.java].searchApps("test query")
        }
        compose.activityRule.scenario.onActivity { activity ->
            activity.onBackPressedDispatcher.onBackPressed()
            assertEquals("", ViewModelProvider(activity)[LauncherViewModel::class.java].appSearchQuery)
        }
        compose.onNodeWithText("App drawer").assertIsDisplayed()
        compose.activityRule.scenario.onActivity { it.onBackPressedDispatcher.onBackPressed() }
        compose.onNodeWithText("Edit Home").assertIsDisplayed()
    }

    @Test
    fun homeIntentDismissesTheCommandPalette() {
        compose.onNode(hasText("Search", substring = true) and hasClickAction()).performClick()
        compose.onNodeWithText("Command palette").assertIsDisplayed()
        compose.activityRule.scenario.onActivity { activity ->
            activity.startActivity(Intent(activity, MainActivity::class.java).apply {
                action = Intent.ACTION_MAIN
                addCategory(Intent.CATEGORY_HOME)
            })
        }
        compose.waitUntil(5_000) {
            compose.onAllNodes(hasText("Command palette")).fetchSemanticsNodes().isEmpty()
        }
        compose.onNodeWithText("Edit Home").assertIsDisplayed()
    }

    @Test
    fun aHomeCardMovesToTheDeckAndCanReturnToHome() {
        val widget = HomeWidget.Event("event-${UUID.randomUUID()}", "", "Deck test countdown", LocalDate.now().plusDays(2), null, "")
        try {
            compose.activityRule.scenario.onActivity { activity ->
                assertTrue(ViewModelProvider(activity)[LauncherViewModel::class.java].pinHomeWidget(widget))
            }
            compose.onNodeWithText("Edit Home").performClick()
            val placement = compose.onNodeWithContentDescription("Place ${widget.title}")
            placement.performScrollTo().performClick()
            compose.onNodeWithText("Control Deck").performClick()
            compose.onNodeWithText(widget.title).assertDoesNotExist()
            compose.onNodeWithText("Done").performClick()
            compose.onNodeWithText("Deck").performClick()
            compose.onNodeWithText(widget.title).performScrollTo().assertIsDisplayed()
            compose.onNodeWithText("Edit widgets").performScrollTo().performClick()
            placement.performScrollTo().performClick()
            compose.onNodeWithText("Every workspace").performClick()
            compose.activityRule.scenario.onActivity { activity ->
                assertEquals(WidgetPlacement.Home, WidgetLayoutStore(activity).read().placement(widget.key))
            }
            compose.onNodeWithText("Done").performClick()
            compose.onNodeWithText("Close").performClick()
            compose.onNodeWithText(widget.title).performScrollTo().assertIsDisplayed()
        } finally {
            compose.activityRule.scenario.onActivity { activity ->
                ViewModelProvider(activity)[LauncherViewModel::class.java].homeWidgets.remove(widget)
            }
        }
    }
}
