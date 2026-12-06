package com.aghielaan22.shambo.widgets

import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
import androidx.lifecycle.ViewModelProvider
import androidx.test.ext.junit.runners.AndroidJUnit4
import com.aghielaan22.shambo.MainActivity
import com.aghielaan22.shambo.launcher.LauncherViewModel
import java.time.LocalDate
import java.time.LocalTime
import java.util.UUID
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class HomeWidgetDeviceTest {
    @get:Rule val compose = createAndroidComposeRule<MainActivity>()

    @Test
    fun opensWidgetPickerFromEditHome() {
        compose.onNodeWithText("Edit Home").performClick()
        compose.onNodeWithText("Add widget").performClick()
        compose.onNodeWithText("Search installed widgets").assertIsDisplayed()
        compose.onNodeWithText("Close").performClick()
        compose.onNodeWithText("Done").performClick()
    }

    @Test
    fun pinnedCountdownAppearsOnHomeAndSurvivesActivityRecreation() {
        val title = "Test countdown ${UUID.randomUUID()}"
        val widget = HomeWidget.Event("event-${UUID.randomUUID()}", "", title, LocalDate.now().plusDays(2), null, "")
        try {
            compose.activityRule.scenario.onActivity { activity ->
                assertTrue(ViewModelProvider(activity)[LauncherViewModel::class.java].pinHomeWidget(widget))
                assertTrue(WidgetLayoutStore(activity).read().widgets.contains(widget))
            }
            compose.activityRule.scenario.recreate()
            compose.onNodeWithText(title).performScrollTo().assertIsDisplayed()
            compose.onNodeWithText("Edit Home").performClick()
            compose.onNodeWithText("Card size").performScrollTo().performClick()
            compose.onNodeWithText("Compact").performClick()
            compose.activityRule.scenario.onActivity { activity ->
                assertEquals(CardSize.COMPACT, WidgetLayoutStore(activity).read().cardSizes[widget.key])
            }
        } finally {
            compose.activityRule.scenario.onActivity { activity ->
                ViewModelProvider(activity)[LauncherViewModel::class.java].homeWidgets.remove(widget)
            }
        }
    }

    @Test
    fun layoutCodecKeepsProviderIdentityOrderSizeAndPendingSetup() {
        val native = HomeWidget.Android(16, "example/.MusicWidget", 10, "Music", 172, 210)
        val event = HomeWidget.Event("event-demo", "photo", "Talk", LocalDate.of(2028, 12, 1), LocalTime.NOON, "Hall A")
        val original = WidgetLayout(
            listOf(event, native, HomeWidget.Reminder("note")),
            PendingWidget(native.copy(id = 17), WidgetSetup.BIND),
            mapOf(event.key to CardSize.MEDIUM),
            mapOf(native.key to WidgetPlacement.Deck, event.key to WidgetPlacement.Workspace("study"))
        )
        assertEquals(original, WidgetLayoutJson.decode(WidgetLayoutJson.encode(original)))
        val legacy = """{"widgets":[{"type":"reminder","item":"note"}]}"""
        assertEquals(listOf(HomeWidget.Reminder("note")), WidgetLayoutJson.decode(legacy).visible(false, null, null))
    }

    @Test
    fun stackCodecPreservesBuiltInCardsAndExistingAndroidWidgetBindings() {
        val native = HomeWidget.Android(16, "example/.MusicWidget", 10, "Music", 172, 210)
        val card = HomeWidget.AppCard("label", AppCardKind.LABEL)
        val layout = WidgetLayout(listOf(native, card)).stack(card.key, "study").stack(native.key, "study")
        assertEquals(layout, WidgetLayoutJson.decode(WidgetLayoutJson.encode(layout)))
    }
}
