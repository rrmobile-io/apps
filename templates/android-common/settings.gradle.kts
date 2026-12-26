pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}

dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        // The SDK under test comes from where apps get it, and from nowhere else.
        exclusiveContent {
            forRepository { mavenCentral() }
            filter { includeGroupAndSubgroups("io.rrmobile") }
        }
        google()
        mavenCentral()
    }
}

rootProject.name = "{{name}}"
include(":app")
