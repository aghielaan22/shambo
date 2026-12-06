package com.aghielaan22.shambo.tools

import com.aghielaan22.shambo.apps.AppCatalog
import com.aghielaan22.shambo.console.TerminalCommandEngine
import com.aghielaan22.shambo.console.TerminalCommandResult
import com.aghielaan22.shambo.features.FeatureRequest
import com.aghielaan22.shambo.launcher.ThemeProfile
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertThrows
import org.junit.Test

class CalculatorTest {
    @Test
    fun usesDecimalArithmeticAndStandardPrecedence() {
        assertEquals("0.3", Calculator.evaluate("0.1+0.2").toPlainString())
        assertEquals("-9", Calculator.evaluate("-2-3×4+10÷2").toPlainString())
        assertEquals("2", Calculator.evaluate("20÷5÷2").toPlainString())
    }

    @Test
    fun keypadCompletesDecimalStartsAndReplacesPendingOperators() {
        val expression = "2×+..5".fold("", Calculator::append)
        assertEquals("2+0.5", expression)
        assertEquals("0.5", Calculator.append("", '.').let { Calculator.append(it, '5') })
        assertEquals("-5", "-5".fold("", Calculator::append))
        assertThrows(IllegalArgumentException::class.java) { Calculator.evaluate("2+") }
        assertThrows(ArithmeticException::class.java) { Calculator.evaluate("2÷0") }
    }

    @Test
    fun terminalSuggestsAndOpensTheCalculator() {
        val catalog = AppCatalog.Loading
        assertEquals(listOf("calc"), TerminalCommandEngine.suggestions("cal", catalog))
        assertEquals(
            TerminalCommandResult.Feature(FeatureRequest.Calculator),
            TerminalCommandEngine.execute("calc", catalog, ThemeProfile.GREEN, emptyList())
        )
        assertFalse(TerminalCommandEngine.canRun("calc 2+2"))
    }
}
