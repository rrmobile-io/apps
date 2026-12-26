package io.rrmobile.apps

import android.os.Bundle
import android.view.LayoutInflater
import android.view.ViewGroup
import androidx.activity.OnBackPressedCallback
import androidx.activity.addCallback
import androidx.activity.enableEdgeToEdge
import androidx.appcompat.app.AppCompatActivity
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.updatePadding
import io.rrmobile.android.RRMobile
import io.rrmobile.android.rrIdentifier
import io.rrmobile.apps.databinding.HomeRowBinding
import io.rrmobile.apps.databinding.PageBinding
import io.rrmobile.apps.databinding.PageColumnBinding
import io.rrmobile.apps.rows.Row
import io.rrmobile.apps.rows.Rows

/** What a test names in the launch intent to open one row: `--es row TXT-01`. */
private const val ROW = "row"

class MainActivity : AppCompatActivity() {

    private lateinit var page: PageBinding
    private lateinit var back: OnBackPressedCallback
    private var open: Row? = null

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        page = PageBinding.inflate(layoutInflater)
        setContentView(page.root)
        keepClearOfTheBars()
        back = onBackPressedDispatcher.addCallback(this, enabled = false) { show(null) }
        page.toolbar.setNavigationOnClickListener { show(null) }

        val row = if (savedInstanceState == null) intent.getStringExtra(ROW) else savedInstanceState.getString(ROW)
        // A test that asks for a row this app does not have must fail, and not record the list.
        require(row == null || Rows.any { it.id == row }) { "This app has no row $row" }
        show(Rows.firstOrNull { it.id == row })
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        outState.putString(ROW, open?.id)
    }

    /** Puts one row on the screen, or the list of all of them. */
    private fun show(row: Row?) {
        open = row
        back.isEnabled = row != null
        RRMobile.setScreenName(row?.id ?: "Rows")
        page.toolbar.title = row?.id ?: "Rows"
        if (row == null) page.toolbar.navigationIcon = null else page.toolbar.setNavigationIcon(R.drawable.ic_arrow_back)
        page.content.removeAllViews()
        when {
            row == null -> column(padded = false) { parent -> Rows.forEach { addTo(parent, it) } }
            row.ownScreen -> page.content.addView(row.create(page.content))
            else -> column(padded = true) { it.addView(row.create(it)) }
        }
    }

    private fun column(padded: Boolean, fill: (ViewGroup) -> Unit) {
        val column = PageColumnBinding.inflate(layoutInflater, page.content, true).column
        if (!padded) column.updatePadding(left = 0, right = 0)
        fill(column)
    }

    private fun addTo(list: ViewGroup, row: Row) {
        val item = HomeRowBinding.inflate(LayoutInflater.from(list.context), list, true)
        item.homeRowCode.text = row.id
        item.homeRowTitle.text = row.title
        item.root.rrIdentifier("open-${row.id}")
        item.root.setOnClickListener { show(row) }
    }

    /** The app draws behind the system bars, and keeps what it shows clear of them and of the keyboard. */
    private fun keepClearOfTheBars() {
        ViewCompat.setOnApplyWindowInsetsListener(page.root) { root, insets ->
            val bars = insets.getInsets(WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout())
            val keyboard = insets.getInsets(WindowInsetsCompat.Type.ime())
            root.updatePadding(
                left = bars.left,
                top = bars.top,
                right = bars.right,
                bottom = maxOf(bars.bottom, keyboard.bottom),
            )
            insets
        }
    }
}
