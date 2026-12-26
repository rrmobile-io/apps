plugins {
    id("com.android.application")
}

android {
    namespace = "io.rrmobile.apps"
    // The published SDK asks an app to compile against Android API 37.1, whatever it is built with.
    compileSdk {
        version = release(37) {
            minorApiLevel = 1
        }
    }

    defaultConfig {
        applicationId = "io.rrmobile.apps.views"
        minSdk = 24
        targetSdk = {{targetSdk}}
        versionCode = 1
        versionName = "1.0"
        buildConfigField("String", "APP", "\"{{name}}\"")
        buildConfigField("String", "COLLECTOR_URL", "\"http://localhost:4100\"")
    }

    buildTypes {
        // What a user gets: shrunk and optimized by R8. The machine's debug key signs it, so that it
        // installs on an emulator. It is never published.
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"))
            signingConfig = signingConfigs.getByName("debug")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    buildFeatures {
        buildConfig = true
        viewBinding = true
    }
}

// Only release builds are tested, so there is no other.
androidComponents {
    beforeVariants(selector().withBuildType("debug")) { it.enable = false }
}

// Every library has the version it had when this app was approved: see locks/ beside the template.
dependencyLocking {
    lockMode = LockMode.STRICT
}
configurations.matching { it.name == "releaseRuntimeClasspath" || it.name == "releaseCompileClasspath" }
    .configureEach { resolutionStrategy.activateDependencyLocking() }

dependencies {
    // No Compose in this app, and so no reader of it: record-compose is left out.
    implementation("io.rrmobile.android:record:{{sdk}}")
    implementation("io.rrmobile.android:upload:{{sdk}}")

    implementation("androidx.appcompat:appcompat:{{appcompat}}")
    implementation("com.google.android.material:material:{{material}}")
    implementation("androidx.recyclerview:recyclerview:{{recyclerview}}")
    implementation("com.google.android.flexbox:flexbox:{{flexbox}}")
}
