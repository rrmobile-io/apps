package io.rrmobile.apps.ui

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.runtime.Composable
import androidx.compose.ui.ExperimentalComposeUiApi
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.testTagsAsResourceId
import androidx.compose.ui.unit.dp
import io.rrmobile.apps.R
import io.rrmobile.apps.rows.Row

/** The list of the rows this app has. */
@Composable
fun HomeScreen(rows: List<Row>, onOpen: (Row) -> Unit) {
    Page(title = "Rows") {
        rows.forEach { row ->
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clickable { onOpen(row) }
                    .padding(horizontal = 24.dp, vertical = 12.dp)
                    .testTag("open-${row.id}"),
            ) {
                CodeChip(code = row.id)
                Spacer(Modifier.height(4.dp))
                Text(text = row.title, style = MaterialTheme.typography.bodyLarge)
            }
            HorizontalDivider()
        }
    }
}

/** One row on a screen of its own. */
@Composable
fun RowScreen(row: Row, onBack: () -> Unit) {
    if (row.ownScreen) {
        Page(title = row.id, onBack = onBack, scrolls = false) { row.content() }
    } else {
        Page(title = row.id, onBack = onBack) {
            Column(modifier = Modifier.padding(horizontal = 24.dp)) { row.content() }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class, ExperimentalComposeUiApi::class)
@Composable
private fun Page(
    title: String,
    onBack: (() -> Unit)? = null,
    scrolls: Boolean = true,
    content: @Composable () -> Unit,
) {
    Scaffold(
        // A test finds a view by its test tag from outside the app only with this.
        modifier = Modifier.semantics { testTagsAsResourceId = true },
        topBar = {
            TopAppBar(
                title = { Text(text = title) },
                navigationIcon = {
                    if (onBack != null) {
                        IconButton(onClick = onBack) {
                            Icon(painter = painterResource(R.drawable.ic_arrow_back), contentDescription = "Back")
                        }
                    }
                },
            )
        },
        containerColor = MaterialTheme.colorScheme.background,
    ) { padding ->
        val page = Modifier.fillMaxSize().padding(padding)
        Column(modifier = if (scrolls) page.imePadding().verticalScroll(rememberScrollState()) else page) {
            content()
            if (scrolls) Spacer(Modifier.height(32.dp))
        }
    }
}
