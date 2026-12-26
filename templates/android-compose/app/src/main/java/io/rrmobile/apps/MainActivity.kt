package io.rrmobile.apps

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import io.rrmobile.android.RRMobile
import io.rrmobile.apps.rows.Rows
import io.rrmobile.apps.ui.AppTheme
import io.rrmobile.apps.ui.HomeScreen
import io.rrmobile.apps.ui.RowScreen

/** What a test names in the launch intent to open one row: `--es row TXT-01`. */
private const val ROW = "row"

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        val row = intent.getStringExtra(ROW)
        // A test that asks for a row this app does not have must fail, and not record the list.
        require(row == null || Rows.any { it.id == row }) { "This app has no row $row" }
        setContent { AppTheme { Screens(first = row) } }
    }
}

@Composable
private fun Screens(first: String?) {
    var open by rememberSaveable { mutableStateOf(first) }
    val row = Rows.firstOrNull { it.id == open }
    LaunchedEffect(open) { RRMobile.setScreenName(open ?: "Rows") }
    BackHandler(enabled = row != null) { open = null }
    if (row == null) {
        HomeScreen(rows = Rows, onOpen = { open = it.id })
    } else {
        RowScreen(row = row, onBack = { open = null })
    }
}
