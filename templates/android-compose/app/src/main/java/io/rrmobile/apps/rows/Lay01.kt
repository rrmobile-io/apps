// row: LAY-01
// title: Box
package io.rrmobile.apps.rows

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.dp
import io.rrmobile.apps.ui.Block
import io.rrmobile.apps.ui.Caption
import io.rrmobile.apps.ui.Element
import io.rrmobile.apps.ui.outlined

@Composable
fun Lay01() {
    Element(id = "LAY-01", title = "Box") {
        val alignments = listOf(
            "TopStart" to Alignment.TopStart,
            "TopCenter" to Alignment.TopCenter,
            "TopEnd" to Alignment.TopEnd,
            "CenterStart" to Alignment.CenterStart,
            "Center" to Alignment.Center,
            "CenterEnd" to Alignment.CenterEnd,
            "BottomStart" to Alignment.BottomStart,
            "BottomCenter" to Alignment.BottomCenter,
            "BottomEnd" to Alignment.BottomEnd,
        )
        Caption(text = "Nine children, each with its own alignment")
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .height(152.dp)
                .outlined()
                .padding(8.dp)
                .testTag("LAY-01-alignments"),
        ) {
            alignments.forEachIndexed { index, (name, alignment) ->
                Block(label = name, tone = index, modifier = Modifier.align(alignment))
            }
        }

        Caption(text = "Children overlap. The last one is drawn on top")
        Box(modifier = Modifier.testTag("LAY-01-overlap")) {
            Block(label = "1", tone = 0, modifier = Modifier.size(88.dp))
            Block(label = "2", tone = 1, modifier = Modifier.padding(start = 36.dp, top = 28.dp).size(88.dp))
            Block(label = "3", tone = 3, modifier = Modifier.padding(start = 72.dp, top = 56.dp).size(88.dp))
        }

        Caption(text = "matchParentSize. The background takes its size from the text")
        Box(modifier = Modifier.testTag("LAY-01-match")) {
            Box(
                modifier = Modifier
                    .matchParentSize()
                    .background(MaterialTheme.colorScheme.tertiaryContainer, MaterialTheme.shapes.small),
            )
            Text(
                text = "The box is as big as this text",
                modifier = Modifier.padding(horizontal = 16.dp, vertical = 12.dp),
                color = MaterialTheme.colorScheme.onTertiaryContainer,
            )
        }
    }
}
