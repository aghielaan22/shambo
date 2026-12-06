package com.aghielaan22.shambo.folders

import android.content.Context
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.core.content.edit
import com.aghielaan22.shambo.apps.PublishedShortcut
import java.util.UUID
import org.json.JSONArray
import org.json.JSONObject

internal class FolderController(context: Context) {
    private val preferences = context.getSharedPreferences("launcher_folders", Context.MODE_PRIVATE)
    private val loaded = runCatching { FolderJson.decode(preferences.getString("folders", "[]") ?: "[]") }
    var folders by mutableStateOf(loaded.getOrDefault(emptyList()))
        private set
    val storageError = if (loaded.isFailure) "Your folders could not be read." else null

    fun create(name: String, entry: FolderEntry? = null): AppFolder {
        val newFolder = AppFolder(UUID.randomUUID().toString(), checkedName(name), listOfNotNull(entry))
        save(folders + newFolder)
        return newFolder
    }

    fun rename(id: String, name: String) = update(id) { it.copy(name = checkedName(name, id)) }

    fun add(id: String, entries: List<FolderEntry>) = update(id) { it.add(entries) }

    fun removeEntry(id: String, key: String) = update(id) { it.remove(key) }

    fun move(id: String, key: String, offset: Int) = update(id) { it.move(key, offset) }

    fun remove(id: String) = save(folders.filterNot { it.id == id })

    private fun update(id: String, transform: (AppFolder) -> AppFolder) {
        require(folders.any { it.id == id }) { "That folder is unavailable." }
        save(folders.map { if (it.id == id) transform(it) else it })
    }

    private fun checkedName(value: String, except: String? = null): String {
        val name = value.trim()
        require(name.isNotEmpty() && name.length <= MAX_FOLDER_NAME_LENGTH) { "Enter a folder name." }
        require(folders.none { it.id != except && it.name.equals(name, ignoreCase = true) }) {
            "A folder with that name already exists."
        }
        return name
    }

    private fun save(updated: List<AppFolder>) {
        check(loaded.isSuccess) { storageError.orEmpty() }
        if (updated == folders) return
        preferences.edit { putString("folders", FolderJson.encode(updated)) }
        folders = updated
    }
}

internal object FolderJson {
    fun encode(folders: List<AppFolder>): String = JSONArray(folders.map { folder ->
        JSONObject().put("id", folder.id).put("name", folder.name).put("entries", JSONArray(folder.entries.map { entry ->
            when (entry) {
                is FolderEntry.App -> JSONObject().put("component", entry.component).put("label", entry.label)
                is FolderEntry.Shortcut -> JSONObject().put("package", entry.action.packageName)
                    .put("shortcut", entry.action.id).put("label", entry.label)
            }
        }))
    }).toString()

    fun decode(json: String): List<AppFolder> {
        val folders = JSONArray(json)
        return List(folders.length()) { index ->
            val folder = folders.getJSONObject(index)
            val records = folder.getJSONArray("entries")
            val entries = List(records.length()) { entryIndex ->
                val record = records.getJSONObject(entryIndex)
                val label = record.getString("label")
                if (record.has("component")) FolderEntry.App(record.getString("component"), label)
                else FolderEntry.Shortcut(PublishedShortcut(record.getString("package"), record.getString("shortcut"), label))
            }
            AppFolder(folder.getString("id"), folder.getString("name"), entries.distinctBy { it.key })
        }.distinctBy { it.id }
    }
}
