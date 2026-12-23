package com.aghielaan22.shambo.features

import android.content.Context
import android.net.Uri
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.core.net.toUri
import com.aghielaan22.shambo.bigbrother.CaptureImages
import com.aghielaan22.shambo.bigbrother.CaptureMode
import com.aghielaan22.shambo.money.MoneyStore
import com.aghielaan22.shambo.money.receiptDraft
import java.io.File
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.NonCancellable
import kotlinx.coroutines.withContext
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.launch

internal sealed interface FeaturePage {
    data class BigBrother(
        val section: String = "",
        val query: String = "",
        val scanResults: List<String> = emptyList()
    ) : FeaturePage
    data class Workspaces(val query: String = "") : FeaturePage
    data class Recipes(val query: String = "") : FeaturePage
    data class Find(val query: String) : FeaturePage
    data class Item(val id: String, val parent: FeaturePage?) : FeaturePage
    data class Guide(val parent: FeaturePage? = null) : FeaturePage
    data object Brief : FeaturePage
    data class Money(val receiptId: String? = null, val parent: FeaturePage? = null, val month: String? = null) : FeaturePage
    data class SplitBill(val parent: FeaturePage? = null) : FeaturePage
    data class Calculator(val parent: FeaturePage? = null) : FeaturePage
    data object Tools : FeaturePage
    data object Settings : FeaturePage
    data class Pet(val parent: FeaturePage? = null) : FeaturePage
}

internal class FeatureController(private val context: Context, private val scope: CoroutineScope) {
    val store = WorkspaceStore.get(context)
    val money = MoneyStore.get(context)
    val data = store.data
    val captureImages = CaptureImages(context.contentResolver)
    var page by mutableStateOf<FeaturePage?>(null)
        private set
    var editor by mutableStateOf(false)
        private set
    var message by mutableStateOf<String?>(null)
        private set
    var capturing by mutableStateOf(false)
        private set
    private val readingPhotoIds = mutableStateListOf<String>()

    fun isReadingPhoto(id: String): Boolean = id in readingPhotoIds

    init {
        perform { store.load() }
    }

    fun show(value: FeaturePage) {
        message = null
        editor = false
        page = value
    }

    fun back() {
        val current = page
        when {
            editor -> editor = false
            current is FeaturePage.Item -> current.parent?.let(::show) ?: showLauncher()
            current is FeaturePage.Money -> current.parent?.let(::show) ?: showLauncher()
            current is FeaturePage.SplitBill -> current.parent?.let(::show) ?: showLauncher()
            current is FeaturePage.Calculator -> current.parent?.let(::show) ?: showLauncher()
            current is FeaturePage.Guide && current.parent != null -> show(current.parent)
            else -> {
                message = null
                page = null
            }
        }
    }

    fun showLauncher() {
        editor = false
        page = null
        message = null
    }

    fun edit() { editor = true }
    fun notice(value: String) { message = value }
    fun clearNotice() { message = null }

    fun openItem(id: String) = show(FeaturePage.Item(id, page ?: FeaturePage.Find("")))
    fun openHomeItem(id: String) = show(FeaturePage.Item(id, null))

    fun handle(request: FeatureRequest) {
        when (request) {
            is FeatureRequest.BigBrother -> show(FeaturePage.BigBrother(request.section, request.query))
            is FeatureRequest.Workspaces -> {
                show(FeaturePage.Workspaces(request.name))
                if (request.resume) perform {
                    val snapshot = store.load()
                    val target = if (request.name.isBlank()) snapshot.active ?: snapshot.spaces.firstOrNull() else
                        snapshot.spaces.firstOrNull { it.name.equals(request.name, true) }
                    if (target == null) {
                        notice("Choose or create a workspace to resume.")
                    } else {
                        activate(target.id)
                    }
                }
            }
            is FeatureRequest.Recipes -> {
                show(FeaturePage.Recipes(request.name))
                if (request.run) perform {
                    val recipe = store.load().recipes.firstOrNull { it.name.equals(request.name, true) }
                    if (recipe != null) executeRecipe(recipe) else notice("No recipe named ${request.name}.")
                }
            }
            is FeatureRequest.Focus -> {
                show(FeaturePage.Brief)
                startTimer(request.minutes)
            }
            is FeatureRequest.Find -> show(FeaturePage.Find(request.query))
            FeatureRequest.Guide -> show(FeaturePage.Guide(page))
            FeatureRequest.Briefing -> show(FeaturePage.Brief)
            FeatureRequest.Money -> show(FeaturePage.Money())
            FeatureRequest.Tools -> show(FeaturePage.Tools)
            FeatureRequest.Settings -> show(FeaturePage.Settings)
            FeatureRequest.SplitBill -> show(FeaturePage.SplitBill())
            FeatureRequest.Calculator -> show(FeaturePage.Calculator())
            FeatureRequest.Pet -> show(FeaturePage.Pet(parent = page))
            is FeatureRequest.Invalid -> notice(request.usage)
        }
    }

    fun saveWorkspace(workspace: Workspace) = perform {
        val clean = workspace.copy(name = workspace.name.trim(), next = workspace.next.trim())
        if (clean.name.isBlank()) {
            notice("Enter a workspace name.")
            return@perform
        }
        store.change { data ->
            require(data.spaces.none { it.id != clean.id && it.name.equals(clean.name, true) })
            val exists = data.spaces.any { it.id == clean.id }
            val spaces = if (exists) {
                data.spaces.map { if (it.id == clean.id) clean.copy(home = it.home) else it }
            } else data.spaces + clean
            data.copy(spaces = spaces, activeId = clean.id)
        }
        show(FeaturePage.Workspaces())
    }

    fun activate(id: String) = change { it.copy(activeId = id) }

    fun updateWorkspaceHome(
        workspaceId: String,
        onFailure: (String) -> Unit = ::notice,
        onSaved: () -> Unit = {},
        update: (WorkspaceHomeProfile) -> WorkspaceHomeProfile
    ) = perform("Could not save this workspace’s Home settings.", onFailure) {
        store.change { data ->
            require(data.spaces.any { it.id == workspaceId })
            data.copy(spaces = data.spaces.map {
                if (it.id == workspaceId) it.copy(home = update(it.home)) else it
            })
        }
        onSaved()
    }

    fun moveSavedItem(itemId: String, workspaceId: String, feedback: (String) -> Unit) =
        perform("Could not move the item. Check the destination for a duplicate pinned action.", feedback) {
            store.change { it.moveSavedItem(itemId, workspaceId) }
            feedback("Item moved.")
        }

    fun saveRecipe(recipe: Recipe) = perform {
        val clean = recipe.copy(name = recipe.name.trim(), next = recipe.next.trim())
        if (clean.name.isBlank()) {
            notice("Enter a recipe name.")
            return@perform
        }
        store.change { data ->
            require(data.recipes.none { it.id != clean.id && it.name.equals(clean.name, true) })
            val exists = data.recipes.any { it.id == clean.id }
            val recipes = if (exists) data.recipes.map { if (it.id == clean.id) clean else it } else data.recipes + clean
            data.copy(recipes = recipes)
        }
        show(FeaturePage.Recipes())
    }

    fun runRecipe(recipe: Recipe) = perform { executeRecipe(recipe) }

    private suspend fun executeRecipe(recipe: Recipe) {
        store.change { state ->
            state.copy(
                activeId = recipe.workspaceId.ifBlank { state.activeId },
                timerEndsAt = if (recipe.minutes > 0) endTime(recipe.minutes) else state.timerEndsAt,
                spaces = state.spaces.map { space ->
                    if (space.id == recipe.workspaceId && recipe.next.isNotBlank()) space.copy(next = recipe.next, nextItemId = "")
                    else space
                }
            )
        }
        show(FeaturePage.Brief)
        notice("Ran ${recipe.name}")
    }

    fun startTimer(minutes: Int) = change { it.copy(timerEndsAt = endTime(minutes)) }
    fun clearTimer() = change { it.copy(timerEndsAt = 0L) }

    fun focusOnReminder(id: String) = perform {
        store.change { data ->
            val item = data.items.firstOrNull { it.id == id } ?: return@change data
            if (data.timerEndsAt > System.currentTimeMillis()) return@change data
            val space = item.workspaceId.takeIf { target -> data.spaces.any { it.id == target } }
            data.copy(activeId = space ?: data.activeId, timerEndsAt = endTime(25))
        }
        show(FeaturePage.Brief)
    }

    fun addItem(kind: ItemKind, title: String, body: String, onSaved: () -> Unit = {}) = perform {
        storeItem(kind, title, body)
        onSaved()
    }

    private suspend fun storeItem(kind: ItemKind, title: String, body: String) {
        store.change { data ->
            val item = SavedItem(kind = kind, title = title, body = body, workspaceId = data.activeId)
            if (kind == ItemKind.SCAN && data.items.any {
                    it.kind == kind && it.body == body && it.workspaceId == item.workspaceId
                }) data else data.copy(items = listOf(item) + data.items)
        }
    }

    fun pinAction(title: String, command: String, feedback: (String) -> Unit) {
        scope.launch {
            try {
                store.change { data ->
                    val item = SavedItem(kind = ItemKind.ACTION, title = title, body = command, workspaceId = data.activeId)
                    val rest = data.items.filterNot {
                        it.kind == ItemKind.ACTION && it.body == command && it.workspaceId == data.activeId
                    }
                    data.copy(items = listOf(item) + rest)
                }
                feedback("Pinned $title")
            } catch (error: CancellationException) {
                throw error
            } catch (_: Exception) {
                feedback("Could not pin this action. Try again.")
            }
        }
    }

    fun unpin(item: SavedItem, onRemoved: () -> Unit = {}) = perform("Could not unpin ${item.title}. Try again.") {
        store.change { data -> data.copy(items = data.items.filterNot { it.id == item.id && it.kind == ItemKind.ACTION }) }
        onRemoved()
    }

    fun restorePin(item: SavedItem, onRestored: () -> Unit) = perform("Could not restore the pin. Try again.") {
        store.change { data ->
            val exists = data.items.any {
                it.kind == ItemKind.ACTION && it.workspaceId == item.workspaceId && it.body == item.body
            }
            if (exists) data else data.copy(items = listOf(item) + data.items)
        }
        onRestored()
    }

    fun markNext(item: SavedItem, spaceId: String, action: String = item.title) = perform {
        store.change { data ->
            data.copy(
                spaces = data.spaces.map {
                    when {
                        it.id == spaceId -> it.copy(next = action.trim().take(160), nextItemId = item.id)
                        it.nextItemId == item.id -> it.copy(nextItemId = "")
                        else -> it
                    }
                },
                items = data.items.map {
                    if (it.id == item.id) it.copy(
                        workspaceId = spaceId, title = item.title, category = item.category,
                        tags = item.tags, dueOn = item.dueOn
                    ) else it
                }
            )
        }
        notice("Set as the workspace’s next item.")
    }

    fun updateItem(item: SavedItem) = perform {
        store.change { data ->
            data.copy(
                items = data.items.map {
                    if (it.id == item.id) it.copy(
                        title = item.title, category = item.category, workspaceId = item.workspaceId,
                        dueOn = item.dueOn, tags = normalizeTags(item.tags)
                    )
                    else it
                },
                spaces = data.spaces.map {
                    if (it.nextItemId == item.id && it.id != item.workspaceId) it.copy(nextItemId = "") else it
                }
            )
        }
        notice("Saved")
    }

    fun deleteItem(itemId: String) = perform {
        store.deleteItem(itemId)
        back()
    }

    fun acceptCapture(mode: CaptureMode, uri: Uri, cameraFile: File?) {
        val current = page
        if (capturing || current !is FeaturePage.BigBrother || current.section != mode.section) {
            cameraFile?.delete()
            return
        }
        capturing = true
        clearNotice()
        scope.launch {
            try {
                when (mode) {
                    CaptureMode.PHOTO -> {
                        val workspaceId = store.load().activeId
                        val item = SavedItem(kind = ItemKind.PHOTO, title = "Photo", workspaceId = workspaceId)
                        val staging = store.preparePhoto(item.id)
                        try {
                            captureImages.saveJpeg(uri, staging)
                            store.savePhoto(item, staging)
                        } finally {
                            withContext(NonCancellable + Dispatchers.IO) { staging.delete() }
                        }
                        if (page === current) openItem(item.id)
                        readPhoto(item)
                    }
                    CaptureMode.SCAN -> {
                        val results = captureImages.scan(uri)
                        if (page === current) {
                            show(current.copy(scanResults = results))
                            if (results.isEmpty()) notice("No code found. Try a closer, well-lit photo.")
                        }
                    }
                }
            } catch (cancelled: CancellationException) {
                throw cancelled
            } catch (_: Exception) {
                if (page === current) notice("This image could not be processed. Choose another image or try again.")
            } finally {
                try {
                    withContext(NonCancellable + Dispatchers.IO) { cameraFile?.delete() }
                } finally {
                    capturing = false
                }
            }
        }
    }

    fun saveScan(title: String, value: String) {
        if (capturing) return
        val scanPage = page
        capturing = true
        perform("Could not save the scan. Try again.") {
            try {
                storeItem(ItemKind.SCAN, title, value)
                if (page === scanPage) show(FeaturePage.BigBrother("library"))
            } finally {
                capturing = false
            }
        }
    }

    fun readPhoto(item: SavedItem) {
        if (isReadingPhoto(item.id)) return
        readingPhotoIds.add(item.id)
        perform("The photo is saved. Text and tag detection were unavailable.") {
            try {
                val result = captureImages.read(store.photoFile(item.id).toUri())
                val category = if (receiptDraft(result.text).sen != null) "Receipts" else ""
                store.change { current ->
                    current.copy(items = current.items.map {
                        if (it.id == item.id) it.copy(
                            body = result.text,
                            suggestion = category,
                            suggestedTags = normalizeTags(result.tags)
                        ) else it
                    })
                }
            } finally {
                readingPhotoIds.remove(item.id)
            }
        }
    }

    fun toggleNotificationApp(packageName: String) = change {
        val apps = if (packageName in it.notificationApps) it.notificationApps - packageName
            else it.notificationApps + packageName
        it.copy(notificationApps = apps)
    }

    fun toggleLater(key: String) = change {
        val later = if (key in it.later) it.later - key else (it.later + key).takeLastKeys(250)
        it.copy(later = later)
    }

    private fun change(update: (WorkspaceData) -> WorkspaceData) = perform { store.change(update) }

    private fun perform(
        fallback: String = "Could not complete the action. Check the details and try again.",
        onFailure: (String) -> Unit = ::notice,
        action: suspend () -> Unit
    ) {
        scope.launch {
            try {
                action()
            } catch (error: CancellationException) {
                throw error
            } catch (_: Exception) {
                onFailure(fallback)
            }
        }
    }

    private fun endTime(minutes: Int) = System.currentTimeMillis() + minutes * 60_000L

    private fun Set<String>.takeLastKeys(size: Int) = toList().takeLast(size).toSet()
}
