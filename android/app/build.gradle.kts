plugins {
    id("com.android.application")
}
android {
    namespace = "com.biofit.treino"
    compileSdk = 36
    defaultConfig {
        applicationId = "com.biofit.treino"
        minSdk = 29
        targetSdk = 35
        // O CI passa o número da execução, que sempre cresce: é o que faz o Android aceitar a atualização.
        val code = (System.getenv("APP_VERSION_CODE") ?: "1").toInt()
        versionCode = code
        versionName = "0.1.$code"
    }
    // Chave fixa de uso pessoal (senha no repositório de propósito, como no Plad): com a mesma assinatura, cada APK instala por cima do anterior.
    signingConfigs {
        create("biofit") { storeFile = rootProject.file("keystore/biofit.jks"); storePassword = "biofit-app"; keyAlias = "biofit"; keyPassword = "biofit-app" }
    }
    buildTypes {
        release {
            signingConfig = signingConfigs.getByName("biofit")
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"))
        }
    }
    compileOptions { sourceCompatibility = JavaVersion.VERSION_17; targetCompatibility = JavaVersion.VERSION_17 }
}
dependencies {
    implementation("com.google.androidbrowserhelper:androidbrowserhelper:2.6.2")
}
