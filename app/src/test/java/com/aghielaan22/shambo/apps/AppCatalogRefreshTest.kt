package com.aghielaan22.shambo.apps

import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Job
import kotlinx.coroutines.cancel
import kotlinx.coroutines.channels.Channel
import kotlinx.coroutines.runBlocking
import kotlinx.coroutines.withTimeout
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Test

class AppCatalogRefreshTest {
    @Test
    fun queuesOneFollowUpWhileTheCurrentScanFinishes() = runBlocking {
        val scope = CoroutineScope(coroutineContext + Job())
        val scans = Channel<Int>(Channel.UNLIMITED)
        val finishFirstScan = CompletableDeferred<Unit>()
        var scanCount = 0
        val refresh = AppCatalogRefresh(scope) {
            val scan = ++scanCount
            scans.send(scan)
            if (scan == 1) finishFirstScan.await()
        }

        try {
            withTimeout(5_000) {
                refresh.request()
                assertEquals(1, scans.receive())
                repeat(10) { refresh.request() }
                assertFalse(scans.tryReceive().isSuccess)

                finishFirstScan.complete(Unit)
                assertEquals(2, scans.receive())
                assertFalse(scans.tryReceive().isSuccess)
            }
        } finally {
            scope.cancel()
        }
    }
}
