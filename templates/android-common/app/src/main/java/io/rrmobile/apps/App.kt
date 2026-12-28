package io.rrmobile.apps

import android.app.Application
import android.util.Log
import io.rrmobile.android.RecordOptions
import io.rrmobile.android.upload.RRMobileUpload
import io.rrmobile.android.upload.UploadOptions

/** Records from the start, the way the SDK's guide says to set it up. */
class App : Application() {
    override fun onCreate() {
        super.onCreate()
        RRMobileUpload.start(
            this,
            UploadOptions(
                serverUrl = BuildConfig.COLLECTOR_URL + "/recordings/{recordingId}/events/ws",
                publicApiKey = "public_key_apps",
            ) {
                meta = mapOf("app" to BuildConfig.APP)
                record = RecordOptions {
                    errorHandler = { error -> Log.e("rrmobile-apps", "The SDK reported an error", error) }
                }
            },
        )
    }
}
