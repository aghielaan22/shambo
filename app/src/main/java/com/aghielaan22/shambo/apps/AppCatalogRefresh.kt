package com.aghielaan22.shambo.apps

import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.channels.Channel
import kotlinx.coroutines.launch

/** Runs at most one scan at a time and keeps one follow-up request while it runs. */
internal class AppCatalogRefresh(scope: CoroutineScope, refresh: suspend () -> Unit) {
    private val requests = Channel<Unit>(Channel.CONFLATED)

    init {
        scope.launch {
            for (request in requests) refresh()
        }
    }

    fun request() {
        requests.trySend(Unit)
    }
}
