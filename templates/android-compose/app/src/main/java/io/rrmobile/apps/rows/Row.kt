package io.rrmobile.apps.rows

import androidx.compose.runtime.Composable

/**
 * One row of the catalog. `Rows`, the list of those this app has, is written by
 * scripts/create.mjs, from the comments at the top of the files in this folder.
 *
 * @param ownScreen the row fills the screen and scrolls by itself, such as a long list
 */
class Row(
    val id: String,
    val title: String,
    val ownScreen: Boolean = false,
    val content: @Composable () -> Unit,
)
