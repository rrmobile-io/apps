// row: BTN-01
// title: MaterialButton: styles, sizes and shapes; AppCompatButton, Button
package io.rrmobile.apps.rows

import android.view.View
import android.view.ViewGroup
import android.widget.Button
import androidx.core.view.children
import io.rrmobile.apps.databinding.RowBtn01Binding

/** Every button counts its taps in one line of text. */
fun Btn01(parent: ViewGroup): View {
    val row = RowBtn01Binding.inflate(parent.inflater, parent, false)
    var taps = 0
    row.btn01Taps.text = "Taps: 0"
    row.root.buttons().forEach { button ->
        button.setOnClickListener { row.btn01Taps.text = "Taps: ${++taps}" }
    }
    return row.root
}

private fun ViewGroup.buttons(): List<Button> = children.toList().flatMap { child ->
    when (child) {
        is Button -> listOf(child)
        is ViewGroup -> child.buttons()
        else -> emptyList()
    }
}
