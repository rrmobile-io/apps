// row: SRF-01
// title: Surface
package io.rrmobile.apps.rows

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.CutCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import io.rrmobile.apps.ui.Caption
import io.rrmobile.apps.ui.Element

/** A small labelled surface, so one row can compare several variants. */
@Composable
private fun Swatch(
    label: String,
    modifier: Modifier = Modifier,
    shape: Shape = MaterialTheme.shapes.small,
    color: Color = MaterialTheme.colorScheme.surface,
    tonalElevation: Dp = 0.dp,
    shadowElevation: Dp = 0.dp,
    border: BorderStroke? = null,
) {
    Surface(
        modifier = modifier.size(width = 96.dp, height = 64.dp),
        shape = shape,
        color = color,
        tonalElevation = tonalElevation,
        shadowElevation = shadowElevation,
        border = border,
    ) {
        Box(contentAlignment = Alignment.Center) {
            Text(text = label, style = MaterialTheme.typography.labelMedium)
        }
    }
}

@Composable
fun Srf01() {
    Element(id = "SRF-01", title = "Surface") {
        val scheme = MaterialTheme.colorScheme
        val spacing = Arrangement.spacedBy(12.dp)

        Caption(text = "Colors. The text color follows the surface color")
        FlowRow(horizontalArrangement = spacing, verticalArrangement = spacing) {
            Swatch(label = "surface", border = BorderStroke(1.dp, scheme.outlineVariant))
            Swatch(label = "container", color = scheme.surfaceContainerHighest)
            Swatch(label = "primary", color = scheme.primary)
            Swatch(label = "tertiary", color = scheme.tertiary)
            Swatch(label = "error", color = scheme.errorContainer)
        }

        Caption(text = "Tonal elevation: 0, 3 and 8 dp")
        FlowRow(horizontalArrangement = spacing, verticalArrangement = spacing) {
            listOf(0, 3, 8).forEach { level ->
                Swatch(label = "$level dp", tonalElevation = level.dp, border = BorderStroke(1.dp, scheme.outlineVariant))
            }
        }

        Caption(text = "Shadow: 0, 4 and 12 dp")
        FlowRow(
            modifier = Modifier.padding(bottom = 8.dp),
            horizontalArrangement = spacing,
            verticalArrangement = spacing,
        ) {
            listOf(0, 4, 12).forEach { level ->
                Swatch(label = "$level dp", color = scheme.surfaceContainerLowest, shadowElevation = level.dp)
            }
        }

        Caption(text = "Shapes")
        FlowRow(horizontalArrangement = spacing, verticalArrangement = spacing) {
            Swatch(label = "small", color = scheme.surfaceContainerHighest, shape = MaterialTheme.shapes.small)
            Swatch(label = "extra large", color = scheme.surfaceContainerHighest, shape = MaterialTheme.shapes.extraLarge)
            Swatch(label = "circle", color = scheme.surfaceContainerHighest, shape = CircleShape)
            Swatch(label = "cut corner", color = scheme.surfaceContainerHighest, shape = CutCornerShape(16.dp))
        }

        Caption(text = "Border")
        FlowRow(horizontalArrangement = spacing, verticalArrangement = spacing) {
            Swatch(label = "1 dp", border = BorderStroke(1.dp, scheme.outline))
            Swatch(label = "4 dp", border = BorderStroke(4.dp, scheme.tertiary), shape = MaterialTheme.shapes.large)
        }

        var taps by rememberSaveable { mutableIntStateOf(0) }
        var selected by rememberSaveable { mutableStateOf(false) }
        var checked by rememberSaveable { mutableStateOf(true) }
        Caption(text = "Clickable, selectable and toggleable surfaces")
        FlowRow(horizontalArrangement = spacing, verticalArrangement = spacing) {
            Surface(
                onClick = { taps++ },
                modifier = Modifier.testTag("SRF-01-clickable"),
                shape = MaterialTheme.shapes.medium,
                color = scheme.secondaryContainer,
            ) {
                Text(text = "Taps: $taps", modifier = Modifier.padding(horizontal = 20.dp, vertical = 16.dp))
            }
            Surface(
                selected = selected,
                onClick = { selected = !selected },
                modifier = Modifier.testTag("SRF-01-selectable"),
                shape = MaterialTheme.shapes.medium,
                color = if (selected) scheme.tertiary else scheme.surfaceContainerHighest,
            ) {
                Text(
                    text = if (selected) "Selected" else "Not selected",
                    modifier = Modifier.padding(horizontal = 20.dp, vertical = 16.dp),
                )
            }
            Surface(
                checked = checked,
                onCheckedChange = { checked = it },
                modifier = Modifier.testTag("SRF-01-toggleable"),
                shape = MaterialTheme.shapes.medium,
                color = if (checked) scheme.primary else scheme.surfaceContainerHighest,
            ) {
                Text(text = if (checked) "On" else "Off", modifier = Modifier.padding(horizontal = 20.dp, vertical = 16.dp))
            }
        }
    }
}
