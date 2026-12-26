// row: SEL-01
// title: Checkbox, TriStateCheckbox
package io.rrmobile.apps.rows

import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.selection.toggleable
import androidx.compose.foundation.selection.triStateToggleable
import androidx.compose.material3.Checkbox
import androidx.compose.material3.Text
import androidx.compose.material3.TriStateCheckbox
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.state.ToggleableState
import androidx.compose.ui.unit.dp
import io.rrmobile.apps.ui.Caption
import io.rrmobile.apps.ui.Element

@Composable
fun Sel01() {
    Element(id = "SEL-01", title = "Checkbox, TriStateCheckbox") {
        var first by rememberSaveable { mutableStateOf(true) }
        var second by rememberSaveable { mutableStateOf(false) }
        Caption(text = "Checked and unchecked. A checkbox alone has no text, only a state")
        Row {
            Checkbox(
                checked = first,
                onCheckedChange = { first = it },
                modifier = Modifier
                    .testTag("SEL-01-first")
                    .semantics { contentDescription = "First checkbox" },
            )
            Checkbox(
                checked = second,
                onCheckedChange = { second = it },
                modifier = Modifier
                    .testTag("SEL-01-second")
                    .semantics { contentDescription = "Second checkbox" },
            )
        }

        Caption(text = "Disabled: checked, unchecked, indeterminate")
        Row {
            Checkbox(checked = true, onCheckedChange = null, enabled = false, modifier = Modifier.padding(12.dp))
            Checkbox(checked = false, onCheckedChange = null, enabled = false, modifier = Modifier.padding(12.dp))
            TriStateCheckbox(
                state = ToggleableState.Indeterminate,
                onClick = null,
                enabled = false,
                modifier = Modifier.padding(12.dp),
            )
        }

        var email by rememberSaveable { mutableStateOf(true) }
        var texts by rememberSaveable { mutableStateOf(false) }
        val parent = when {
            email && texts -> ToggleableState.On
            !email && !texts -> ToggleableState.Off
            else -> ToggleableState.Indeterminate
        }
        Caption(text = "TriStateCheckbox: a parent that follows two children")
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .triStateToggleable(
                    state = parent,
                    role = Role.Checkbox,
                    onClick = {
                        val turnOn = parent != ToggleableState.On
                        email = turnOn
                        texts = turnOn
                    },
                )
                .padding(vertical = 12.dp)
                .testTag("SEL-01-parent"),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            TriStateCheckbox(state = parent, onClick = null)
            Spacer(Modifier.width(16.dp))
            Text(text = "All order updates")
        }
        LabeledCheckbox(label = "By email", checked = email, onChange = { email = it }, tag = "SEL-01-email")
        LabeledCheckbox(label = "By text message", checked = texts, onChange = { texts = it }, tag = "SEL-01-texts")
    }
}

/** The whole row toggles, so the label is part of the tap target. */
@Composable
private fun LabeledCheckbox(label: String, checked: Boolean, onChange: (Boolean) -> Unit, tag: String) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .toggleable(value = checked, role = Role.Checkbox, onValueChange = onChange)
            .padding(start = 32.dp, top = 12.dp, bottom = 12.dp)
            .testTag(tag),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Checkbox(checked = checked, onCheckedChange = null)
        Spacer(Modifier.width(16.dp))
        Text(text = label)
    }
}
