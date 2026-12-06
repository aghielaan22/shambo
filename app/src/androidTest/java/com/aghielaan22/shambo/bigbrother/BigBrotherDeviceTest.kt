package com.aghielaan22.shambo.bigbrother

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.compose.ui.test.onAllNodesWithText
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.core.graphics.createBitmap
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import com.aghielaan22.shambo.MainActivity
import java.io.File
import kotlinx.coroutines.runBlocking
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class BigBrotherDeviceTest {
    @get:Rule val compose = createAndroidComposeRule<MainActivity>()

    @Test
    fun featuresOpensCaptureAndBackReturnsToTheTools() {
        compose.onNodeWithText("Features").performClick()
        compose.onNodeWithText("Big Brother").performClick()
        compose.waitUntil(timeoutMillis = 5_000) {
            compose.onAllNodesWithText("Choose image").fetchSemanticsNodes().isNotEmpty()
        }
        compose.onNodeWithText("Take photo").assertIsDisplayed()
        compose.onNodeWithText("Scan").performClick()
        compose.onNodeWithText("Choose image").assertIsDisplayed()
        compose.onNodeWithText("Library").performClick()
        compose.onNodeWithText("Search captures").assertIsDisplayed()
        compose.onNodeWithText("Back").performClick()
        compose.onNodeWithText("Split bill").assertIsDisplayed()
    }

    @Test
    fun providerImageCanBeNormalizedToAStoredJpeg() = runBlocking {
        val context = InstrumentationRegistry.getInstrumentation().targetContext
        val input = CaptureInput(context)
        val source = input.newCameraFile()
        val output = File.createTempFile("import-", ".jpg", context.cacheDir)
        try {
            val bitmap = createBitmap(64, 40)
            try {
                source.outputStream().use { assertTrue(bitmap.compress(Bitmap.CompressFormat.PNG, 100, it)) }
            } finally {
                bitmap.recycle()
            }
            val uri = input.uri(source)
            assertEquals("${context.packageName}.capture.input", uri.authority)
            val images = CaptureImages(context.contentResolver)
            images.saveJpeg(uri, output)
            val result = BitmapFactory.Options().apply { inJustDecodeBounds = true }
            BitmapFactory.decodeFile(output.path, result)
            assertEquals("image/jpeg", result.outMimeType)
            assertEquals(64, result.outWidth)
            assertEquals(40, result.outHeight)
        } finally {
            output.delete()
            source.delete()
        }
    }
}
