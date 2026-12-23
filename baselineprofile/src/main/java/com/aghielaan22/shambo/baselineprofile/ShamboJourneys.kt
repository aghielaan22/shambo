package com.aghielaan22.shambo.baselineprofile

import androidx.benchmark.macro.MacrobenchmarkScope

/**
 * Benchmark builds install beside SHAMBO under their own id (see app/build.gradle.kts), so
 * profiling or measuring never replaces the launcher you actually use.
 */
const val TARGET_PACKAGE = "com.aghielaan22.shambo.benchmark"

fun MacrobenchmarkScope.launchHome() {
    pressHome()
    startActivityAndWait()
    device.waitForIdle()
}

/** Scrolls Home down and back up. */
fun MacrobenchmarkScope.scrollHome() {
    swipeBy(0.5f, 0.75f, 0.5f, 0.30f)
    swipeBy(0.5f, 0.30f, 0.5f, 0.75f)
}

/** Swipes down on the header to open the Deck, then goes back. */
fun MacrobenchmarkScope.openAndCloseDeck() {
    swipeBy(0.5f, 0.08f, 0.5f, 0.45f)
    device.pressBack()
    device.waitForIdle()
}

/** Swipes up on the dock to open Apps, then scrolls the list. */
fun MacrobenchmarkScope.openAppsAndScroll() {
    swipeBy(0.5f, 0.90f, 0.5f, 0.50f)
    repeat(2) { swipeBy(0.5f, 0.75f, 0.5f, 0.25f) }
    swipeBy(0.5f, 0.25f, 0.5f, 0.75f)
}

private fun MacrobenchmarkScope.swipeBy(fromX: Float, fromY: Float, toX: Float, toY: Float) {
    val width = device.displayWidth
    val height = device.displayHeight
    device.swipe(
        (width * fromX).toInt(),
        (height * fromY).toInt(),
        (width * toX).toInt(),
        (height * toY).toInt(),
        24
    )
    device.waitForIdle()
}
