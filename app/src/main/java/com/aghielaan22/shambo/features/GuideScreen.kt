package com.aghielaan22.shambo.features

import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import com.aghielaan22.shambo.ui.components.TerminalCard
import com.aghielaan22.shambo.ui.theme.TerminalPalette

private data class GuideEntry(val title: String, val detail: String, val command: String? = null)

@Composable
internal fun GuideScreen(parent: FeaturePage?, palette: TerminalPalette, runCommand: (String) -> Unit) {
    val bigBrother = GuideEntry("Big Brother", "Photo saves captures and reads their text. Open a capture with recognized text and tap Handoff to act on it. Scan reads QR codes and barcodes from a photo you take or choose. Library finds captures by category, tags, and text.", "big brother library")
    val workspaces = GuideEntry("Workspaces", "Group notes, links, captures, and actions for one project. Set a next item and Resume it from Home.", "workspace")
    val recipes = GuideEntry("Recipes", "Save a routine that switches workspaces, sets the next action, or starts a focus timer. Type run followed by the recipe name.", "recipe")
    val briefing = GuideEntry("Briefing", "See due reminders and the focus timer. Pick which apps can appear here after granting notification access.", "brief")
    val money = GuideEntry("Money", "Track income and expenses in RM, set overall and category limits for each month, and review spending. From a Big Brother photo, open Handoff and choose Log receipt in Money.", "money")
    val tools = GuideEntry("Tools", "Open Money, split an RM total, or use the calculator for basic arithmetic.", "tools")
    val unlockPet = GuideEntry(
        "Unlock Pet",
        "Track daily phone unlocks and 30-minute screen-off breaks using Usage Access. Runs offline with no Accessibility Service.",
        "pet"
    )
    val contextual = when (parent) {
        is FeaturePage.BigBrother -> bigBrother
        is FeaturePage.Workspaces -> workspaces
        is FeaturePage.Recipes -> recipes
        FeaturePage.Brief -> briefing
        is FeaturePage.Money -> money
        is FeaturePage.Calculator, is FeaturePage.SplitBill, FeaturePage.Tools -> tools
        else -> null
    }
    val guide = listOf(
        bigBrother, workspaces, recipes, briefing,
        GuideEntry("Features", "Tap Features beside Apps for Big Brother, Split bill, Money, Workspaces, and other SHAMBO tools.", "features"),
        GuideEntry("Pins", "Long-press an app or runnable command in the palette to pin it. Tap Unpin beside its row on Home to remove the shortcut."),
        GuideEntry("Command palette", "Tap > to find apps, saved items, or commands. Hold > and slide to use the thumb menu."),
        GuideEntry("Handoff", "Share a link or selected text to SHAMBO, or open Handoff from a Big Brother photo. Review detected details before opening Calendar or Maps. For a reminder, choose a source line and a due date. Saved photo reminders link back to the capture."),
        GuideEntry("Appearance", "Choose a backdrop, tune glass and reflections, set the clock and fonts, and arrange Home. Changes are saved as you make them.", "appearance"),
        GuideEntry("Widgets", "Tap Edit Home or hold an empty area on Home to add widgets. In edit mode, move widgets up or down, resize supported widgets, or remove them. In Big Brother Handoff, pin a countdown or save a reminder with Also pin to Home.", "home"),
        GuideEntry("Control Deck", "Tap Deck or swipe down from the launcher header. Open Android controls, switch workspaces, and use live widgets. In Edit Home, use Place widget to move one to Control Deck or to a workspace.", "deck"),
        GuideEntry("Folders and app shortcuts", "Tap Folders in the app drawer or Manage folders in Edit Home. Hold an app to add it to a folder or launch one of its published shortcuts. Android app shortcuts are available when SHAMBO is your default Home app.", "apps"),
        GuideEntry("App cards and workspace stacks", "Open Edit Home → Add widget to find LAbel and ZArchiver cards. With a workspace active, add a card to its stack or use Add to stack on an existing widget. The arrows switch cards while leaving widget controls available.", "home"),
        money, tools,
        GuideEntry("Launcher settings", "Choose your default Home app or open Appearance and the Home screen.", "settings")
    )
    val entries = listOfNotNull(contextual) + guide.filterNot { it == contextual }
    entries.forEach { entry ->
        TerminalCard(entry.title, palette) {
            Text(entry.detail)
            entry.command?.let { command ->
                OutlinedButton(onClick = { runCommand(command) }) { Text("Open ${entry.title}") }
            }
        }
    }
}
