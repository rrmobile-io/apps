// row: TXT-01
// title: Text: type scale, color, alignment
package io.rrmobile.apps.rows

import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import io.rrmobile.apps.ui.Caption
import io.rrmobile.apps.ui.Element

private const val LongText =
    "The court sneaker returns in full-grain leather with a stitched cupsole, " +
        "a padded collar and waxed cotton laces. Made in small batches, numbered by hand."

@Composable
fun Txt01() {
    Element(id = "TXT-01", title = "Text: type scale, color, alignment") {
        val type = MaterialTheme.typography
        val styles = listOf(
            "displayLarge" to type.displayLarge,
            "displayMedium" to type.displayMedium,
            "displaySmall" to type.displaySmall,
            "headlineLarge" to type.headlineLarge,
            "headlineMedium" to type.headlineMedium,
            "headlineSmall" to type.headlineSmall,
            "titleLarge" to type.titleLarge,
            "titleMedium" to type.titleMedium,
            "titleSmall" to type.titleSmall,
            "bodyLarge" to type.bodyLarge,
            "bodyMedium" to type.bodyMedium,
            "bodySmall" to type.bodySmall,
            "labelLarge" to type.labelLarge,
            "labelMedium" to type.labelMedium,
            "labelSmall" to type.labelSmall,
        )
        styles.forEach { (name, style) ->
            Text(text = name, style = style, maxLines = 1, overflow = TextOverflow.Ellipsis)
        }

        Caption(text = "Colors")
        Text(text = "Primary", color = MaterialTheme.colorScheme.primary)
        Text(text = "Accent", color = MaterialTheme.colorScheme.tertiary)
        Text(text = "Muted", color = MaterialTheme.colorScheme.onSurfaceVariant)
        Text(text = "Error", color = MaterialTheme.colorScheme.error)

        Caption(text = "Alignment")
        Text(text = "Start", modifier = Modifier.fillMaxWidth(), textAlign = TextAlign.Start)
        Text(text = "Center", modifier = Modifier.fillMaxWidth(), textAlign = TextAlign.Center)
        Text(text = "End", modifier = Modifier.fillMaxWidth(), textAlign = TextAlign.End)
        Text(text = LongText, modifier = Modifier.fillMaxWidth(), textAlign = TextAlign.Justify)
    }
}
