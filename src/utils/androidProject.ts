import JSZip from 'jszip';
import type {AndroidExportConfig, ScreeningSettings} from '../types';

export interface AndroidProjectFile {
  path: string;
  label: string;
  content: string;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, "\\'");
}

function escapeKotlinString(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\$/g, '\\$');
}

export function buildAndroidProjectFiles(
  config: AndroidExportConfig,
  settings: ScreeningSettings,
): AndroidProjectFile[] {
  const pkg = config.packageId.trim() || 'com.sumya.autoaccept';
  const pkgPath = pkg.replace(/\./g, '/');
  const label = config.appLabel.trim() || 'SUMYA AUTO ACCEPT';
  const xmlLabel = escapeXml(label);
  const ktLabel = escapeKotlinString(label);
  const versionName = config.versionName.trim() || '1.0.0';
  const versionCode = Number.isInteger(config.versionCode) && config.versionCode > 0 ? config.versionCode : 1;

  const settingsGradle = `pluginManagement {
    repositories {
        google {
            content {
                includeGroupByRegex("com\\\\.android.*")
                includeGroupByRegex("com\\\\.google.*")
                includeGroupByRegex("androidx.*")
            }
        }
        mavenCentral()
        gradlePluginPortal()
    }
}

dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
    }
}

rootProject.name = "SumyaAutoAccept"
include(":app")
`;

  const rootBuildGradle = `plugins {
    id("com.android.application") version "8.7.3" apply false
    id("org.jetbrains.kotlin.android") version "2.0.21" apply false
}
`;

  const gradleProperties = `org.gradle.jvmargs=-Xmx2048m -Dfile.encoding=UTF-8
android.useAndroidX=true
kotlin.code.style=official
android.nonTransitiveRClass=true
`;

  const gradleWrapperProperties = `distributionBase=GRADLE_USER_HOME
distributionPath=wrapper/dists
distributionUrl=https\\://services.gradle.org/distributions/gradle-8.9-bin.zip
networkTimeout=10000
validateDistributionUrl=true
zipStoreBase=GRADLE_USER_HOME
zipStorePath=wrapper/dists
`;

  const appBuildGradle = `plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "${pkg}"
    compileSdk = 35

    defaultConfig {
        applicationId = "${pkg}"
        minSdk = 26
        targetSdk = 35
        versionCode = ${versionCode}
        versionName = "${escapeKotlinString(versionName)}"
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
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
        viewBinding = true
    }
}

dependencies {
    implementation("androidx.core:core-ktx:1.15.0")
    implementation("androidx.appcompat:appcompat:1.7.0")
    implementation("com.google.android.material:material:1.12.0")
}
`;

  const manifestXml = `<manifest xmlns:android="http://schemas.android.com/apk/res/android">
    <application
        android:allowBackup="true"
        android:icon="@drawable/ic_launcher_vector"
        android:label="@string/app_name"
        android:roundIcon="@drawable/ic_launcher_vector"
        android:supportsRtl="true"
        android:theme="@style/Theme.SumyaAutoAccept">
        <activity
            android:name=".MainActivity"
            android:exported="true">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>
    </application>
</manifest>
`;

  const launcherVectorXml = `<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="108dp"
    android:height="108dp"
    android:viewportWidth="108"
    android:viewportHeight="108">
    <path
        android:fillColor="#090B0E"
        android:pathData="M0,0h108v108h-108z" />
    <path
        android:pathData="M54,24a30,30 0 1,0 0,60a30,30 0 1,0 0,-60"
        android:strokeWidth="4"
        android:strokeColor="#3D22E584" />
    <path
        android:pathData="M40,54.5L50,64.5L69,44"
        android:strokeWidth="7"
        android:strokeColor="#22E584"
        android:strokeLineCap="round"
        android:strokeLineJoin="round" />
</vector>
`;

  const colorsXml = `<resources>
    <color name="bg_canvas">#090B0E</color>
    <color name="bg_surface">#11151B</color>
    <color name="bg_input">#181E27</color>
    <color name="border_hairline">#222B38</color>
    <color name="text_primary">#F3F6FA</color>
    <color name="text_muted">#94A3B8</color>
    <color name="neon_primary">#22E584</color>
    <color name="neon_on_primary">#05130B</color>
    <color name="status_warning">#F59E0B</color>
    <color name="status_skip">#F43F5E</color>
</resources>
`;

  const stringsXml = `<resources>
    <string name="app_name">${xmlLabel}</string>
    <string name="screening_on">Screening On</string>
    <string name="screening_off">Screening Off</string>
    <string name="notice_local_only">Local fare and pickup-distance screening only. Does not automatically accept rides in Uber, Ola, Rapido, or other third-party apps.</string>
</resources>
`;

  const themesXml = `<resources>
    <style name="Theme.SumyaAutoAccept" parent="Theme.Material3.Dark.NoActionBar">
        <item name="android:windowBackground">@color/bg_canvas</item>
        <item name="android:statusBarColor">@color/bg_canvas</item>
        <item name="android:navigationBarColor">@color/bg_canvas</item>
        <item name="colorPrimary">@color/neon_primary</item>
        <item name="colorOnPrimary">@color/neon_on_primary</item>
        <item name="colorSurface">@color/bg_surface</item>
        <item name="colorOnSurface">@color/text_primary</item>
    </style>
</resources>
`;

  const activityMainXml = `<?xml version="1.0" encoding="utf-8"?>
<ScrollView xmlns:android="http://schemas.android.com/apk/res/android"
    xmlns:app="http://schemas.android.com/apk/res-auto"
    android:layout_width="match_parent"
    android:layout_height="match_parent"
    android:background="@color/bg_canvas"
    android:fillViewport="true">

    <LinearLayout
        android:layout_width="match_parent"
        android:layout_height="wrap_content"
        android:orientation="vertical"
        android:padding="20dp">

        <TextView
            android:id="@+id/tvTitle"
            android:layout_width="wrap_content"
            android:layout_height="wrap_content"
            android:text="@string/app_name"
            android:textColor="@color/text_primary"
            android:textSize="22sp"
            android:textStyle="bold" />

        <TextView
            android:id="@+id/tvSubtitle"
            android:layout_width="match_parent"
            android:layout_height="wrap_content"
            android:layout_marginTop="4dp"
            android:text="Local ride fare and pickup screener"
            android:textColor="@color/text_muted"
            android:textSize="13sp" />

        <LinearLayout
            android:layout_width="match_parent"
            android:layout_height="wrap_content"
            android:layout_marginTop="16dp"
            android:background="@color/bg_surface"
            android:orientation="vertical"
            android:padding="16dp">

            <com.google.android.material.materialswitch.MaterialSwitch
                android:id="@+id/switchScreening"
                android:layout_width="match_parent"
                android:layout_height="wrap_content"
                android:checked="${settings.enabled}"
                android:minHeight="48dp"
                android:text="${settings.enabled ? 'Screening On' : 'Screening Off'}"
                android:textColor="@color/text_primary"
                android:textSize="17sp"
                android:textStyle="bold" />

            <LinearLayout
                android:layout_width="match_parent"
                android:layout_height="wrap_content"
                android:layout_marginTop="12dp"
                android:orientation="horizontal">

                <EditText
                    android:id="@+id/etMinFare"
                    android:layout_width="0dp"
                    android:layout_height="48dp"
                    android:layout_weight="1"
                    android:background="@color/bg_input"
                    android:hint="Min ₹"
                    android:inputType="numberDecimal"
                    android:paddingHorizontal="12dp"
                    android:text="${settings.minFare}"
                    android:textColor="@color/text_primary"
                    android:textColorHint="@color/text_muted" />

                <Space
                    android:layout_width="8dp"
                    android:layout_height="1dp" />

                <EditText
                    android:id="@+id/etMaxPickup"
                    android:layout_width="0dp"
                    android:layout_height="48dp"
                    android:layout_weight="1"
                    android:background="@color/bg_input"
                    android:hint="Max km"
                    android:inputType="numberDecimal"
                    android:paddingHorizontal="12dp"
                    android:text="${settings.maxPickupKm}"
                    android:textColor="@color/text_primary"
                    android:textColorHint="@color/text_muted" />

                <Space
                    android:layout_width="8dp"
                    android:layout_height="1dp" />

                <EditText
                    android:id="@+id/etMinRate"
                    android:layout_width="0dp"
                    android:layout_height="48dp"
                    android:layout_weight="1"
                    android:background="@color/bg_input"
                    android:hint="Min ₹/km"
                    android:inputType="numberDecimal"
                    android:paddingHorizontal="12dp"
                    android:text="${settings.minFarePerKm}"
                    android:textColor="@color/text_primary"
                    android:textColorHint="@color/text_muted" />
            </LinearLayout>

            <com.google.android.material.materialswitch.MaterialSwitch
                android:id="@+id/switchSound"
                android:layout_width="match_parent"
                android:layout_height="wrap_content"
                android:layout_marginTop="8dp"
                android:checked="${settings.soundEnabled}"
                android:minHeight="48dp"
                android:text="Notification beep"
                android:textColor="@color/text_muted"
                android:textSize="14sp" />
        </LinearLayout>

        <LinearLayout
            android:layout_width="match_parent"
            android:layout_height="wrap_content"
            android:layout_marginTop="14dp"
            android:background="@color/bg_surface"
            android:orientation="vertical"
            android:padding="16dp">

            <TextView
                android:layout_width="wrap_content"
                android:layout_height="wrap_content"
                android:text="Daily Earnings Goal"
                android:textColor="@color/text_muted"
                android:textSize="13sp" />

            <TextView
                android:id="@+id/tvEarnings"
                android:layout_width="wrap_content"
                android:layout_height="wrap_content"
                android:layout_marginTop="4dp"
                android:text="₹0 / ₹${settings.dailyGoal}"
                android:textColor="@color/neon_primary"
                android:textSize="26sp"
                android:textStyle="bold" />

            <ProgressBar
                android:id="@+id/progressGoal"
                style="?android:attr/progressBarStyleHorizontal"
                android:layout_width="match_parent"
                android:layout_height="8dp"
                android:layout_marginTop="10dp"
                android:max="100"
                android:progress="0"
                android:progressTint="@color/neon_primary" />

            <EditText
                android:id="@+id/etDailyGoal"
                android:layout_width="match_parent"
                android:layout_height="48dp"
                android:layout_marginTop="10dp"
                android:background="@color/bg_input"
                android:hint="Daily goal (₹)"
                android:inputType="number"
                android:paddingHorizontal="12dp"
                android:text="${settings.dailyGoal}"
                android:textColor="@color/text_primary"
                android:textColorHint="@color/text_muted" />
        </LinearLayout>

        <LinearLayout
            android:layout_width="match_parent"
            android:layout_height="wrap_content"
            android:layout_marginTop="14dp"
            android:background="@color/bg_surface"
            android:orientation="vertical"
            android:padding="16dp">

            <TextView
                android:layout_width="wrap_content"
                android:layout_height="wrap_content"
                android:text="Manual Ride Entry"
                android:textColor="@color/text_primary"
                android:textSize="16sp"
                android:textStyle="bold" />

            <Spinner
                android:id="@+id/spinnerPlatform"
                android:layout_width="match_parent"
                android:layout_height="48dp"
                android:layout_marginTop="10dp"
                android:background="@color/bg_input"
                android:paddingHorizontal="12dp" />

            <LinearLayout
                android:layout_width="match_parent"
                android:layout_height="wrap_content"
                android:layout_marginTop="8dp"
                android:orientation="horizontal">

                <EditText
                    android:id="@+id/etFare"
                    android:layout_width="0dp"
                    android:layout_height="48dp"
                    android:layout_weight="1"
                    android:background="@color/bg_input"
                    android:hint="Fare (₹)"
                    android:inputType="numberDecimal"
                    android:paddingHorizontal="12dp"
                    android:textColor="@color/text_primary"
                    android:textColorHint="@color/text_muted" />

                <Space
                    android:layout_width="8dp"
                    android:layout_height="1dp" />

                <EditText
                    android:id="@+id/etPickup"
                    android:layout_width="0dp"
                    android:layout_height="48dp"
                    android:layout_weight="1"
                    android:background="@color/bg_input"
                    android:hint="Pickup km"
                    android:inputType="numberDecimal"
                    android:paddingHorizontal="12dp"
                    android:textColor="@color/text_primary"
                    android:textColorHint="@color/text_muted" />

                <Space
                    android:layout_width="8dp"
                    android:layout_height="1dp" />

                <EditText
                    android:id="@+id/etTrip"
                    android:layout_width="0dp"
                    android:layout_height="48dp"
                    android:layout_weight="1"
                    android:background="@color/bg_input"
                    android:hint="Trip km"
                    android:inputType="numberDecimal"
                    android:paddingHorizontal="12dp"
                    android:textColor="@color/text_primary"
                    android:textColorHint="@color/text_muted" />
            </LinearLayout>

            <TextView
                android:id="@+id/tvVerdict"
                android:layout_width="match_parent"
                android:layout_height="wrap_content"
                android:layout_marginTop="10dp"
                android:text="Enter fare and distance to check rules."
                android:textColor="@color/text_muted"
                android:textSize="13sp" />

            <LinearLayout
                android:layout_width="match_parent"
                android:layout_height="wrap_content"
                android:layout_marginTop="12dp"
                android:orientation="horizontal">

                <com.google.android.material.button.MaterialButton
                    android:id="@+id/btnScreen"
                    android:layout_width="0dp"
                    android:layout_height="48dp"
                    android:layout_weight="1"
                    android:text="Screen &amp; Log"
                    android:textColor="@color/neon_on_primary"
                    app:backgroundTint="@color/neon_primary" />

                <Space
                    android:layout_width="8dp"
                    android:layout_height="1dp" />

                <com.google.android.material.button.MaterialButton
                    android:id="@+id/btnSimulate"
                    style="@style/Widget.Material3.Button.OutlinedButton"
                    android:layout_width="0dp"
                    android:layout_height="48dp"
                    android:layout_weight="1"
                    android:text="Test Alert"
                    android:textColor="@color/text_primary" />
            </LinearLayout>
        </LinearLayout>

        <LinearLayout
            android:layout_width="match_parent"
            android:layout_height="wrap_content"
            android:layout_marginTop="14dp"
            android:background="@color/bg_surface"
            android:orientation="vertical"
            android:padding="16dp">

            <TextView
                android:layout_width="wrap_content"
                android:layout_height="wrap_content"
                android:text="Ride History"
                android:textColor="@color/text_primary"
                android:textSize="16sp"
                android:textStyle="bold" />

            <TextView
                android:id="@+id/tvHistory"
                android:layout_width="match_parent"
                android:layout_height="wrap_content"
                android:layout_marginTop="8dp"
                android:lineSpacingExtra="4dp"
                android:text="No rides logged yet."
                android:textColor="@color/text_muted"
                android:textSize="13sp" />
        </LinearLayout>

        <TextView
            android:layout_width="match_parent"
            android:layout_height="wrap_content"
            android:layout_marginTop="14dp"
            android:text="@string/notice_local_only"
            android:textColor="@color/text_muted"
            android:textSize="12sp" />
    </LinearLayout>
</ScrollView>
`;

  const persistenceBlock = config.includePersistence
    ? `
    private fun saveState() {
        val prefs = getSharedPreferences("sumya_prefs", MODE_PRIVATE)
        val arr = JSONArray()
        for (item in history) {
            arr.put(
                JSONObject()
                    .put("platform", item.platform)
                    .put("fare", item.fare)
                    .put("pickup", item.pickupKm)
                    .put("trip", item.tripKm)
                    .put("accepted", item.accepted)
            )
        }
        prefs.edit()
            .putString("history", arr.toString())
            .putBoolean("enabled", binding.switchScreening.isChecked)
            .putBoolean("sound", binding.switchSound.isChecked)
            .putString("minFare", binding.etMinFare.text.toString())
            .putString("maxPickup", binding.etMaxPickup.text.toString())
            .putString("minRate", binding.etMinRate.text.toString())
            .putString("dailyGoal", binding.etDailyGoal.text.toString())
            .apply()
    }

    private fun restoreState() {
        val prefs = getSharedPreferences("sumya_prefs", MODE_PRIVATE)
        binding.switchScreening.isChecked = prefs.getBoolean("enabled", ${settings.enabled})
        binding.switchSound.isChecked = prefs.getBoolean("sound", ${settings.soundEnabled})
        binding.etMinFare.setText(prefs.getString("minFare", "${settings.minFare}"))
        binding.etMaxPickup.setText(prefs.getString("maxPickup", "${settings.maxPickupKm}"))
        binding.etMinRate.setText(prefs.getString("minRate", "${settings.minFarePerKm}"))
        binding.etDailyGoal.setText(prefs.getString("dailyGoal", "${settings.dailyGoal}"))
        val raw = prefs.getString("history", null) ?: return
        runCatching {
            val arr = JSONArray(raw)
            history.clear()
            for (i in 0 until arr.length()) {
                val obj = arr.getJSONObject(i)
                history.add(
                    RideItem(
                        platform = obj.getString("platform"),
                        fare = obj.getDouble("fare"),
                        pickupKm = obj.getDouble("pickup"),
                        tripKm = obj.getDouble("trip"),
                        accepted = obj.getBoolean("accepted")
                    )
                )
            }
        }
    }`
    : `
    private fun saveState() {
        // Session-only mode: history stays in memory until closed.
    }

    private fun restoreState() {
        // Session-only mode: starts fresh each launch.
    }`;

  const mainActivityKt = `package ${pkg}

import android.media.AudioManager
import android.media.ToneGenerator
import android.os.Bundle
import android.widget.ArrayAdapter
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import ${pkg}.databinding.ActivityMainBinding${
    config.includePersistence
      ? '\nimport org.json.JSONArray\nimport org.json.JSONObject'
      : ''
  }
import kotlin.math.min
import kotlin.math.roundToInt
import kotlin.random.Random

class MainActivity : AppCompatActivity() {

    data class RideItem(
        val platform: String,
        val fare: Double,
        val pickupKm: Double,
        val tripKm: Double,
        val accepted: Boolean
    )

    private lateinit var binding: ActivityMainBinding
    private val history = mutableListOf<RideItem>()
    private val platforms = listOf("Uber", "Ola", "Rapido", "Other")
    private var toneGenerator: ToneGenerator? = null

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        binding = ActivityMainBinding.inflate(layoutInflater)
        setContentView(binding.root)
        title = "${ktLabel}"

        toneGenerator = runCatching {
            ToneGenerator(AudioManager.STREAM_NOTIFICATION, 80)
        }.getOrNull()

        binding.spinnerPlatform.adapter = ArrayAdapter(
            this,
            android.R.layout.simple_spinner_dropdown_item,
            platforms
        )

        restoreState()
        updateSwitchLabel()
        renderSummary()

        binding.switchScreening.setOnCheckedChangeListener { _, _ ->
            updateSwitchLabel()
            saveState()
        }

        binding.switchSound.setOnCheckedChangeListener { _, _ ->
            saveState()
        }

        binding.btnScreen.setOnClickListener {
            val fare = binding.etFare.text.toString().toDoubleOrNull() ?: 0.0
            val pickup = binding.etPickup.text.toString().toDoubleOrNull() ?: 0.0
            val trip = binding.etTrip.text.toString().toDoubleOrNull() ?: 0.0
            val platform = binding.spinnerPlatform.selectedItem?.toString() ?: "Other"
            if (fare <= 0.0) {
                binding.tvVerdict.text = "Enter a fare greater than ₹0."
                return@setOnClickListener
            }
            screenAndLog(platform, fare, pickup, trip, simulated = false)
            binding.etFare.text.clear()
            binding.etPickup.text.clear()
            binding.etTrip.text.clear()
        }

        binding.btnSimulate.setOnClickListener {
            val platform = listOf("Uber", "Ola", "Rapido").random()
            val pickup = ((Random.nextDouble(0.4, 5.2)) * 10.0).roundToInt() / 10.0
            val trip = ((Random.nextDouble(1.8, 11.0)) * 10.0).roundToInt() / 10.0
            val fare = (Random.nextInt(9, 46) * 10).toDouble()
            screenAndLog(platform, fare, pickup, trip, simulated = true)
        }
    }

    override fun onDestroy() {
        toneGenerator?.release()
        toneGenerator = null
        super.onDestroy()
    }

    private fun updateSwitchLabel() {
        val isOn = binding.switchScreening.isChecked
        binding.switchScreening.text = if (isOn) getString(R.string.screening_on) else getString(R.string.screening_off)
    }

    private fun screenAndLog(
        platform: String,
        fare: Double,
        pickupKm: Double,
        tripKm: Double,
        simulated: Boolean
    ) {
        val minFare = binding.etMinFare.text.toString().toDoubleOrNull() ?: 0.0
        val maxPickup = binding.etMaxPickup.text.toString().toDoubleOrNull() ?: 99.0
        val minRate = binding.etMinRate.text.toString().toDoubleOrNull() ?: 0.0
        val totalKm = pickupKm + tripKm
        val rate = if (totalKm > 0.0) fare / totalKm else 0.0

        val passes = fare >= minFare && pickupKm <= maxPickup && (minRate <= 0.0 || rate >= minRate)
        val shouldAccept = binding.switchScreening.isChecked && passes

        if (binding.switchSound.isChecked) {
            val tone = if (passes) ToneGenerator.TONE_PROP_BEEP2 else ToneGenerator.TONE_PROP_NACK
            toneGenerator?.startTone(tone, 160)
        }

        val prefix = if (simulated) "[Test] " else ""
        val rateText = if (totalKm > 0.0) "₹\${"%.1f".format(rate)}/km" else "—"
        binding.tvVerdict.text = when {
            !binding.switchScreening.isChecked -> "\${prefix}Screening paused · ₹\${fare.toInt()} · \${rateText}"
            passes -> "\${prefix}Meets rules · ₹\${fare.toInt()} · \${pickupKm} km pickup · \${rateText}"
            else -> "\${prefix}Skipped · ₹\${fare.toInt()} · \${pickupKm} km pickup · \${rateText}"
        }
        binding.tvVerdict.setTextColor(
            ContextCompat.getColor(
                this,
                if (passes) R.color.neon_primary else R.color.status_skip
            )
        )

        history.add(0, RideItem(platform, fare, pickupKm, tripKm, shouldAccept))
        if (history.size > 50) history.removeAt(history.lastIndex)
        saveState()
        renderSummary()
    }

    private fun renderSummary() {
        val total = history.filter { it.accepted }.sumOf { it.fare }
        val goal = (binding.etDailyGoal.text.toString().toDoubleOrNull() ?: 1500.0).coerceAtLeast(1.0)
        val pct = min(100, ((total / goal) * 100.0).roundToInt())
        binding.tvEarnings.text = "₹\${total.toInt()} / ₹\${goal.toInt()} (\${pct}%)"
        binding.progressGoal.progress = pct

        if (history.isEmpty()) {
            binding.tvHistory.text = "No rides logged yet."
            return
        }
        binding.tvHistory.text = history.joinToString("\\n") { item ->
            val status = if (item.accepted) "Accepted" else "Skipped"
            val totalKm = item.pickupKm + item.tripKm
            val rate = if (totalKm > 0.0) "₹\${"%.1f".format(item.fare / totalKm)}/km" else "—"
            "\${status} · \${item.platform} · ₹\${item.fare.toInt()} · \${item.pickupKm} km pickup · \${rate}"
        }
    }
${persistenceBlock}
}
`;

  const proguardRules = `# Keep default ViewBinding classes intact.
`;

  const githubWorkflowYml = `name: Build Debug APK

on:
  push:
    branches: [ main, master ]
  workflow_dispatch:

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Set up JDK 17
        uses: actions/setup-java@v4
        with:
          distribution: temurin
          java-version: "17"

      - name: Set up Gradle
        uses: gradle/actions/setup-gradle@v4
        with:
          gradle-version: "8.9"

      - name: Build debug APK
        run: gradle assembleDebug --no-daemon

      - name: Upload APK artifact
        uses: actions/upload-artifact@v4
        with:
          name: sumya-auto-accept-debug-apk
          path: app/build/outputs/apk/debug/app-debug.apk
          if-no-files-found: error
`;

  const readmeMd = `# ${label} — Android Studio starter

This is a starter Android app project, not a prebuilt APK.

## Included
- Dark neon dashboard
- Local ON/OFF switch for fare and pickup-distance screening
- Minimum fare, maximum pickup distance, and minimum ₹/km fields
- Platform labels (Uber, Ola, Rapido, Other), manual ride entry, and ride history
- Daily earnings goal tracker, local test alert button, and notification beep
- ${config.includePersistence ? 'Local on-device SharedPreferences persistence across restarts' : 'In-memory ride history (resets when the app process is closed)'}
- Ready-to-run GitHub Actions workflow (.github/workflows/build-apk.yml) to compile an APK in the cloud

## Important limits
- The app does **not** automatically accept rides in Uber, Ola, Rapido, or any other third-party app.
- It does not contain copied API keys, Firebase credentials, Shizuku code, or proprietary code from any third-party APK.
- Use only official, authorized platform APIs and comply with each platform's terms before adding integrations.

## Build in Android Studio (PC / Mac)
1. Install Android Studio (a recent version) and Android SDK Platform 35.
2. Open this folder in Android Studio.
3. Allow Gradle sync to complete.
4. Select **Build > Build Bundle(s) / APK(s) > Build APK(s)**.
5. Android Studio will show the generated APK location.

## Build without Android Studio (GitHub Actions)
1. Create a new repository on GitHub and upload the files inside this folder.
2. Open the **Actions** tab and wait for **Build Debug APK** to finish (or click **Run workflow**).
3. Download the **sumya-auto-accept-debug-apk** artifact and install \`app-debug.apk\` on your Android phone.
`;

  return [
    {path: 'app/src/main/AndroidManifest.xml', label: 'AndroidManifest.xml', content: manifestXml},
    {path: `app/src/main/java/${pkgPath}/MainActivity.kt`, label: 'MainActivity.kt', content: mainActivityKt},
    {path: 'app/src/main/res/layout/activity_main.xml', label: 'activity_main.xml', content: activityMainXml},
    {path: 'app/build.gradle.kts', label: 'app/build.gradle.kts', content: appBuildGradle},
    {path: '.github/workflows/build-apk.yml', label: 'build-apk.yml', content: githubWorkflowYml},
    {path: 'build.gradle.kts', label: 'build.gradle.kts', content: rootBuildGradle},
    {path: 'settings.gradle.kts', label: 'settings.gradle.kts', content: settingsGradle},
    {path: 'gradle.properties', label: 'gradle.properties', content: gradleProperties},
    {path: 'gradle/wrapper/gradle-wrapper.properties', label: 'gradle-wrapper.properties', content: gradleWrapperProperties},
    {path: 'app/src/main/res/values/colors.xml', label: 'colors.xml', content: colorsXml},
    {path: 'app/src/main/res/values/strings.xml', label: 'strings.xml', content: stringsXml},
    {path: 'app/src/main/res/values/themes.xml', label: 'themes.xml', content: themesXml},
    {path: 'app/src/main/res/drawable/ic_launcher_vector.xml', label: 'ic_launcher_vector.xml', content: launcherVectorXml},
    {path: 'app/proguard-rules.pro', label: 'proguard-rules.pro', content: proguardRules},
    {path: 'README.md', label: 'README.md', content: readmeMd},
  ];
}

export async function downloadAndroidProjectZip(
  config: AndroidExportConfig,
  settings: ScreeningSettings,
): Promise<string> {
  const files = buildAndroidProjectFiles(config, settings);
  const zip = new JSZip();
  const rootFolder = zip.folder('sumya-auto-accept-android');
  if (!rootFolder) {
    throw new Error('Could not initialize ZIP archive.');
  }
  for (const file of files) {
    rootFolder.file(file.path, file.content);
  }
  const blob = await zip.generateAsync({type: 'blob', compression: 'DEFLATE'});
  const filename = 'sumya-auto-accept-android-studio.zip';
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  return filename;
}
