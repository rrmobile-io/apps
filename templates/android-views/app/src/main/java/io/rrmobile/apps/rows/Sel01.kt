// row: SEL-01
// title: MaterialCheckBox, AppCompatCheckBox, CheckBox
package io.rrmobile.apps.rows

import android.view.View
import android.view.ViewGroup
import com.google.android.material.checkbox.MaterialCheckBox
import io.rrmobile.apps.databinding.RowSel01Binding

fun Sel01(parent: ViewGroup): View {
    val row = RowSel01Binding.inflate(parent.inflater, parent, false)
    // <CheckBox> in the layout is a MaterialCheckBox on the screen: only that class has a third
    // state and an error.
    val whole = row.sel01Parent as MaterialCheckBox
    val parts = listOf(row.sel01ByMail, row.sel01Texts)
    // True while one side is being set from the other, so the two do not answer each other.
    var following = false
    fun follow() {
        following = true
        whole.checkedState = when (parts.count { it.isChecked }) {
            parts.size -> MaterialCheckBox.STATE_CHECKED
            0 -> MaterialCheckBox.STATE_UNCHECKED
            else -> MaterialCheckBox.STATE_INDETERMINATE
        }
        following = false
    }
    follow()
    whole.addOnCheckedStateChangedListener { _, state ->
        if (!following && state != MaterialCheckBox.STATE_INDETERMINATE) {
            following = true
            parts.forEach { it.isChecked = state == MaterialCheckBox.STATE_CHECKED }
            following = false
        }
    }
    parts.forEach { part -> part.setOnCheckedChangeListener { _, _ -> if (!following) follow() } }

    row.sel01Row.setOnClickListener { row.sel01RowBox.toggle() }

    val terms = row.sel01Error as MaterialCheckBox
    terms.isErrorShown = !terms.isChecked
    terms.setOnCheckedChangeListener { _, checked -> terms.isErrorShown = !checked }
    return row.root
}
