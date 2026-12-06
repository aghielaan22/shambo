package com.aghielaan22.shambo.tools

import java.math.BigDecimal
import java.math.MathContext

internal object Calculator {
    private val operators = "+-×÷"
    private val tokens = Regex("""[0-9]+(?:\.[0-9]*)?|[+\-×÷]""")

    fun append(expression: String, key: Char): String {
        val last = expression.lastOrNull()
        return when (key) {
            '.' -> {
                val operand = expression.takeLastWhile { it !in operators }
                if ('.' in operand) expression else expression + if (operand.isEmpty()) "0." else "."
            }
            in operators -> when {
                expression.isEmpty() || expression == "-" -> if (key == '-') "-" else expression
                last != null && last in operators -> expression.dropLast(1) + key
                else -> expression + key
            }
            else -> expression + key
        }
    }

    fun evaluate(expression: String): BigDecimal {
        val parts = tokens.findAll(expression).map { it.value }.toList()
        require(parts.joinToString("") == expression)
        val iterator = parts.iterator()
        fun next() = if (iterator.hasNext()) iterator.next() else throw IllegalArgumentException()

        val first = next()
        var term = if (first == "-") next().toBigDecimal().negate() else first.toBigDecimal()
        var total = BigDecimal.ZERO
        var subtract = false
        while (iterator.hasNext()) {
            val operator = next()
            val operand = next().toBigDecimal()
            when (operator) {
                "×" -> term = term.multiply(operand)
                "÷" -> term = term.divide(operand, MathContext.DECIMAL128)
                "+", "-" -> {
                    total = if (subtract) total.subtract(term) else total.add(term)
                    term = operand
                    subtract = operator == "-"
                }
                else -> throw IllegalArgumentException()
            }
        }
        return if (subtract) total.subtract(term) else total.add(term)
    }
}
