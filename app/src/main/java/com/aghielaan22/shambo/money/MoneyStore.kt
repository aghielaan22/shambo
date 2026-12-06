package com.aghielaan22.shambo.money

import android.content.Context
import android.util.AtomicFile
import java.io.File
import java.io.FileNotFoundException
import java.time.LocalDate
import java.time.YearMonth
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject

internal class MoneyStore private constructor(context: Context) {
    private val file = AtomicFile(File(context.noBackupFilesDir, "shambo_money_v1.json"))
    private val lock = Mutex()
    private val state = MutableStateFlow<MoneyLedger?>(null)
    val data = state.asStateFlow()

    suspend fun load(): Unit = withContext(Dispatchers.IO) {
        lock.withLock { if (state.value == null) state.value = read() }
    }

    suspend fun change(transform: (MoneyLedger) -> MoneyLedger): Unit = withContext(Dispatchers.IO) {
        lock.withLock {
            val current = state.value ?: read()
            val next = transform(current)
            val bytes = MoneyJson.encode(next).encodeToByteArray()
            val stream = file.startWrite()
            try {
                stream.write(bytes)
                file.finishWrite(stream)
            } catch (error: Exception) {
                file.failWrite(stream)
                throw error
            }
            state.value = next
        }
    }

    private fun read(): MoneyLedger = try {
        MoneyJson.decode(file.readFully().decodeToString())
    } catch (_: FileNotFoundException) {
        MoneyLedger()
    }

    companion object {
        private var instance: MoneyStore? = null

        @Synchronized
        fun get(context: Context): MoneyStore =
            instance ?: MoneyStore(context.applicationContext).also { instance = it }
    }
}

internal object MoneyJson {
    fun encode(ledger: MoneyLedger): String = JSONObject().apply {
        put("entries", JSONArray(ledger.entries.map { entry ->
            JSONObject().put("id", entry.id).put("kind", entry.kind.name).put("sen", entry.sen)
                .put("title", entry.title).put("category", entry.category).put("date", entry.date.toString())
                .put("receipt", entry.receiptId)
        }))
        put("budgets", JSONObject().apply { ledger.budgets.forEach { (month, sen) -> put(month.toString(), sen) } })
        put("categoryBudgets", JSONObject().apply {
            ledger.categoryBudgets.forEach { (month, limits) ->
                put(month.toString(), JSONArray(limits.map { limit ->
                    JSONObject().put("name", limit.name).put("sen", limit.sen)
                }))
            }
        })
    }.toString()

    fun decode(value: String): MoneyLedger {
        val root = JSONObject(value)
        val rows = root.getJSONArray("entries")
        val entries = List(rows.length()) { index ->
            val row = rows.getJSONObject(index)
            Transaction(
                row.getString("id"), MoneyKind.valueOf(row.getString("kind")),
                row.getLong("sen").also { require(it in 1..MAX_AMOUNT_SEN) },
                row.getString("title"), row.getString("category"), LocalDate.parse(row.getString("date")),
                row.optString("receipt")
            )
        }
        val budget = root.getJSONObject("budgets")
        val budgets = budget.keys().asSequence().associate { key ->
            YearMonth.parse(key) to budget.getLong(key).also { require(it in 1..MAX_AMOUNT_SEN) }
        }
        val categoryBudget = if (root.has("categoryBudgets")) root.getJSONObject("categoryBudgets") else JSONObject()
        val categoryBudgets = categoryBudget.keys().asSequence().associate { key ->
            val limits = categoryBudget.getJSONArray(key)
            YearMonth.parse(key) to List(limits.length()) { index ->
                val limit = limits.getJSONObject(index)
                CategoryBudget(limit.getString("name"), limit.getLong("sen").also { require(it in 1..MAX_AMOUNT_SEN) })
            }
        }
        return MoneyLedger(entries, budgets, categoryBudgets)
    }
}
