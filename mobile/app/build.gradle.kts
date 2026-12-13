plugins {
    alias(libs.plugins.android.application)
}

// Đặt trong mobile/gradle.properties hoặc ~/.gradle/gradle.properties:
//   BASE_URL_DEBUG=http://192.168.1.10:5000/api/v1/     (điện thoại thật: IP máy chạy backend)
//   BASE_URL_RELEASE=https://api.tendomain.com/api/v1/
val baseUrlDebug = (project.findProperty("BASE_URL_DEBUG") as String?)
    ?: "http://10.0.2.2:5000/api/v1/"
val baseUrlRelease = (project.findProperty("BASE_URL_RELEASE") as String?)
    ?: "https://api.yourdomain.com/api/v1/"

android {
    namespace = "com.els.app"
    compileSdk {
        version = release(36) {
            minorApiLevel = 1
        }
    }

    val examPolicyJson = rootProject.file("../shared/exam-question-policy.json").readText()
    val answerLimit = Regex("""maxAnswerLength"\s*:\s*(\d+)""").find(rootProject.file("../shared/exam-question-policy.json").readText())!!.groupValues[1]
    val maxDepartures = Regex("""maxDepartures"\s*:\s*(\d+)""").find(rootProject.file("../shared/exam-focus-policy.json").readText())!!.groupValues[1]
    val codesText = rootProject.file("../shared/application-codes.json").readText()
    fun appCode(name: String): String =
        Regex("\"" + name + "\"\\s*:\\s*(\\d+)").find(codesText)!!.groupValues[1]
    defaultConfig {
        buildConfigField("int", "MAX_EXAM_ANSWER_LENGTH", answerLimit)
        buildConfigField("String", "EXAM_QUESTION_POLICY", "\"${examPolicyJson.replace("\\", "\\\\").replace("\"", "\\\"").replace("\n", "\\n").replace("\r", "")}\"")
    }

    buildFeatures {
        buildConfig = true
    }

    defaultConfig {
        applicationId = "com.els.app"
        minSdk = 26
        targetSdk = 36
        versionCode = 1
        versionName = "1.0"
        buildConfigField("int", "MAX_EXAM_DEPARTURES", maxDepartures)
        buildConfigField("String", "CODE_WORD_NOT_FOUND", "\"${appCode("WORD_NOT_FOUND")}\"")
        buildConfigField("String", "CODE_DICTIONARY_QUERY_REQUIRED", "\"${appCode("DICTIONARY_QUERY_REQUIRED")}\"")
        buildConfigField("String", "CODE_DICTIONARY_QUERY_TOO_LONG", "\"${appCode("DICTIONARY_QUERY_TOO_LONG")}\"")
        buildConfigField("String", "CODE_DICTIONARY_QUERY_TOO_MANY_WORDS", "\"${appCode("DICTIONARY_QUERY_TOO_MANY_WORDS")}\"")

    }

    buildTypes {
        getByName("debug") {
            buildConfigField("String", "BASE_URL", "\"$baseUrlDebug\"")
        }
        release {
            buildConfigField("String", "BASE_URL", "\"$baseUrlRelease\"")
            optimization {
                enable = true   // đã sửa: bật minify/shrink cho bản release
            }
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17   // đã sửa: đồng bộ theo yêu cầu AGP 9
        targetCompatibility = JavaVersion.VERSION_17
    }
}

dependencies {
    implementation(libs.activity.ktx)
    // ------------------------------------------
    // 1. Thư viện cơ bản & Material Design UI
    // ------------------------------------------
    implementation(libs.appcompat)
    implementation(libs.constraintlayout)
    implementation(libs.material)


    // ------------------------------------------
    // 2. Lombok — PHẢI khai báo trước Room/MapStruct
    //    để annotation processor xử lý getter/setter trước
    // ------------------------------------------
    implementation("org.projectlombok:lombok:1.18.46")
    annotationProcessor("org.projectlombok:lombok:1.18.46")

    // ------------------------------------------
    // 3. Room Database (SQLite Offline) — dự án Java dùng annotationProcessor
    // ------------------------------------------
    val roomVersion = "2.8.4"
    implementation("androidx.room:room-runtime:$roomVersion")
    annotationProcessor("androidx.room:room-compiler:$roomVersion")

    // ------------------------------------------
    // 4. MapStruct — cần binding để tương thích với Lombok
    // ------------------------------------------
    implementation("org.mapstruct:mapstruct:1.6.3")
    annotationProcessor("org.mapstruct:mapstruct-processor:1.6.3")
    annotationProcessor("org.projectlombok:lombok-mapstruct-binding:0.2.0")

    // ------------------------------------------
    // 5. Retrofit API Client
    // ------------------------------------------
    implementation("com.squareup.retrofit2:retrofit:2.9.0")
    implementation("com.squareup.retrofit2:converter-gson:2.9.0")
    implementation("com.squareup.okhttp3:logging-interceptor:4.12.0")
}