package com.aghielaan22.shambo.features

import android.content.Context
import android.util.AtomicFile
import com.aghielaan22.shambo.launcher.DOCK_FAVORITES_LIMIT
import java.io.File
import java.io.FileNotFoundException
import java.io.IOException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject

internal class WorkspaceStore private constructor(context: Context) {
    private val directory = File(context.noBackupFilesDir, "shambo")
    private val index = AtomicFile(File(directory, "workspaces.json"))
    private val state = MutableStateFlow<WorkspaceData?>(null)
    private val lock = Mutex()
    val data = state.asStateFlow()

    fun photoFile(id: String): File = File(directory, "$id.jpg")
    private fun pendingPhoto(id: String): File = File(directory, "$id.pending")

    private fun deletedPhoto(id: String): File = File(directory, "$id.deleted")

    suspend fun load(): WorkspaceData = withContext(Dispatchers.IO) {
        lock.withLock {
            state.value ?: read().also { state.value = it }
        }
    }

    suspend fun change(update: (WorkspaceData) -> WorkspaceData) = withContext(Dispatchers.IO) {
        lock.withLock {
            val next = update(state.value ?: read())
            write(next)
            state.value = next
        }
    }

    suspend fun preparePhoto(id: String): File = withContext(Dispatchers.IO) {
        ensureDirectory()
        pendingPhoto(id)
    }

    suspend fun savePhoto(item: SavedItem, temporary: File) = withContext(Dispatchers.IO) {
        lock.withLock {
            val current = state.value ?: read()
            if (!temporary.renameTo(photoFile(item.id))) throw IOException("Could not store the photo.")
            val next = current.copy(items = listOf(item) + current.items)
            write(next)
            state.value = next
        }
    }

    suspend fun deleteItem(id: String) = withContext(Dispatchers.IO) {
        lock.withLock {
            val current = state.value ?: read()
            val item = current.items.firstOrNull { it.id == id } ?: return@withLock
            val image = photoFile(id)
            val deleted = deletedPhoto(id)
            val stagePhoto = item.kind == ItemKind.PHOTO && image.exists()
            if (stagePhoto && !image.renameTo(deleted)) throw IOException("Could not delete the photo.")
            val next = current.copy(
                items = current.items.filterNot { it.id == id },
                spaces = current.spaces.map {
                    if (it.nextItemId == id) it.copy(next = "", nextItemId = "") else it
                }
            )
            try {
                write(next)
            } catch (error: Exception) {
                if (stagePhoto) deleted.renameTo(image)
                throw error
            }
            if (stagePhoto) deleted.delete()
            state.value = next
        }
    }

    private fun read(): WorkspaceData {
        val stored = try {
            WorkspaceJson.decode(index.readFully().decodeToString())
        } catch (_: FileNotFoundException) {
            WorkspaceData()
        }
        val existing = stored.items.filter { it.kind == ItemKind.PHOTO }.mapTo(mutableSetOf()) { it.id }
        directory.listFiles().orEmpty().filter { it.extension == "deleted" }.forEach { file ->
            val id = file.nameWithoutExtension
            if (id in existing) file.renameTo(photoFile(id)) else file.delete()
        }
        val recovered = directory.listFiles().orEmpty().filter { file ->
            file.extension == "jpg" && file.nameWithoutExtension !in existing
        }.map { file ->
            SavedItem(
                id = file.nameWithoutExtension,
                kind = ItemKind.PHOTO,
                title = "Recovered photo",
                createdAt = file.lastModified()
            )
        }
        return if (recovered.isEmpty()) stored else stored.copy(items = recovered + stored.items)
    }

    private fun ensureDirectory() {
        if (!directory.isDirectory && !directory.mkdirs() && !directory.isDirectory) {
            throw IOException("Could not open SHAMBO storage.")
        }
    }

    private fun write(value: WorkspaceData) {
        ensureDirectory()
        val stream = index.startWrite()
        try {
            stream.write(WorkspaceJson.encode(value).encodeToByteArray())
            index.finishWrite(stream)
        } catch (error: Exception) {
            index.failWrite(stream)
            throw error
        }
    }

    companion object {
        @Volatile private var instance: WorkspaceStore? = null

        fun get(context: Context): WorkspaceStore = instance ?: synchronized(this) {
            instance ?: WorkspaceStore(context.applicationContext).also { instance = it }
        }
    }
}

internal object WorkspaceJson {
    fun decode(value: String): WorkspaceData {
        val json = JSONObject(value)
        return WorkspaceData(
            spaces = json.objects("spaces") {
                val home = optJSONObject("home")
                Workspace(
                    id = getString("id"),
                    name = getString("name"),
                    next = optString("next"),
                    nextItemId = optString("nextItem"),
                    home = if (home == null) WorkspaceHomeProfile() else WorkspaceHomeProfile(
                        useWorkspaceDock = home.optBoolean("workspaceDock"),
                        dockFavorites = home.optJSONArray("dock")?.let {
                            home.strings("dock").filter(String::isNotBlank).take(DOCK_FAVORITES_LIMIT)
                        },
                        includeSharedPins = home.optBoolean("sharedPins", true)
                    )
                )
            },
            items = json.objects("items") {
                SavedItem(
                    id = getString("id"), kind = ItemKind.valueOf(getString("kind")), title = getString("title"),
                    body = optString("body"), category = optString("category"),
                    workspaceId = optString("workspace"), suggestion = optString("suggestion"),
                    dueOn = optString("due"), createdAt = optLong("created"),
                    tags = strings("tags").toList(), suggestedTags = strings("suggestedTags").toList(),
                    sourceItemId = optString("source")
                )
            },
            recipes = json.objects("recipes") {
                Recipe(getString("id"), getString("name"), optString("workspace"), optInt("minutes"), optString("next"))
            },
            activeId = json.optString("active"),
            timerEndsAt = json.optLong("timer"),
            notificationApps = json.strings("notificationApps"),
            later = json.strings("later")
        )
    }

    fun encode(data: WorkspaceData): String = JSONObject()
        .put("spaces", JSONArray(data.spaces.map {
            val home = JSONObject()
                .put("workspaceDock", it.home.useWorkspaceDock)
                .put("sharedPins", it.home.includeSharedPins)
                .put("dock", it.home.dockFavorites?.let { favorites -> JSONArray(favorites) } ?: JSONObject.NULL)
            JSONObject().put("id", it.id).put("name", it.name).put("next", it.next).put("nextItem", it.nextItemId)
                .put("home", home)
        }))
        .put("items", JSONArray(data.items.map {
            JSONObject().put("id", it.id).put("kind", it.kind.name).put("title", it.title).put("body", it.body)
                .put("category", it.category).put("workspace", it.workspaceId).put("suggestion", it.suggestion).put("due", it.dueOn).put("created", it.createdAt).put("tags", JSONArray(it.tags))
                .put("suggestedTags", JSONArray(it.suggestedTags)).put("source", it.sourceItemId)
        }))
        .put("recipes", JSONArray(data.recipes.map {
            JSONObject().put("id", it.id).put("name", it.name).put("workspace", it.workspaceId)
                .put("minutes", it.minutes).put("next", it.next)
        }))
        .put("active", data.activeId)
        .put("timer", data.timerEndsAt)
        .put("notificationApps", JSONArray(data.notificationApps.toList()))
        .put("later", JSONArray(data.later.toList()))
        .toString()

    private fun <T> JSONObject.objects(key: String, transform: JSONObject.() -> T): List<T> {
        val entries = optJSONArray(key) ?: return emptyList()
        return List(entries.length()) { entries.getJSONObject(it).transform() }
    }

    private fun JSONObject.strings(key: String): Set<String> {
        val entries = optJSONArray(key) ?: return emptySet()
        return List(entries.length()) { entries.getString(it) }.toSet()
    }
}
