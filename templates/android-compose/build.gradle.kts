// Kotlin is built into the Android Gradle plugin from version 9. An older one takes the Kotlin
// plugin, which app/build.gradle.kts applies.
plugins {
    id("com.android.application") version "{{agp}}" apply false
    id("org.jetbrains.kotlin.android") version "{{kotlin}}" apply false
    id("org.jetbrains.kotlin.plugin.compose") version "{{kotlin}}" apply false
}
