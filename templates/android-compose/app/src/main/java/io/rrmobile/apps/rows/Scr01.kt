// row: SCR-01
// title: LazyColumn
// screen: own
package io.rrmobile.apps.rows

import androidx.compose.foundation.ExperimentalFoundationApi
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.material3.ListItem
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedCard
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.unit.dp
import io.rrmobile.apps.R
import io.rrmobile.apps.ui.Block

private const val RowCount = 1000
private const val GroupSize = 50

/** The five kinds of row in the list. Each kind is its own content type, so rows are reused. */
private enum class RowKind { Plain, TwoLine, Picture, Card, Toggle }

/** 1,000 rows of five kinds, in groups of 50 with sticky headers, and with content padding. */
@OptIn(ExperimentalFoundationApi::class)
@Composable
fun Scr01() {
    // Rows that scroll away are disposed, so what the user turned on is kept outside the rows.
    val turnedOn = remember { mutableStateMapOf<Int, Boolean>() }
    LazyColumn(
        modifier = Modifier.fillMaxSize().testTag("SCR-01-list"),
        contentPadding = PaddingValues(horizontal = 16.dp, vertical = 8.dp),
        verticalArrangement = Arrangement.spacedBy(4.dp),
    ) {
        for (first in 1..RowCount step GroupSize) {
            stickyHeader(key = "header-$first", contentType = "header") {
                Text(
                    text = "Rows $first to ${first + GroupSize - 1}",
                    style = MaterialTheme.typography.labelLarge,
                    modifier = Modifier
                        .fillMaxWidth()
                        .background(MaterialTheme.colorScheme.surfaceContainerHigh, MaterialTheme.shapes.small)
                        .padding(horizontal = 12.dp, vertical = 8.dp)
                        .testTag("SCR-01-header-$first"),
                )
            }
            items(
                count = GroupSize,
                key = { first + it },
                contentType = { RowKind.entries[(first + it) % RowKind.entries.size] },
            ) { index ->
                val number = first + index
                LongListRow(
                    number = number,
                    checked = turnedOn[number] == true,
                    onCheckedChange = { turnedOn[number] = it },
                )
            }
        }
    }
}

/** Compose 1.13 has a newer ListItem beside this one, which Compose 1.10 does not have. */
@Suppress("DEPRECATION")
@Composable
private fun LongListRow(number: Int, checked: Boolean, onCheckedChange: (Boolean) -> Unit) {
    val tag = Modifier.testTag("SCR-01-row-$number")
    when (RowKind.entries[number % RowKind.entries.size]) {
        RowKind.Plain -> ListItem(headlineContent = { Text(text = "Row $number") }, modifier = tag)

        RowKind.TwoLine -> ListItem(
            headlineContent = { Text(text = "Row $number") },
            modifier = tag,
            supportingContent = { Text(text = "A row with a leading block and a second line") },
            leadingContent = { Block(label = "${number % 100}", tone = number, modifier = Modifier.size(40.dp)) },
        )

        RowKind.Picture -> ListItem(
            headlineContent = { Text(text = "Row $number") },
            modifier = tag,
            supportingContent = { Text(text = "A row with a picture") },
            leadingContent = {
                Image(
                    painter = painterResource(R.drawable.catalog_pattern),
                    contentDescription = null,
                    modifier = Modifier.size(56.dp).clip(MaterialTheme.shapes.small),
                    contentScale = ContentScale.Crop,
                )
            },
        )

        RowKind.Card -> OutlinedCard(modifier = tag.fillMaxWidth()) {
            Row(
                modifier = Modifier.padding(start = 16.dp, end = 8.dp, top = 4.dp, bottom = 4.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text(text = "Row $number: a card", modifier = Modifier.weight(1f))
                TextButton(onClick = {}) { Text(text = "Open") }
            }
        }

        RowKind.Toggle -> ListItem(
            headlineContent = { Text(text = "Row $number: a switch") },
            modifier = tag,
            trailingContent = { Switch(checked = checked, onCheckedChange = onCheckedChange) },
        )
    }
}
