// row: INP-01
// title: TextField
// masked: linen | 25 | AB12 | Standard delivery | RR-10482
package io.rrmobile.apps.rows

import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.TextField
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.input.KeyboardType
import io.rrmobile.apps.R
import io.rrmobile.apps.ui.Caption
import io.rrmobile.apps.ui.Element

@Composable
fun Inp01() {
    Element(id = "INP-01", title = "TextField") { FieldVariants(outlined = false, tagPrefix = "INP-01") }
}

/** Every decoration and state of a text field. */
@Composable
private fun FieldVariants(outlined: Boolean, tagPrefix: String) {
    var name by rememberSaveable { mutableStateOf("") }
    Caption(text = "Label and placeholder")
    DemoField(
        outlined = outlined,
        value = name,
        onValueChange = { name = it },
        label = "Full name",
        placeholder = "Robin Ashby",
        tag = "$tagPrefix-label",
    )

    var query by rememberSaveable { mutableStateOf("linen") }
    Caption(text = "Leading and trailing icon")
    DemoField(
        outlined = outlined,
        value = query,
        onValueChange = { query = it },
        label = "Find a product",
        leadingIcon = { Icon(painter = painterResource(R.drawable.ic_search), contentDescription = null) },
        trailingIcon = {
            if (query.isNotEmpty()) {
                IconButton(onClick = { query = "" }) {
                    Icon(painter = painterResource(R.drawable.ic_close), contentDescription = "Clear")
                }
            }
        },
        tag = "$tagPrefix-icons",
    )

    var amount by rememberSaveable { mutableStateOf("25") }
    Caption(text = "Prefix and suffix")
    DemoField(
        outlined = outlined,
        value = amount,
        onValueChange = { typed -> amount = typed.filter(Char::isDigit).take(4) },
        label = "Gift card amount",
        prefix = "$",
        suffix = ".00",
        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
        tag = "$tagPrefix-prefix",
    )

    var email by rememberSaveable { mutableStateOf("") }
    Caption(text = "Supporting text")
    DemoField(
        outlined = outlined,
        value = email,
        onValueChange = { email = it },
        label = "Email",
        supportingText = "Used for your receipt only.",
        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email),
        tag = "$tagPrefix-supporting",
    )

    var code by rememberSaveable { mutableStateOf("AB12") }
    val codeIsShort = code.length < 6
    Caption(text = "Error")
    DemoField(
        outlined = outlined,
        value = code,
        onValueChange = { code = it.take(6) },
        label = "Order code",
        supportingText = if (codeIsShort) "Enter all 6 characters" else "Looks right",
        isError = codeIsShort,
        trailingIcon = if (codeIsShort) {
            { Icon(painter = painterResource(R.drawable.ic_error), contentDescription = "Error") }
        } else {
            null
        },
        tag = "$tagPrefix-error",
    )

    Caption(text = "Disabled")
    DemoField(
        outlined = outlined,
        value = "Standard delivery",
        onValueChange = {},
        label = "Delivery",
        enabled = false,
        tag = "$tagPrefix-disabled",
    )

    Caption(text = "Read-only")
    DemoField(
        outlined = outlined,
        value = "RR-10482",
        onValueChange = {},
        label = "Order number",
        readOnly = true,
        tag = "$tagPrefix-readonly",
    )
}

/** One value-based field, filled or outlined, with the same slots either way. */
@Composable
private fun DemoField(
    outlined: Boolean,
    value: String,
    onValueChange: (String) -> Unit,
    label: String,
    tag: String,
    placeholder: String? = null,
    leadingIcon: (@Composable () -> Unit)? = null,
    trailingIcon: (@Composable () -> Unit)? = null,
    prefix: String? = null,
    suffix: String? = null,
    supportingText: String? = null,
    isError: Boolean = false,
    enabled: Boolean = true,
    readOnly: Boolean = false,
    keyboardOptions: KeyboardOptions = KeyboardOptions.Default,
) {
    val modifier = Modifier
        .fillMaxWidth()
        .testTag(tag)
    val labelSlot: @Composable () -> Unit = { Text(text = label) }
    val placeholderSlot: (@Composable () -> Unit)? = placeholder?.let { { Text(text = it) } }
    val prefixSlot: (@Composable () -> Unit)? = prefix?.let { { Text(text = it) } }
    val suffixSlot: (@Composable () -> Unit)? = suffix?.let { { Text(text = it) } }
    val supportingSlot: (@Composable () -> Unit)? = supportingText?.let { { Text(text = it) } }
    if (outlined) {
        OutlinedTextField(
            value = value,
            onValueChange = onValueChange,
            modifier = modifier,
            enabled = enabled,
            readOnly = readOnly,
            label = labelSlot,
            placeholder = placeholderSlot,
            leadingIcon = leadingIcon,
            trailingIcon = trailingIcon,
            prefix = prefixSlot,
            suffix = suffixSlot,
            supportingText = supportingSlot,
            isError = isError,
            keyboardOptions = keyboardOptions,
            singleLine = true,
        )
    } else {
        TextField(
            value = value,
            onValueChange = onValueChange,
            modifier = modifier,
            enabled = enabled,
            readOnly = readOnly,
            label = labelSlot,
            placeholder = placeholderSlot,
            leadingIcon = leadingIcon,
            trailingIcon = trailingIcon,
            prefix = prefixSlot,
            suffix = suffixSlot,
            supportingText = supportingSlot,
            isError = isError,
            keyboardOptions = keyboardOptions,
            singleLine = true,
        )
    }
}
