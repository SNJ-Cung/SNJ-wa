plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "id.duawa.app"
    compileSdk = 35

    defaultConfig {
        applicationId = "id.duawa.app"
        minSdk = 26
        targetSdk = 35
        versionCode = 19
        versionName = "1.15.0"
    }

    val customDebugKeystore = System.getenv("DUAWA_KEYSTORE_PATH")?.let { file(it) }
    signingConfigs {
        getByName("debug") {
            if (customDebugKeystore != null && customDebugKeystore.exists()) {
                storeFile = customDebugKeystore
                storePassword = System.getenv("DUAWA_KEYSTORE_PASS") ?: "android"
                keyAlias = System.getenv("DUAWA_KEY_ALIAS") ?: "androiddebugkey"
                keyPassword = System.getenv("DUAWA_KEY_PASS") ?: "android"
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
        }
        getByName("debug") {
            signingConfig = signingConfigs.getByName("debug")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }

    buildFeatures {
        viewBinding = false
    }
}

dependencies {
    implementation("androidx.core:core-ktx:1.15.0")
    implementation("androidx.appcompat:appcompat:1.7.0")
    implementation("androidx.webkit:webkit:1.12.1")
}
