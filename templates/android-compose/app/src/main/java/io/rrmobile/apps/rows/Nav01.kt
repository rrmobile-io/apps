// row: NAV-01
// title: Top app bars
package io.rrmobile.apps.rows

import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.material3.CenterAlignedTopAppBar
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LargeTopAppBar
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.MediumTopAppBar
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.unit.dp
import io.rrmobile.apps.R
import io.rrmobile.apps.ui.Caption
import io.rrmobile.apps.ui.FrameShape
import io.rrmobile.apps.ui.Element

private val NoInsets = WindowInsets(0, 0, 0, 0)

/** An outline around a bar that is shown on its own, so its edges are visible on the page. */
@Composable
private fun BarOutline(tag: String, content: @Composable () -> Unit) {
    Box(
        modifier = Modifier
            .fillMaxWidth()
            .clip(FrameShape)
            .border(width = 1.dp, color = MaterialTheme.colorScheme.outlineVariant, shape = FrameShape)
            .testTag(tag),
    ) {
        content()
    }
}

@Composable
private fun MenuButton() {
    IconButton(onClick = {}) {
        Icon(painter = painterResource(R.drawable.ic_menu), contentDescription = "Menu")
    }
}

@Composable
private fun BackButton() {
    IconButton(onClick = {}) {
        Icon(painter = painterResource(R.drawable.ic_arrow_back), contentDescription = "Back")
    }
}

@Composable
private fun SearchAndMore() {
    IconButton(onClick = {}) {
        Icon(painter = painterResource(R.drawable.ic_search), contentDescription = "Search")
    }
    IconButton(onClick = {}) {
        Icon(painter = painterResource(R.drawable.ic_more_vert), contentDescription = "More")
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun Nav01() {
    Element(id = "NAV-01", title = "Top app bars") {
        Caption(text = "TopAppBar")
        BarOutline(tag = "NAV-01-small") {
            TopAppBar(
                title = { Text(text = "Orders") },
                navigationIcon = { MenuButton() },
                actions = { SearchAndMore() },
                windowInsets = NoInsets,
            )
        }
        Caption(text = "CenterAlignedTopAppBar")
        BarOutline(tag = "NAV-01-center") {
            CenterAlignedTopAppBar(
                title = { Text(text = "Orders") },
                navigationIcon = { BackButton() },
                actions = { SearchAndMore() },
                windowInsets = NoInsets,
            )
        }
        Caption(text = "MediumTopAppBar")
        BarOutline(tag = "NAV-01-medium") {
            MediumTopAppBar(
                title = { Text(text = "Orders") },
                navigationIcon = { BackButton() },
                actions = { SearchAndMore() },
                windowInsets = NoInsets,
            )
        }
        Caption(text = "LargeTopAppBar")
        BarOutline(tag = "NAV-01-large") {
            LargeTopAppBar(
                title = { Text(text = "Orders") },
                navigationIcon = { BackButton() },
                actions = { SearchAndMore() },
                windowInsets = NoInsets,
            )
        }
    }
}
