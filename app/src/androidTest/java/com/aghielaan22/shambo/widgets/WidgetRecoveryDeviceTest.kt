package com.aghielaan22.shambo.widgets

import android.app.Activity
import android.appwidget.AppWidgetManager
import android.content.ContextWrapper
import android.content.Intent
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import java.io.File
import java.util.UUID
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class WidgetRecoveryDeviceTest {
    @Test
    fun unrelatedResultDoesNotClearPendingWidgetAndCancelKeepsTheExistingWidget() {
        val base = InstrumentationRegistry.getInstrumentation().targetContext
        val directory = File(base.cacheDir, "widget_recovery_${UUID.randomUUID()}")
        assertTrue(directory.mkdir())
        val context = object : ContextWrapper(base) {
            override fun getNoBackupFilesDir(): File = directory
        }

        try {
            val existing = HomeWidget.Android(35, "example/.Widget", 0, "Example")
            val pending = PendingWidget(existing, WidgetSetup.RECONFIGURE)
            val original = WidgetLayout(widgets = listOf(existing), pending = pending)
            val store = WidgetLayoutStore(context)
            store.write(original)
            val controller = HomeWidgetController(context)

            val stale = Intent().putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, 34)
            controller.onConfigureResult(Activity.RESULT_CANCELED, stale)
            assertEquals(original, store.read())
            assertEquals(pending, controller.layout.pending)

            controller.cancelPendingSetup()
            assertNull(controller.layout.pending)
            assertEquals(original.copy(pending = null), store.read())
        } finally {
            directory.deleteRecursively()
        }
    }
}
