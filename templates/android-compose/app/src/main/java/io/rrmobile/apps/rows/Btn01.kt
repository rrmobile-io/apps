// row: BTN-01
// title: Button, ElevatedButton, FilledTonalButton, OutlinedButton, TextButton
package io.rrmobile.apps.rows

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.ElevatedButton
import androidx.compose.material3.FilledTonalButton
import androidx.compose.material3.Icon
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.unit.dp
import io.rrmobile.apps.R
import io.rrmobile.apps.ui.Caption
import io.rrmobile.apps.ui.Element

private enum class ButtonKind(val label: String) {
    Filled("Filled"),
    Elevated("Elevated"),
    Tonal("Tonal"),
    Outlined("Outlined"),
    Text("Text"),
}

/** One of the five common buttons, so each variant row can show all five the same way. */
@Composable
private fun KindButton(
    kind: ButtonKind,
    tag: String,
    onClick: () -> Unit,
    enabled: Boolean = true,
    withIcon: Boolean = false,
) {
    val modifier = Modifier.testTag(tag)
    val padding = when {
        kind == ButtonKind.Text && withIcon -> ButtonDefaults.TextButtonWithIconContentPadding
        kind == ButtonKind.Text -> ButtonDefaults.TextButtonContentPadding
        withIcon -> ButtonDefaults.ButtonWithIconContentPadding
        else -> ButtonDefaults.ContentPadding
    }
    val content: @Composable RowScope.() -> Unit = {
        if (withIcon) {
            Icon(
                painter = painterResource(R.drawable.ic_add),
                contentDescription = null,
                modifier = Modifier.size(ButtonDefaults.IconSize),
            )
            Spacer(Modifier.size(ButtonDefaults.IconSpacing))
        }
        Text(text = kind.label)
    }
    when (kind) {
        ButtonKind.Filled -> Button(onClick, modifier, enabled, contentPadding = padding, content = content)
        ButtonKind.Elevated -> ElevatedButton(onClick, modifier, enabled, contentPadding = padding, content = content)
        ButtonKind.Tonal -> FilledTonalButton(onClick, modifier, enabled, contentPadding = padding, content = content)
        ButtonKind.Outlined -> OutlinedButton(onClick, modifier, enabled, contentPadding = padding, content = content)
        ButtonKind.Text -> TextButton(onClick, modifier, enabled, contentPadding = padding, content = content)
    }
}

@Composable
fun Btn01() {
    Element(
        id = "BTN-01",
        title = "Button, ElevatedButton, FilledTonalButton, OutlinedButton, TextButton",
    ) {
        var taps by rememberSaveable { mutableIntStateOf(0) }
        val spacing = Arrangement.spacedBy(8.dp)

        Caption(text = "Enabled")
        FlowRow(horizontalArrangement = spacing) {
            ButtonKind.entries.forEach { kind ->
                KindButton(kind = kind, tag = "BTN-01-${kind.name.lowercase()}", onClick = { taps++ })
            }
        }
        Caption(text = "Disabled")
        FlowRow(horizontalArrangement = spacing) {
            ButtonKind.entries.forEach { kind ->
                KindButton(kind = kind, tag = "BTN-01-${kind.name.lowercase()}-disabled", onClick = {}, enabled = false)
            }
        }
        Caption(text = "With an icon")
        FlowRow(horizontalArrangement = spacing) {
            ButtonKind.entries.forEach { kind ->
                KindButton(kind = kind, tag = "BTN-01-${kind.name.lowercase()}-icon", onClick = { taps++ }, withIcon = true)
            }
        }
        Caption(text = "Taps: $taps")
    }
}
