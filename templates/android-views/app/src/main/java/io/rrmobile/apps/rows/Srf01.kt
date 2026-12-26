// row: SRF-01
// title: A layout with a MaterialShapeDrawable
package io.rrmobile.apps.rows

import android.view.View
import android.view.ViewGroup
import io.rrmobile.apps.databinding.RowSrf01Binding

/** The last three surfaces can be pressed: one counts, one is selected, one is checked. */
fun Srf01(parent: ViewGroup): View {
    val row = RowSrf01Binding.inflate(parent.inflater, parent, false)
    var taps = 0
    fun show() {
        row.srf01ClickableText.text = "Taps: $taps"
        row.srf01SelectableText.text = if (row.srf01Selectable.isSelected) "Selected" else "Not selected"
        row.srf01ToggleableText.text = if (row.srf01Toggleable.isChecked) "On" else "Off"
    }
    row.srf01Toggleable.isChecked = true
    row.srf01Clickable.setOnClickListener {
        taps++
        show()
    }
    row.srf01Selectable.setOnClickListener {
        it.isSelected = !it.isSelected
        show()
    }
    row.srf01Toggleable.setOnClickListener {
        row.srf01Toggleable.toggle()
        show()
    }
    show()
    return row.root
}
