// row: TXT-04
// title: Text: several styles in one string
package io.rrmobile.apps.rows

import androidx.compose.foundation.layout.height
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.text.ParagraphStyle
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.BaselineShift
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.unit.sp
import io.rrmobile.apps.ui.Element

@Composable
fun Txt04() {
    Element(id = "TXT-04", title = "Text: several styles in one string") {
        val accent = MaterialTheme.colorScheme.tertiary
        val highlight = MaterialTheme.colorScheme.tertiaryContainer
        val text = buildAnnotatedString {
            append("Normal, ")
            withStyle(SpanStyle(fontWeight = FontWeight.Bold)) { append("bold") }
            append(", ")
            withStyle(SpanStyle(fontStyle = FontStyle.Italic)) { append("italic") }
            append(", ")
            withStyle(SpanStyle(color = accent)) { append("colored") }
            append(", ")
            withStyle(SpanStyle(background = highlight)) { append("highlighted") }
            append(", ")
            withStyle(SpanStyle(textDecoration = TextDecoration.Underline)) { append("underlined") }
            append(", ")
            withStyle(SpanStyle(textDecoration = TextDecoration.LineThrough)) { append("struck through") }
            append(", x")
            withStyle(SpanStyle(baselineShift = BaselineShift.Superscript, fontSize = 10.sp)) { append("2") }
            append(" and H")
            withStyle(SpanStyle(baselineShift = BaselineShift.Subscript, fontSize = 10.sp)) { append("2") }
            append("O.")
            withStyle(ParagraphStyle(textAlign = TextAlign.End, lineHeight = 28.sp)) {
                append("A second paragraph, aligned to the end with its own line height.")
            }
        }
        Text(text = text)
    }
}
