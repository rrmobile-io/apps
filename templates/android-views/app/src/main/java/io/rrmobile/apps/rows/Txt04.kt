// row: TXT-04
// title: TextView: several styles in one text
package io.rrmobile.apps.rows

import android.content.Context
import android.graphics.Typeface
import android.os.Build
import android.text.Layout
import android.text.SpannableString
import android.text.Spanned
import android.text.style.AlignmentSpan
import android.text.style.BackgroundColorSpan
import android.text.style.BulletSpan
import android.text.style.ForegroundColorSpan
import android.text.style.LeadingMarginSpan
import android.text.style.LineHeightSpan
import android.text.style.QuoteSpan
import android.text.style.RelativeSizeSpan
import android.text.style.StrikethroughSpan
import android.text.style.StyleSpan
import android.text.style.SubscriptSpan
import android.text.style.SuperscriptSpan
import android.text.style.TextAppearanceSpan
import android.text.style.TypefaceSpan
import android.text.style.UnderlineSpan
import android.view.View
import android.view.ViewGroup
import android.widget.TextView
import androidx.core.text.HtmlCompat
import io.rrmobile.apps.R
import io.rrmobile.apps.databinding.RowTxt04Binding
import io.rrmobile.apps.ui.dp
import io.rrmobile.apps.ui.sp
import io.rrmobile.apps.ui.themeColor
import kotlin.math.roundToInt
import com.google.android.material.R as MaterialR

fun Txt04(parent: ViewGroup): View {
    val row = RowTxt04Binding.inflate(parent.inflater, parent, false)
    Spans(row).put()
    row.txt04Html.text = HtmlCompat
        .fromHtml(parent.context.getString(R.string.txt_html), HtmlCompat.FROM_HTML_MODE_COMPACT)
        .trimEnd()
    return row.root
}

/** The texts are in the layout. This puts the spans on them. */
private class Spans(private val row: RowTxt04Binding) {

    private val context: Context = row.root.context
    private val accent = context.themeColor(MaterialR.attr.colorTertiary)
    private val highlight = context.themeColor(MaterialR.attr.colorTertiaryContainer)

    fun put() {
        severalStyles()
        paragraphs()
        eachSpanClass()
    }

    /** Many character spans in one string: the sentence of the Compose row, and two more parts. */
    private fun severalStyles() {
        Styled(row.txt04Styles.text)
            .on("bold", StyleSpan(Typeface.BOLD))
            .on("italic", StyleSpan(Typeface.ITALIC))
            .on("colored", ForegroundColorSpan(accent))
            .on("highlighted", BackgroundColorSpan(highlight))
            .on("underlined", UnderlineSpan())
            .on("struck through", StrikethroughSpan())
            .on("x2", SuperscriptSpan(), RelativeSizeSpan(0.625f), inner = "2")
            .on("H2O", SubscriptSpan(), RelativeSizeSpan(0.625f), inner = "2")
            .on("larger", RelativeSizeSpan(1.4f))
            .on("monospace", TypefaceSpan("monospace"))
            .into(row.txt04Styles)
    }

    /** Paragraph spans in one string: two bullets, a quote, an indent, a centered one, a tall one. */
    private fun paragraphs() {
        Styled(row.txt04Paragraphs.text)
            .onParagraph(0, bullet())
            .onParagraph(1, bullet())
            .onParagraph(2, quote())
            .onParagraph(3, LeadingMarginSpan.Standard(context.dp(28), 0))
            .onParagraph(4, AlignmentSpan.Standard(Layout.Alignment.ALIGN_CENTER))
            .onParagraph(5, lineHeight(context.sp(34f).roundToInt()))
            .into(row.txt04Paragraphs)
    }

    /** One sample for each span class, so each can be told apart. */
    private fun eachSpanClass() {
        Styled(row.txt04StyleBold.text).on("bold", StyleSpan(Typeface.BOLD)).into(row.txt04StyleBold)
        Styled(row.txt04StyleItalic.text).on("italic", StyleSpan(Typeface.ITALIC)).into(row.txt04StyleItalic)
        Styled(row.txt04Foreground.text).on("colored", ForegroundColorSpan(accent)).into(row.txt04Foreground)
        Styled(row.txt04Background.text).on("highlighted", BackgroundColorSpan(highlight)).into(row.txt04Background)
        Styled(row.txt04Underline.text).on("underlined", UnderlineSpan()).into(row.txt04Underline)
        Styled(row.txt04Strikethrough.text).on("struck through", StrikethroughSpan()).into(row.txt04Strikethrough)
        Styled(row.txt04Superscript.text).on("m2", SuperscriptSpan(), inner = "2").into(row.txt04Superscript)
        Styled(row.txt04Subscript.text).on("H2O", SubscriptSpan(), inner = "2").into(row.txt04Subscript)
        Styled(row.txt04RelativeSize.text).on("larger", RelativeSizeSpan(1.5f)).into(row.txt04RelativeSize)
        Styled(row.txt04Typeface.text).on("monospace", TypefaceSpan("monospace")).into(row.txt04Typeface)
        Styled(row.txt04TextAppearance.text)
            .on("text appearance", TextAppearanceSpan(context, R.style.TextAppearance_App_Txt_Span))
            .into(row.txt04TextAppearance)
        Styled(row.txt04Bullet.text).onParagraph(0, bullet()).onParagraph(1, bullet()).into(row.txt04Bullet)
        Styled(row.txt04Quote.text).onParagraph(0, quote()).into(row.txt04Quote)
        Styled(row.txt04LeadingMargin.text)
            .onParagraph(0, LeadingMarginSpan.Standard(context.dp(32), context.dp(12)))
            .into(row.txt04LeadingMargin)
        Styled(row.txt04Alignment.text)
            .onParagraph(0, AlignmentSpan.Standard(Layout.Alignment.ALIGN_OPPOSITE))
            .into(row.txt04Alignment)
        Styled(row.txt04LineHeight.text).onParagraph(0, lineHeight(context.sp(34f).roundToInt())).into(row.txt04LineHeight)
    }

    private fun bullet(): BulletSpan =
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            BulletSpan(context.dp(12), accent, context.dp(3))
        } else {
            BulletSpan(context.dp(12), accent)
        }

    private fun quote(): QuoteSpan =
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            QuoteSpan(accent, context.dp(3), context.dp(12))
        } else {
            QuoteSpan(accent)
        }

    /** A fixed line height. Before Android 10 the platform has no span class for it. */
    private fun lineHeight(height: Int): LineHeightSpan =
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            LineHeightSpan.Standard(height)
        } else {
            LineHeightSpan { _, _, _, _, _, metrics ->
                val extra = height - (metrics.descent - metrics.ascent)
                metrics.descent += extra
            }
        }
}

/**
 * The text of a view, to put spans on. The words stay as the layout wrote them; [on] and
 * [onParagraph] say which of them get a span, and [into] gives the text back to its view.
 */
private class Styled(source: CharSequence) {

    private val text = SpannableString(source)

    /**
     * Puts [spans] on the first place [part] stands in the text. When the letters to style
     * stand elsewhere too, [part] names the place and [inner] the letters inside it: the 2 of
     * "H2O".
     */
    fun on(part: String, vararg spans: Any, inner: String = part): Styled {
        val place = text.indexOf(part)
        val start = if (place < 0) -1 else text.indexOf(inner, place)
        if (start >= 0) {
            spans.forEach { text.setSpan(it, start, start + inner.length, Spanned.SPAN_EXCLUSIVE_EXCLUSIVE) }
        }
        return this
    }

    /** Puts [span] on the whole of paragraph number [index], counted from 0. */
    fun onParagraph(index: Int, span: Any): Styled {
        var start = 0
        repeat(index) { start = text.indexOf('\n', start) + 1 }
        val next = text.indexOf('\n', start)
        val end = if (next < 0) text.length else next + 1
        text.setSpan(span, start, end, Spanned.SPAN_EXCLUSIVE_EXCLUSIVE)
        return this
    }

    fun into(view: TextView) {
        view.text = text
    }
}
