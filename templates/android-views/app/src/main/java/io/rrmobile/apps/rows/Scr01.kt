// row: SCR-01
// title: RecyclerView
// screen: own
package io.rrmobile.apps.rows

import android.content.Context
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.Rect
import android.graphics.RectF
import android.graphics.Typeface
import android.text.TextPaint
import android.util.TypedValue
import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import androidx.recyclerview.widget.RecyclerView
import io.rrmobile.apps.databinding.RowScr01Binding
import io.rrmobile.apps.databinding.RowScr01CardBinding
import io.rrmobile.apps.databinding.RowScr01PhotoBinding
import io.rrmobile.apps.databinding.RowScr01PlainBinding
import io.rrmobile.apps.databinding.RowScr01SwitchBinding
import io.rrmobile.apps.databinding.RowScr01TwoLineBinding
import io.rrmobile.apps.ui.dp
import io.rrmobile.apps.ui.themeColor
import com.google.android.material.R as MaterialR

private const val RowCount = 1000
private const val GroupSize = 50

/** The five kinds of row in the list. Each is a view type of its own, so views are reused within a kind. */
private enum class RowKind { Plain, TwoLine, Photo, Card, Toggle }

/** 1,000 rows of five kinds, in groups of 50 with headers that stay at the top, and with padding. */
fun Scr01(parent: ViewGroup): View {
    val list = RowScr01Binding.inflate(parent.inflater, parent, false).root
    list.addItemDecoration(GroupHeaderDecoration(list.context))
    list.adapter = LongListAdapter()
    return list
}

private class LongListAdapter : RecyclerView.Adapter<RecyclerView.ViewHolder>() {

    /** Rows that scroll away lose their views, so what the user turned on is kept outside them. */
    private val turnedOn = mutableSetOf<Int>()

    class PlainHolder(val binding: RowScr01PlainBinding) : RecyclerView.ViewHolder(binding.root)
    class TwoLineHolder(val binding: RowScr01TwoLineBinding) : RecyclerView.ViewHolder(binding.root)
    class PhotoHolder(val binding: RowScr01PhotoBinding) : RecyclerView.ViewHolder(binding.root)
    class CardHolder(val binding: RowScr01CardBinding) : RecyclerView.ViewHolder(binding.root)
    class ToggleHolder(val binding: RowScr01SwitchBinding) : RecyclerView.ViewHolder(binding.root)

    override fun getItemCount(): Int = RowCount

    /** Row numbers start at 1. */
    private fun kind(position: Int): RowKind = RowKind.entries[(position + 1) % RowKind.entries.size]

    override fun getItemViewType(position: Int): Int = kind(position).ordinal

    override fun onCreateViewHolder(parent: ViewGroup, viewType: Int): RecyclerView.ViewHolder {
        val inflater = LayoutInflater.from(parent.context)
        return when (RowKind.entries[viewType]) {
            RowKind.Plain -> PlainHolder(RowScr01PlainBinding.inflate(inflater, parent, false))
            RowKind.TwoLine -> TwoLineHolder(RowScr01TwoLineBinding.inflate(inflater, parent, false))
            RowKind.Photo -> PhotoHolder(RowScr01PhotoBinding.inflate(inflater, parent, false))
            RowKind.Card -> CardHolder(RowScr01CardBinding.inflate(inflater, parent, false))
            RowKind.Toggle -> ToggleHolder(RowScr01SwitchBinding.inflate(inflater, parent, false))
        }
    }

    override fun onBindViewHolder(holder: RecyclerView.ViewHolder, position: Int) {
        val number = position + 1
        when (holder) {
            is PlainHolder -> holder.binding.scr01Row.text = "Row $number"

            is TwoLineHolder -> {
                holder.binding.scr01RowBlock.text = "${number % 100}"
                holder.binding.scr01RowBlock.tone = number
                holder.binding.scr01RowTitle.text = "Row $number"
            }

            is PhotoHolder -> holder.binding.scr01RowTitle.text = "Row $number"

            is CardHolder -> holder.binding.scr01RowTitle.text = "Row $number: a card"

            is ToggleHolder -> {
                holder.binding.scr01RowTitle.text = "Row $number: a switch"
                val switch = holder.binding.scr01RowSwitch
                // The view was another row's a moment ago: its listener must not hear this row's state being set.
                switch.setOnCheckedChangeListener(null)
                switch.isChecked = number in turnedOn
                switch.setOnCheckedChangeListener { _, checked ->
                    if (checked) turnedOn += number else turnedOn -= number
                }
            }
        }
    }
}

/**
 * Leaves room for a header before the first row of each group of 50, and draws the headers. The
 * header of the group at the leading edge stays at that edge until the next header pushes it out.
 * It also puts the small gap between rows.
 */
private class GroupHeaderDecoration(context: Context) : RecyclerView.ItemDecoration() {

    private val height = context.dp(36)
    private val gap = context.dp(4)
    private val corner = context.dp(10f)
    private val textInset = context.dp(12f)
    private val bounds = RectF()
    private val background = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = context.themeColor(MaterialR.attr.colorSurfaceContainerHigh)
    }
    private val text = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
        color = context.themeColor(MaterialR.attr.colorOnSurface)
        textSize = TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_SP, 14f, context.resources.displayMetrics)
        typeface = Typeface.create("sans-serif-medium", Typeface.NORMAL)
    }

    override fun getItemOffsets(outRect: Rect, view: View, parent: RecyclerView, state: RecyclerView.State) {
        val position = parent.getChildAdapterPosition(view)
        if (position == RecyclerView.NO_POSITION) return
        val header = if (position % GroupSize == 0) height + gap else 0
        outRect.set(0, header, 0, gap)
    }

    /** Drawn after the rows, so the rows pass under a header that stays at the edge. */
    override fun onDrawOver(canvas: Canvas, parent: RecyclerView, state: RecyclerView.State) {
        // Where the header of each group that starts on screen lies when nothing holds it.
        var edgeRow = RecyclerView.NO_POSITION
        val natural = HashMap<Int, Float>()
        for (index in 0 until parent.childCount) {
            val row = parent.getChildAt(index)
            val position = parent.getChildAdapterPosition(row)
            if (position == RecyclerView.NO_POSITION) continue
            if (edgeRow == RecyclerView.NO_POSITION || position < edgeRow) edgeRow = position
            if (position % GroupSize == 0) {
                natural[position / GroupSize] = row.top - gap - height + row.translationY
            }
        }
        if (edgeRow == RecyclerView.NO_POSITION) return

        // The group of the row at the leading edge: its header stays at that edge.
        val held = edgeRow / GroupSize
        val next = natural[held + 1]
        val heldAt = minOf(maxOf(natural[held] ?: 0f, 0f), next?.minus(height + gap) ?: Float.POSITIVE_INFINITY)
        for ((group, top) in natural) if (group != held) drawHeader(canvas, parent, group, top)
        drawHeader(canvas, parent, held, heldAt)
    }

    private fun drawHeader(canvas: Canvas, parent: RecyclerView, group: Int, top: Float) {
        val first = group * GroupSize + 1
        val title = "Rows $first to ${first + GroupSize - 1}"
        bounds.set(parent.paddingLeft.toFloat(), top, (parent.width - parent.paddingRight).toFloat(), top + height)
        canvas.drawRoundRect(bounds, corner, corner, background)
        val rightToLeft = parent.layoutDirection == View.LAYOUT_DIRECTION_RTL
        val x = if (rightToLeft) bounds.right - textInset - text.measureText(title) else bounds.left + textInset
        val baseline = bounds.centerY() - (text.descent() + text.ascent()) / 2
        canvas.drawText(title, x, baseline, text)
    }
}
