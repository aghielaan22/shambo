plugins {
    alias(libs.plugins.android.application)
    alias(libs.plugins.kotlin.compose)
    alias(libs.plugins.baselineprofile)
}

val optimizeRelease = providers.gradleProperty("shamboOptimizeRelease").map(String::toBoolean).orElse(false)

android {
    namespace = "com.aghielaan22.shambo"
    compileSdk {
        version = release(37)
    }

    defaultConfig {
        applicationId = "com.aghielaan22.shambo"
        minSdk = 28
        targetSdk = 37
        versionCode = 6
        versionName = "0.0.1-beta"

        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
    }

    buildTypes {
        release {
            optimization {
                enable = optimizeRelease.get()
                if (enable) packageScope = setOf("androidx.**", "kotlin.**", "kotlinx.**")
            }
        }
        // Benchmark builds get their own app id so measuring never replaces the installed launcher.
        configureEach {
            if (name == "nonMinifiedRelease" || name == "benchmarkRelease") applicationIdSuffix = ".benchmark"
        }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_11
        targetCompatibility = JavaVersion.VERSION_11
    }
    buildFeatures {
        compose = true
    }
}

dependencies {
    implementation(platform(libs.androidx.compose.bom))
    implementation(libs.androidx.activity.compose)
    implementation(libs.androidx.compose.material3)
    implementation(libs.androidx.compose.ui)
    implementation(libs.androidx.compose.ui.graphics)
    implementation(libs.androidx.compose.ui.tooling.preview)
    implementation(libs.androidx.core.ktx)
    implementation(libs.androidx.lifecycle.runtime.ktx)
    implementation(libs.androidx.lifecycle.runtime.compose)
    implementation("androidx.media3:media3-session:1.11.1")
    implementation(libs.androidx.exifinterface)
    implementation(libs.androidx.profileinstaller)
    implementation(libs.mlkit.barcode)
    implementation(libs.mlkit.image.labeling)
    implementation(libs.mlkit.text.recognition)
    baselineProfile(project(":baselineprofile"))
    testImplementation(libs.junit)
    androidTestImplementation(platform(libs.androidx.compose.bom))
    androidTestImplementation(libs.androidx.compose.ui.test.junit4)
    androidTestImplementation(libs.androidx.espresso.core)
    androidTestImplementation(libs.androidx.junit)
    debugImplementation(libs.androidx.compose.ui.test.manifest)
    debugImplementation(libs.androidx.compose.ui.tooling)
    implementation(libs.androidx.datastore.preferences)
    implementation(libs.androidx.glance.appwidget)
    implementation(libs.androidx.work.runtime.ktx)
}
