package io.rrmobile.apps.rows

import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup

/**
 * One row of the catalog. `Rows`, the list of those this app has, is written by
 * scripts/create.mjs, from the comments at the top of the files in this folder.
 *
 * @param ownScreen the row fills the screen and scrolls by itself, such as a long list
 * @param create makes the row's view for this parent, and does not add it
 */
class Row(
    val id: String,
    val title: String,
    val ownScreen: Boolean = false,
    val create: (ViewGroup) -> View,
)

internal val ViewGroup.inflater: LayoutInflater get() = LayoutInflater.from(context)
