package io.rrmobile.apps.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxScope
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.FlowRowScope
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.FilterChip
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp

/** The outline every framed sample shares. */
val FrameShape = RoundedCornerShape(16.dp)

/** A thin outline around a sample, so the space it takes is visible. */
@Composable
fun Modifier.outlined(): Modifier =
    border(width = 1.dp, color = MaterialTheme.colorScheme.outlineVariant, shape = MaterialTheme.shapes.small)

/**
 * A colored block with a short label: the thing most layout and scrolling rows arrange.
 *
 * @param tone picks one of four colors, so neighbors are easy to tell apart
 */
@Composable
fun Block(
    label: String,
    modifier: Modifier = Modifier,
    tone: Int = 0,
) {
    val scheme = MaterialTheme.colorScheme
    val (color, onColor) = when (tone.mod(4)) {
        0 -> scheme.primaryContainer to scheme.onPrimaryContainer
        1 -> scheme.tertiaryContainer to scheme.onTertiaryContainer
        2 -> scheme.secondary to scheme.onSecondary
        else -> scheme.inverseSurface to scheme.inverseOnSurface
    }
    Box(
        modifier = modifier
            .background(color = color, shape = MaterialTheme.shapes.small)
            .padding(horizontal = 8.dp, vertical = 4.dp),
        contentAlignment = Alignment.Center,
    ) {
        Text(
            text = label,
            color = onColor,
            style = MaterialTheme.typography.labelMedium,
            textAlign = TextAlign.Center,
        )
    }
}

/**
 * A row of chips where one is chosen: the switch most rows use to change a variant.
 *
 * @param tag each chip's test tag is this, a dash, and the option in lowercase
 */
@Composable
fun ChoiceChips(
    options: List<String>,
    selected: Int,
    onSelect: (Int) -> Unit,
    tag: String,
    modifier: Modifier = Modifier,
) {
    FlowRow(modifier = modifier, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        options.forEachIndexed { index, option ->
            FilterChip(
                selected = index == selected,
                onClick = { onSelect(index) },
                label = { Text(text = option) },
                modifier = Modifier.testTag("$tag-${option.lowercase().replace(' ', '-')}"),
            )
        }
    }
}

/** A wrapping row of [Tile]s. */
@Composable
fun Tiles(modifier: Modifier = Modifier, content: @Composable FlowRowScope.() -> Unit) {
    FlowRow(
        modifier = modifier,
        horizontalArrangement = Arrangement.spacedBy(12.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
        content = content,
    )
}

/**
 * One sample of a row that compares many variants: a box for the sample and its name under it.
 *
 * @param tag the test tag of the box, when a check needs to find this sample
 */
@Composable
fun Tile(
    label: String,
    modifier: Modifier = Modifier,
    width: Dp = 96.dp,
    height: Dp = 96.dp,
    tag: String? = null,
    content: @Composable BoxScope.() -> Unit,
) {
    Column(modifier = modifier.width(width), horizontalAlignment = Alignment.CenterHorizontally) {
        Box(
            modifier = Modifier
                .size(width = width, height = height)
                .then(if (tag != null) Modifier.testTag(tag) else Modifier),
            contentAlignment = Alignment.Center,
            content = content,
        )
        Spacer(Modifier.height(4.dp))
        Text(
            text = label,
            style = MaterialTheme.typography.labelSmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
            textAlign = TextAlign.Center,
        )
    }
}
