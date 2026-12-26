// row: INP-01
// title: TextInputLayout (filled), TextInputEditText
// masked: linen | SPRING10 | 25 | AB12 | Marlow | Standard delivery | RR-10482
package io.rrmobile.apps.rows

import android.view.View
import android.view.ViewGroup
import androidx.annotation.IdRes
import androidx.core.widget.doAfterTextChanged
import com.google.android.material.textfield.TextInputLayout
import io.rrmobile.apps.R
import io.rrmobile.apps.databinding.RowInp01Binding
import com.google.android.material.R as MaterialR

fun Inp01(parent: ViewGroup): View {
    val row = RowInp01Binding.inflate(parent.inflater, parent, false)
    var presses = 0
    row.inp01IconsLayout.setEndIconOnClickListener {
        row.inp01IconsResult.text = "End icon pressed ${++presses} times"
    }
    row.inp01IconsLayout.nameEndIcon(R.id.inp_01_icons_end)
    row.inp01ClearLayout.nameEndIcon(R.id.inp_01_clear_button)

    // An order code has 6 characters. Until it has, the layout shows an error and its icon.
    fun showError(code: CharSequence?) {
        row.inp01ErrorLayout.error = if ((code?.length ?: 0) < 6) "Enter all 6 characters" else null
    }
    row.inp01Error.doAfterTextChanged(::showError)
    showError(row.inp01Error.text)
    return row.root
}

/** The end icons of all fields have one ID of the library, so each gets one of its own. */
private fun TextInputLayout.nameEndIcon(@IdRes id: Int) {
    findViewById<View>(MaterialR.id.text_input_end_icon)?.id = id
}
