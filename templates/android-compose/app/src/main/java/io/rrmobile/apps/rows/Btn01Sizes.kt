// row: BTN-01-SIZES
// title: Button: the expressive sizes and shapes
// needs: compose 1.13
package io.rrmobile.apps.rows

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.size
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import io.rrmobile.apps.R
import io.rrmobile.apps.ui.Caption
import io.rrmobile.apps.ui.Element

private val ButtonSizes: List<Pair<String, Dp>>
    get() = listOf(
        "Extra small" to ButtonDefaults.ExtraSmallContainerHeight,
        "Small" to ButtonDefaults.MinHeight,
        "Medium" to ButtonDefaults.MediumContainerHeight,
        "Large" to ButtonDefaults.LargeContainerHeight,
        "Extra large" to ButtonDefaults.ExtraLargeContainerHeight,
    )

@Composable
fun Btn01Sizes() {
    Element(id = "BTN-01-SIZES", title = "Button: the expressive sizes and shapes") {
        var taps by rememberSaveable { mutableIntStateOf(0) }
        val spacing = Arrangement.spacedBy(8.dp)

        Caption(text = "The five expressive sizes")
        Column(verticalArrangement = spacing) {
            ButtonSizes.forEach { (name, height) ->
                Button(
                    onClick = { taps++ },
                    modifier = Modifier
                        .heightIn(min = height)
                        .testTag("BTN-01-size-${name.lowercase().replace(' ', '-')}"),
                    shapes = ButtonDefaults.shapesFor(height),
                    contentPadding = ButtonDefaults.contentPaddingFor(height, hasStartIcon = true),
                ) {
                    Icon(
                        painter = painterResource(R.drawable.ic_shopping_bag),
                        contentDescription = null,
                        modifier = Modifier.size(ButtonDefaults.iconSizeFor(height)),
                    )
                    Spacer(Modifier.size(ButtonDefaults.iconSpacingFor(height)))
                    Text(text = name, style = ButtonDefaults.textStyleFor(height))
                }
            }
        }

        Caption(text = "Round and square. Hold one down: its corners change while it is pressed")
        Row(horizontalArrangement = spacing) {
            Button(
                onClick = { taps++ },
                modifier = Modifier.testTag("BTN-01-round"),
                shapes = ButtonDefaults.shapes(),
            ) { Text(text = "Round") }
            Button(
                onClick = { taps++ },
                modifier = Modifier.testTag("BTN-01-square"),
                shapes = ButtonDefaults.shapes(shape = ButtonDefaults.squareShape, pressedShape = ButtonDefaults.shape),
            ) { Text(text = "Square") }
            OutlinedButton(
                onClick = { taps++ },
                modifier = Modifier.testTag("BTN-01-square-outlined"),
                shapes = ButtonDefaults.shapes(shape = ButtonDefaults.squareShape, pressedShape = ButtonDefaults.shape),
            ) { Text(text = "Square") }
        }
    }
}
