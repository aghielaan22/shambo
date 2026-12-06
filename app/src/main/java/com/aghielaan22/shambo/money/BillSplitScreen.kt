package com.aghielaan22.shambo.money

import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.input.KeyboardType
import com.aghielaan22.shambo.ui.components.TerminalCard
import com.aghielaan22.shambo.ui.theme.TerminalPalette

@Composable
internal fun BillSplitScreen(palette: TerminalPalette) {
    var total by rememberSaveable { mutableStateOf("") }
    var people by rememberSaveable { mutableStateOf("2") }
    val amount = parseSen(total)
    val count = people.toIntOrNull()?.takeIf { it in 1..100 }
    TerminalCard("Split a bill", palette) {
        AmountField(total, "Total including tax and service (RM)", palette) { total = it }
        OutlinedTextField(
            value = people, onValueChange = { people = it.take(3) }, label = { Text("People (1–100)") },
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number), singleLine = true,
            isError = people.isNotBlank() && count == null, modifier = Modifier.fillMaxWidth()
        )
        if (amount != null && count != null) {
            val split = splitBill(amount, count)
            if (split.extraSenPeople == 0) MoneyLine("Each person", formatRm(split.regularShare))
            else {
                MoneyLine("${split.extraSenPeople} pay", formatRm(split.regularShare + 1))
                MoneyLine("${count - split.extraSenPeople} pay", formatRm(split.regularShare))
            }
        }
    }
}
