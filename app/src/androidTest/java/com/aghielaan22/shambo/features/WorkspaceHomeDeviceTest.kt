package com.aghielaan22.shambo.features

import androidx.test.ext.junit.runners.AndroidJUnit4
import org.junit.Assert.assertEquals
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class WorkspaceHomeDeviceTest {
    @Test
    fun legacyWorkspaceJsonUsesTheSharedDockAndKeepsSavedData() {
        val legacy = """{"spaces":[{"id":"work","name":"Work","next":"Call"}],"active":"work"}"""
        val data = WorkspaceJson.decode(legacy)
        assertEquals(Workspace(id = "work", name = "Work", next = "Call"), data.active)
        assertEquals(data, WorkspaceJson.decode(WorkspaceJson.encode(data)))
    }

    @Test
    fun backupJsonRetainsEmptyCustomDocksAndDisabledCustomFavorites() {
        val empty = Workspace(id = "work", name = "Work", home = WorkspaceHomeProfile(true, emptyList(), false))
        val paused = Workspace(id = "study", name = "Study", home = WorkspaceHomeProfile(false, listOf("pkg/Activity")))
        val data = WorkspaceData(spaces = listOf(empty, paused), activeId = empty.id)
        assertEquals(data, WorkspaceJson.decode(WorkspaceJson.encode(data)))
    }
}
