// row: GFX-01
// title: ImageView: pictures from resources
package io.rrmobile.apps.rows

import android.graphics.ColorMatrix
import android.graphics.ColorMatrixColorFilter
import android.graphics.LightingColorFilter
import android.graphics.Matrix
import android.view.View
import android.view.ViewGroup
import android.widget.ImageView
import androidx.core.view.doOnLayout
import io.rrmobile.apps.databinding.RowGfx01Binding

fun Gfx01(parent: ViewGroup): View {
    val row = RowGfx01Binding.inflate(parent.inflater, parent, false)
    // scaleType="matrix" draws the picture through a matrix of the app. This one shows it at
    // 70 percent of the frame's width, turned by 20 degrees around the frame's middle.
    row.gfx01ScaleMatrix.doOnLayout { view ->
        val image = view as ImageView
        val picture = image.drawable ?: return@doOnLayout
        val scale = image.width * 0.7f / picture.intrinsicWidth
        image.imageMatrix = Matrix().apply {
            setScale(scale, scale)
            postTranslate(
                (image.width - picture.intrinsicWidth * scale) / 2f,
                (image.height - picture.intrinsicHeight * scale) / 2f,
            )
            postRotate(20f, image.width / 2f, image.height / 2f)
        }
    }
    row.gfx01Alpha255.imageAlpha = 255
    row.gfx01Alpha153.imageAlpha = 153
    row.gfx01Alpha77.imageAlpha = 77
    row.gfx01Gray.colorFilter = ColorMatrixColorFilter(ColorMatrix().apply { setSaturation(0f) })
    row.gfx01Lighting.colorFilter = LightingColorFilter(0xFFB0B0B0.toInt(), 0xFF002040.toInt())
    return row.root
}
