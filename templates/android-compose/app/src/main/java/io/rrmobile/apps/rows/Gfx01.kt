// row: GFX-01
// title: Image from resources
package io.rrmobile.apps.rows

import androidx.compose.foundation.Image
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.BlendMode
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ColorFilter
import androidx.compose.ui.graphics.ColorMatrix
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.unit.dp
import io.rrmobile.apps.R
import io.rrmobile.apps.ui.Caption
import io.rrmobile.apps.ui.ChoiceChips
import io.rrmobile.apps.ui.Element
import io.rrmobile.apps.ui.Tile
import io.rrmobile.apps.ui.Tiles

private const val PATTERN = "Striped pattern with an orange disc and a black square"

@Composable
fun Gfx01() {
    Element(
        id = "GFX-01",
        title = "Image from resources",
        note = "Pictures that ship inside the app. The same PNG is used for every sample below, " +
            "so only the option under test changes.",
    ) {
        // The bitmap painter is shared by every sample. A vector painter is not: it keeps a
        // drawing of one size, so each sample that shows the vector asks for a painter of its own.
        val pattern = painterResource(R.drawable.catalog_pattern)
        val frame = Modifier.border(width = 1.dp, color = MaterialTheme.colorScheme.outlineVariant)

        Caption(text = "Three kinds of bundled image")
        Tiles {
            Tile(label = "PNG", tag = "GFX-01-png") {
                Image(painter = pattern, contentDescription = PATTERN)
            }
            Tile(label = "WebP", tag = "GFX-01-webp") {
                Image(
                    painter = painterResource(R.drawable.catalog_pattern_b),
                    contentDescription = "Striped pattern with a blue disc and a navy square",
                )
            }
            Tile(label = "Vector drawable", tag = "GFX-01-vector") {
                Image(
                    painter = painterResource(R.drawable.ic_launcher),
                    contentDescription = "Dark square with an orange disc",
                    modifier = Modifier.size(72.dp),
                )
            }
        }

        Caption(text = "Every ContentScale, in a square frame. The picture is wider than it is tall")
        val scales = listOf(
            "Fit" to ContentScale.Fit,
            "Crop" to ContentScale.Crop,
            "FillBounds" to ContentScale.FillBounds,
            "FillWidth" to ContentScale.FillWidth,
            "FillHeight" to ContentScale.FillHeight,
            "Inside" to ContentScale.Inside,
            "None" to ContentScale.None,
        )
        Tiles {
            scales.forEach { (name, scale) ->
                Tile(label = name, tag = "GFX-01-scale-${name.lowercase()}") {
                    Image(
                        painter = pattern,
                        contentDescription = null,
                        modifier = Modifier
                            .fillMaxSize()
                            .then(frame),
                        contentScale = scale,
                    )
                }
            }
        }
        Caption(text = "Inside and Fit differ only for a picture smaller than its frame: the 48 dp vector")
        Tiles {
            Tile(label = "Inside") {
                Image(
                    painter = painterResource(R.drawable.ic_launcher),
                    contentDescription = null,
                    modifier = Modifier
                        .fillMaxSize()
                        .then(frame),
                    contentScale = ContentScale.Inside,
                )
            }
            Tile(label = "Fit") {
                Image(
                    painter = painterResource(R.drawable.ic_launcher),
                    contentDescription = null,
                    modifier = Modifier
                        .fillMaxSize()
                        .then(frame),
                    contentScale = ContentScale.Fit,
                )
            }
        }

        Caption(text = "Alignment: the 48 dp vector with ContentScale.None in a wide frame")
        val alignments = listOf(
            "TopStart" to Alignment.TopStart,
            "Center" to Alignment.Center,
            "BottomEnd" to Alignment.BottomEnd,
        )
        var alignment by remember { mutableIntStateOf(0) }
        ChoiceChips(
            options = alignments.map { it.first },
            selected = alignment,
            onSelect = { alignment = it },
            tag = "GFX-01-alignment",
        )
        Spacer(Modifier.height(8.dp))
        Image(
            painter = painterResource(R.drawable.ic_launcher),
            contentDescription = null,
            modifier = Modifier
                .fillMaxWidth()
                .height(96.dp)
                .then(frame)
                .testTag("GFX-01-aligned"),
            alignment = alignments[alignment].second,
            contentScale = ContentScale.None,
        )

        Caption(text = "Alpha")
        Tiles {
            listOf(1f, 0.6f, 0.3f).forEach { alpha ->
                Tile(label = "alpha = $alpha", height = 64.dp) {
                    Image(painter = pattern, contentDescription = null, alpha = alpha)
                }
            }
        }

        Caption(text = "Color filter")
        Tiles {
            Tile(label = "Tint on a vector", height = 64.dp) {
                Image(
                    painter = painterResource(R.drawable.ic_shopping_bag),
                    contentDescription = "Bag",
                    modifier = Modifier.size(56.dp),
                    colorFilter = ColorFilter.tint(MaterialTheme.colorScheme.tertiary),
                )
            }
            Tile(label = "Tint, Multiply", height = 64.dp) {
                Image(
                    painter = pattern,
                    contentDescription = null,
                    colorFilter = ColorFilter.tint(Color(0xFF6FA8DC), BlendMode.Multiply),
                )
            }
            Tile(label = "Matrix: grayscale", height = 64.dp) {
                Image(
                    painter = pattern,
                    contentDescription = null,
                    colorFilter = ColorFilter.colorMatrix(ColorMatrix().apply { setToSaturation(0f) }),
                )
            }
            Tile(label = "Lighting", height = 64.dp) {
                Image(
                    painter = pattern,
                    contentDescription = null,
                    colorFilter = ColorFilter.lighting(multiply = Color(0xFFB0B0B0), add = Color(0xFF002040)),
                )
            }
        }
    }
}
