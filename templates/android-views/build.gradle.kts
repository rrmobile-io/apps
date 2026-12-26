// Kotlin is built into the Android Gradle plugin from version 9. The Kotlin plugin is named here for
// its version only.
plugins {
    id("com.android.application") version "{{agp}}" apply false
    id("org.jetbrains.kotlin.android") version "{{kotlin}}" apply false
}
