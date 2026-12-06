package com.aghielaan22.shambo.console

internal data class ConsoleState(
    val input: String = "",
    val output: String = "BOOT COMPLETE // TYPE 'HELP' FOR COMMANDS",
    val history: List<String> = emptyList(),
    val historyPosition: Int = -1,
    val draft: String = ""
) {
    fun edit(text: String): ConsoleState = copy(input = text, historyPosition = -1, draft = "")

    fun submit(command: String): ConsoleState = copy(
        input = "",
        history = if (command.isBlank()) history else (history + command.trim()).takeLast(20),
        historyPosition = -1,
        draft = ""
    )

    fun recallPrevious(): ConsoleState {
        if (history.isEmpty()) return this
        if (historyPosition == -1) {
            return copy(input = history.last(), historyPosition = history.lastIndex, draft = input)
        }

        val previous = (historyPosition - 1).coerceAtLeast(0)
        return copy(input = history[previous], historyPosition = previous)
    }

    fun recallNext(): ConsoleState {
        if (historyPosition == -1) return this
        val next = historyPosition + 1
        if (next == history.size) return edit(draft)
        return copy(input = history[next], historyPosition = next)
    }
}
