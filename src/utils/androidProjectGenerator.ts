import JSZip from 'jszip';
import { ApkOverlayConfig } from '../types';

export interface GeneratedProjectFile {
  path: string;
  language: 'kotlin' | 'xml' | 'gradle' | 'yaml' | 'markdown';
  description: string;
  content: string;
}

export function generateAndroidProjectFiles(config: ApkOverlayConfig): GeneratedProjectFile[] {
  const safeHex = /^#[0-9a-fA-F]{6}$/.test(config.color.trim())
    ? config.color.trim().toUpperCase()
    : '#26282B';
  const safeWidth = Math.max(0, Math.min(360, Math.round(config.barWidthPx)));
  const safeOpacity = Math.max(20, Math.min(100, Math.round(config.opacityPercent)));
  const safeGrain = Math.max(0, Math.min(35, Math.round(config.grainPercent)));
  const pkg = config.packageName || 'com.telafosca.motog20';
  const pkgPath = pkg.replace(/\./g, '/');

  const settingsGradle = `pluginManagement {
    repositories {
        google()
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

rootProject.name = "TelaFoscaMotoG20"
include(":app")
`;

  const rootBuildGradle = `plugins {
    id("com.android.application") version "8.5.2" apply false
    id("org.jetbrains.kotlin.android") version "1.9.24" apply false
}
`;

  const gradleProperties = `org.gradle.jvmargs=-Xmx2048m -Dfile.encoding=UTF-8
android.useAndroidX=false
android.nonTransitiveRClass=true
kotlin.code.style=official
`;

  const appBuildGradle = `plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "${pkg}"
    compileSdk = 34

    defaultConfig {
        applicationId = "${pkg}"
        minSdk = 26
        targetSdk = 34
        versionCode = 1
        versionName = "1.0.0"
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
        debug {
            applicationIdSuffix = ""
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }
}

dependencies {
    // Sem dependências externas pesadas: compila rápido direto com o SDK do Android
}
`;

  const proguardRules = `# Sem ofuscação necessária
`;

  const manifestXml = `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">

    <!-- Permite desenhar as barras foscas por cima das faixas pretas -->
    <uses-permission android:name="android.permission.SYSTEM_ALERT_WINDOW" />
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE" />
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE_SPECIAL_USE" />
    <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />

    <application
        android:allowBackup="true"
        android:icon="@drawable/ic_launcher"
        android:label="@string/app_name"
        android:theme="@style/AppTheme"
        android:supportsRtl="true">

        <activity
            android:name=".MainActivity"
            android:exported="true"
            android:launchMode="singleTop">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>

        <service
            android:name=".MatteOverlayService"
            android:exported="false"
            android:foregroundServiceType="specialUse">
            <property
                android:name="android.app.PROPERTY_SPECIAL_USE_FGS_SUBTYPE"
                android:value="overlay_matte_bars" />
        </service>

        <!-- Botão rápido na barra de notificações do Moto G20 -->
        <service
            android:name=".MatteTileService"
            android:exported="true"
            android:icon="@drawable/ic_launcher"
            android:label="@string/tile_label"
            android:permission="android.permission.BIND_QUICK_SETTINGS_TILE">
            <intent-filter>
                <action android:name="android.service.quicksettings.action.QS_TILE" />
            </intent-filter>
        </service>

    </application>
</manifest>
`;

  const stringsXml = `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <string name="app_name">Tela Fosca</string>
    <string name="tile_label">Barras Foscas</string>
    <string name="notif_channel">Sobreposição Tela Fosca</string>
    <string name="notif_title">Barras foscas ativas</string>
    <string name="notif_text">Cobrir laterais pretas no Moto G20</string>
    <string name="action_stop">Desligar</string>
</resources>
`;

  const colorsXml = `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="bg_canvas">#141517</color>
    <color name="bg_surface">#1C1E21</color>
    <color name="text_primary">#EFECE6</color>
    <color name="text_muted">#9B9DA3</color>
    <color name="accent">#D89C63</color>
</resources>
`;

  const themesXml = `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <style name="AppTheme" parent="android:Theme.Material.NoActionBar">
        <item name="android:windowBackground">@color/bg_canvas</item>
        <item name="android:statusBarColor">@color/bg_canvas</item>
        <item name="android:navigationBarColor">@color/bg_canvas</item>
        <item name="android:colorAccent">@color/accent</item>
    </style>
</resources>
`;

  const launcherIconXml = `<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="108dp"
    android:height="108dp"
    android:viewportWidth="108"
    android:viewportHeight="108">
    <path
        android:fillColor="#141517"
        android:pathData="M0,0h108v108h-108z" />
    <!-- Barra lateral esquerda fosca -->
    <path
        android:fillColor="${safeHex}"
        android:pathData="M14,24 L30,24 L30,84 L14,84 Z" />
    <!-- Área central da tela -->
    <path
        android:fillColor="#D89C63"
        android:pathData="M34,24 L74,24 L74,84 L34,84 Z" />
    <!-- Barra lateral direita fosca -->
    <path
        android:fillColor="${safeHex}"
        android:pathData="M78,24 L94,24 L94,84 L78,84 Z" />
</vector>
`;

  const mattePrefsKt = `package ${pkg}

import android.content.Context
import android.graphics.Color

data class MatteConfig(
    val colorHex: String,
    val barWidthPx: Int,
    val opacityPercent: Int,
    val grainPercent: Int,
    val landscapeOnly: Boolean,
    val coverNotch: Boolean,
    val enabled: Boolean
) {
    fun colorIntWithAlpha(): Int {
        val base = try {
            Color.parseColor(colorHex)
        } catch (_: IllegalArgumentException) {
            Color.parseColor("${safeHex}")
        }
        val alpha = ((opacityPercent.coerceIn(20, 100) / 100f) * 255f).toInt()
        return Color.argb(alpha, Color.red(base), Color.green(base), Color.blue(base))
    }
}

object MattePreferences {
    private const val PREF_NAME = "tela_fosca_prefs"

    const val DEFAULT_COLOR = "${safeHex}"
    const val DEFAULT_WIDTH_PX = ${safeWidth}
    const val DEFAULT_OPACITY = ${safeOpacity}
    const val DEFAULT_GRAIN = ${safeGrain}
    const val DEFAULT_LANDSCAPE_ONLY = ${config.landscapeOnly ? 'true' : 'false'}
    const val DEFAULT_COVER_NOTCH = ${config.coverNotch ? 'true' : 'false'}

    fun load(context: Context): MatteConfig {
        val p = context.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE)
        return MatteConfig(
            colorHex = p.getString("colorHex", DEFAULT_COLOR) ?: DEFAULT_COLOR,
            barWidthPx = p.getInt("barWidthPx", DEFAULT_WIDTH_PX),
            opacityPercent = p.getInt("opacityPercent", DEFAULT_OPACITY),
            grainPercent = p.getInt("grainPercent", DEFAULT_GRAIN),
            landscapeOnly = p.getBoolean("landscapeOnly", DEFAULT_LANDSCAPE_ONLY),
            coverNotch = p.getBoolean("coverNotch", DEFAULT_COVER_NOTCH),
            enabled = p.getBoolean("enabled", false)
        )
    }

    fun save(context: Context, config: MatteConfig) {
        context.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE).edit()
            .putString("colorHex", config.colorHex)
            .putInt("barWidthPx", config.barWidthPx)
            .putInt("opacityPercent", config.opacityPercent)
            .putInt("grainPercent", config.grainPercent)
            .putBoolean("landscapeOnly", config.landscapeOnly)
            .putBoolean("coverNotch", config.coverNotch)
            .putBoolean("enabled", config.enabled)
            .apply()
    }

    fun setEnabled(context: Context, enabled: Boolean) {
        context.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE).edit()
            .putBoolean("enabled", enabled)
            .apply()
    }
}
`;

  const matteBarViewKt = `package ${pkg}

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapShader
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Shader
import android.view.View
import kotlin.random.Random

/**
 * Desenha a cor fosca com textura leve (granulação) para reduzir o aspecto rígido
 * das barras na tela IPS LCD do Moto G20. Não bloqueia toques na tela.
 */
class MatteBarView(context: Context) : View(context) {

    private val bgPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        style = Paint.Style.FILL
    }
    private val grainPaint = Paint().apply {
        style = Paint.Style.FILL
        shader = createGrainShader()
    }
    private var grainAlpha: Int = 0

    fun applyStyle(colorWithAlpha: Int, grainPercent: Int) {
        bgPaint.color = colorWithAlpha
        // Mapeia 0..35% para uma opacidade sutil (0..42 de 255)
        grainAlpha = ((grainPercent.coerceIn(0, 35) / 35f) * 42f).toInt()
        grainPaint.alpha = grainAlpha
        invalidate()
    }

    override fun onDraw(canvas: Canvas) {
        super.onDraw(canvas)
        canvas.drawRect(0f, 0f, width.toFloat(), height.toFloat(), bgPaint)
        if (grainAlpha > 0) {
            canvas.drawRect(0f, 0f, width.toFloat(), height.toFloat(), grainPaint)
        }
    }

    private fun createGrainShader(): BitmapShader {
        val size = 128
        val bitmap = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888)
        val rng = Random(4219)
        for (y in 0 until size) {
            for (x in 0 until size) {
                val lum = if (rng.nextBoolean()) 255 else 0
                val a = rng.nextInt(32, 160)
                bitmap.setPixel(x, y, Color.argb(a, lum, lum, lum))
            }
        }
        return BitmapShader(bitmap, Shader.TileMode.REPEAT, Shader.TileMode.REPEAT)
    }
}
`;

  const overlayServiceKt = `package ${pkg}

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.content.res.Configuration
import android.graphics.PixelFormat
import android.os.Build
import android.os.IBinder
import android.provider.Settings
import android.view.Gravity
import android.view.View
import android.view.WindowManager

class MatteOverlayService : Service() {

    companion object {
        const val ACTION_START = "${pkg}.START"
        const val ACTION_UPDATE = "${pkg}.UPDATE"
        const val ACTION_STOP = "${pkg}.STOP"
        private const val CHANNEL_ID = "tela_fosca_channel"
        private const val NOTIF_ID = 2009
    }

    private lateinit var windowManager: WindowManager
    private var leftBar: MatteBarView? = null
    private var rightBar: MatteBarView? = null

    override fun onCreate() {
        super.onCreate()
        windowManager = getSystemService(Context.WINDOW_SERVICE) as WindowManager
        createNotificationChannel()
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        when (intent?.action) {
            ACTION_STOP -> {
                MattePreferences.setEnabled(this, false)
                removeBars()
                stopForeground(STOP_FOREGROUND_REMOVE)
                stopSelf()
                return START_NOT_STICKY
            }
            ACTION_START, ACTION_UPDATE, null -> {
                if (!Settings.canDrawOverlays(this)) {
                    stopSelf()
                    return START_NOT_STICKY
                }
                MattePreferences.setEnabled(this, true)
                startAsForeground()
                syncBarsWithConfig()
            }
        }
        return START_STICKY
    }

    override fun onConfigurationChanged(newConfig: Configuration) {
        super.onConfigurationChanged(newConfig)
        syncBarsWithConfig()
    }

    override fun onDestroy() {
        removeBars()
        super.onDestroy()
    }

    override fun onBind(intent: Intent?): IBinder? = null

    private fun startAsForeground() {
        val openIntent = Intent(this, MainActivity::class.java)
        val openPending = PendingIntent.getActivity(
            this, 0, openIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val stopIntent = Intent(this, MatteOverlayService::class.java).apply {
            action = ACTION_STOP
        }
        val stopPending = PendingIntent.getService(
            this, 1, stopIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val notif = Notification.Builder(this, CHANNEL_ID)
            .setContentTitle(getString(R.string.notif_title))
            .setContentText(getString(R.string.notif_text))
            .setSmallIcon(R.drawable.ic_launcher)
            .setContentIntent(openPending)
            .setOngoing(true)
            .addAction(
                Notification.Action.Builder(
                    null,
                    getString(R.string.action_stop),
                    stopPending
                ).build()
            )
            .build()

        if (Build.VERSION.SDK_INT >= 34) {
            startForeground(NOTIF_ID, notif, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE)
        } else {
            startForeground(NOTIF_ID, notif)
        }
    }

    private fun syncBarsWithConfig() {
        val config = MattePreferences.load(this)
        val isLandscape = resources.configuration.orientation == Configuration.ORIENTATION_LANDSCAPE

        if ((config.landscapeOnly && !isLandscape) || config.barWidthPx <= 0) {
            leftBar?.visibility = View.GONE
            rightBar?.visibility = View.GONE
            return
        }

        ensureBarsAttached()

        val colorInt = config.colorIntWithAlpha()
        leftBar?.apply {
            applyStyle(colorInt, config.grainPercent)
            visibility = View.VISIBLE
        }
        rightBar?.apply {
            applyStyle(colorInt, config.grainPercent)
            visibility = View.VISIBLE
        }

        val leftGravity = if (isLandscape) Gravity.START or Gravity.TOP else Gravity.TOP or Gravity.START
        val rightGravity = if (isLandscape) Gravity.END or Gravity.TOP else Gravity.BOTTOM or Gravity.START

        val wLeft = if (isLandscape) config.barWidthPx else WindowManager.LayoutParams.MATCH_PARENT
        val hLeft = if (isLandscape) WindowManager.LayoutParams.MATCH_PARENT else config.barWidthPx

        leftBar?.let { view ->
            val lp = buildOverlayParams(wLeft, hLeft, leftGravity, config.coverNotch)
            try { windowManager.updateViewLayout(view, lp) } catch (_: Exception) {}
        }
        rightBar?.let { view ->
            val lp = buildOverlayParams(wLeft, hLeft, rightGravity, config.coverNotch)
            try { windowManager.updateViewLayout(view, lp) } catch (_: Exception) {}
        }
    }

    private fun ensureBarsAttached() {
        if (leftBar != null && rightBar != null) return
        val config = MattePreferences.load(this)

        val flagsParams = buildOverlayParams(
            config.barWidthPx.coerceAtLeast(1),
            WindowManager.LayoutParams.MATCH_PARENT,
            Gravity.START or Gravity.TOP,
            config.coverNotch
        )
        val rightParams = buildOverlayParams(
            config.barWidthPx.coerceAtLeast(1),
            WindowManager.LayoutParams.MATCH_PARENT,
            Gravity.END or Gravity.TOP,
            config.coverNotch
        )

        leftBar = MatteBarView(this).also {
            it.applyStyle(config.colorIntWithAlpha(), config.grainPercent)
            windowManager.addView(it, flagsParams)
        }
        rightBar = MatteBarView(this).also {
            it.applyStyle(config.colorIntWithAlpha(), config.grainPercent)
            windowManager.addView(it, rightParams)
        }
    }

    private fun buildOverlayParams(
        width: Int,
        height: Int,
        gravity: Int,
        coverNotch: Boolean
    ): WindowManager.LayoutParams {
        val lp = WindowManager.LayoutParams(
            width,
            height,
            WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,
            WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE or
                WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or
                WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN or
                WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS or
                WindowManager.LayoutParams.FLAG_HARDWARE_ACCELERATED,
            PixelFormat.TRANSLUCENT
        )
        lp.gravity = gravity
        lp.x = 0
        lp.y = 0
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            lp.layoutInDisplayCutoutMode = if (coverNotch) {
                WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES
            } else {
                WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_DEFAULT
            }
        }
        return lp
    }

    private fun removeBars() {
        leftBar?.let {
            try { windowManager.removeView(it) } catch (_: Exception) {}
            leftBar = null
        }
        rightBar?.let {
            try { windowManager.removeView(it) } catch (_: Exception) {}
            rightBar = null
        }
    }

    private fun createNotificationChannel() {
        val manager = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        val channel = NotificationChannel(
            CHANNEL_ID,
            getString(R.string.notif_channel),
            NotificationManager.IMPORTANCE_LOW
        )
        channel.setShowBadge(false)
        manager.createNotificationChannel(channel)
    }
}
`;

  const tileServiceKt = `package ${pkg}

import android.content.Intent
import android.provider.Settings
import android.service.quicksettings.Tile
import android.service.quicksettings.TileService

/**
 * Atalho rápido na barra de notificações do Moto G20 para ligar/desligar
 * as barras foscas com 1 toque enquanto assiste a vídeos ou joga.
 */
class MatteTileService : TileService() {

    override fun onStartListening() {
        super.onStartListening()
        updateTileState()
    }

    override fun onClick() {
        super.onClick()
        val current = MattePreferences.load(this).enabled
        if (!current) {
            if (!Settings.canDrawOverlays(this)) {
                val i = Intent(this, MainActivity::class.java).apply {
                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                }
                startActivityAndCollapse(i)
                return
            }
            val intent = Intent(this, MatteOverlayService::class.java).apply {
                action = MatteOverlayService.ACTION_START
            }
            startForegroundService(intent)
        } else {
            val intent = Intent(this, MatteOverlayService::class.java).apply {
                action = MatteOverlayService.ACTION_STOP
            }
            startService(intent)
        }
        updateTileState(!current)
    }

    private fun updateTileState(overrideEnabled: Boolean? = null) {
        val tile = qsTile ?: return
        val enabled = overrideEnabled ?: MattePreferences.load(this).enabled
        tile.state = if (enabled) Tile.STATE_ACTIVE else Tile.STATE_INACTIVE
        tile.updateTile()
    }
}
`;

  const mainActivityKt = `package ${pkg}

import android.app.Activity
import android.content.Intent
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import android.view.Gravity
import android.view.View
import android.widget.Button
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.SeekBar
import android.widget.Switch
import android.widget.TextView
import android.widget.Toast

class MainActivity : Activity() {

    private val swatches = listOf(
        "#26282B" to "Grafite",
        "#2C2825" to "Carvão",
        "#212931" to "Ardósia",
        "#242B26" to "Musgo",
        "#2E2328" to "Ameixa",
        "#52565C" to "Concreto",
        "#5E5149" to "Argila",
        "#BEB6A8" to "Areia"
    )

    private lateinit var config: MatteConfig
    private lateinit var btnToggle: Button
    private lateinit var btnPerm: Button
    private lateinit var tvWidth: TextView
    private lateinit var tvOpacity: TextView
    private lateinit var tvGrain: TextView
    private lateinit var tvColorHex: TextView
    private lateinit var colorPreview: View
    private lateinit var swatchContainer: LinearLayout

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        config = MattePreferences.load(this)
        setContentView(buildUi())
        refreshUi()

        if (Build.VERSION.SDK_INT >= 33) {
            requestPermissions(arrayOf(android.Manifest.permission.POST_NOTIFICATIONS), 101)
        }
    }

    override fun onResume() {
        super.onResume()
        config = MattePreferences.load(this)
        refreshUi()
    }

    private fun dp(value: Int): Int = (value * resources.displayMetrics.density).toInt()

    private fun roundedBg(colorHex: String, radiusDp: Int = 14, strokeHex: String? = null): GradientDrawable {
        return GradientDrawable().apply {
            setColor(Color.parseColor(colorHex))
            cornerRadius = dp(radiusDp).toFloat()
            if (strokeHex != null) setStroke(dp(1), Color.parseColor(strokeHex))
        }
    }

    private fun buildUi(): View {
        val scroll = ScrollView(this).apply {
            setBackgroundColor(Color.parseColor("#141517"))
        }

        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(20), dp(28), dp(20), dp(36))
        }

        // Cabeçalho
        root.addView(TextView(this).apply {
            text = "Tela Fosca"
            textSize = 26f
            typeface = Typeface.create("sans-serif-medium", Typeface.BOLD)
            setTextColor(Color.parseColor("#EFECE6"))
        })

        root.addView(TextView(this).apply {
            text = "Sobreposição de cor fosca para as laterais 20:9 do Moto G20 (720×1600)."
            textSize = 14f
            setTextColor(Color.parseColor("#9B9DA3"))
            setPadding(0, dp(6), 0, dp(20))
        })

        // Botão de permissão
        btnPerm = Button(this).apply {
            text = "Autorizar sobreposição sobre outros apps"
            isAllCaps = false
            textSize = 14f
            setTextColor(Color.parseColor("#EFECE6"))
            background = roundedBg("#24262A", 14, "#3A3D42")
            setPadding(dp(16), dp(14), dp(16), dp(14))
            setOnClickListener { openOverlayPermission() }
        }
        root.addView(btnPerm, LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT,
            LinearLayout.LayoutParams.WRAP_CONTENT
        ).apply { bottomMargin = dp(12) })

        // Botão principal ativar / desativar
        btnToggle = Button(this).apply {
            isAllCaps = false
            textSize = 15f
            typeface = Typeface.create("sans-serif-medium", Typeface.BOLD)
            setTextColor(Color.parseColor("#141517"))
            background = roundedBg("#D89C63", 14)
            setPadding(dp(16), dp(16), dp(16), dp(16))
            setOnClickListener { toggleOverlay() }
        }
        root.addView(btnToggle, LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT,
            LinearLayout.LayoutParams.WRAP_CONTENT
        ).apply { bottomMargin = dp(20) })

        // Painel de cor fosca
        val colorCard = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            background = roundedBg("#1C1E21", 18)
            setPadding(dp(18), dp(18), dp(18), dp(18))
        }

        val headerColorRow = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
        }
        headerColorRow.addView(TextView(this).apply {
            text = "Cor das barras foscas"
            textSize = 14f
            typeface = Typeface.create("sans-serif-medium", Typeface.BOLD)
            setTextColor(Color.parseColor("#EFECE6"))
            layoutParams = LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f)
        })
        colorPreview = View(this).apply {
            layoutParams = LinearLayout.LayoutParams(dp(18), dp(18)).apply { rightMargin = dp(8) }
        }
        tvColorHex = TextView(this).apply {
            textSize = 12f
            typeface = Typeface.MONOSPACE
            setTextColor(Color.parseColor("#9B9DA3"))
        }
        headerColorRow.addView(colorPreview)
        headerColorRow.addView(tvColorHex)
        colorCard.addView(headerColorRow)

        swatchContainer = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            setPadding(0, dp(14), 0, dp(4))
        }
        buildSwatches()
        colorCard.addView(swatchContainer)

        root.addView(colorCard, LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT,
            LinearLayout.LayoutParams.WRAP_CONTENT
        ).apply { bottomMargin = dp(16) })

        // Painel de medidas e textura
        val slidersCard = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            background = roundedBg("#1C1E21", 18)
            setPadding(dp(18), dp(18), dp(18), dp(18))
        }

        // Atalhos de largura G20
        slidersCard.addView(TextView(this).apply {
            text = "Atalhos de largura (Moto G20 1600×720)"
            textSize = 12f
            setTextColor(Color.parseColor("#9B9DA3"))
            setPadding(0, 0, 0, dp(8))
        })

        val presetRow = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            setPadding(0, 0, 0, dp(16))
        }
        val seekWidthRef = arrayOfNulls<SeekBar>(1)
        listOf(160 to "16:9 · 160px", 320 to "4:3 · 320px", 80 to "Leve · 80px").forEachIndexed { idx, pair ->
            val btn = Button(this).apply {
                text = pair.second
                isAllCaps = false
                textSize = 12f
                setTextColor(Color.parseColor("#EFECE6"))
                background = roundedBg("#24262A", 10)
                setOnClickListener {
                    config = config.copy(barWidthPx = pair.first)
                    seekWidthRef[0]?.progress = pair.first
                    saveAndPush()
                }
            }
            presetRow.addView(btn, LinearLayout.LayoutParams(0, dp(42), 1f).apply {
                if (idx < 2) rightMargin = dp(8)
            })
        }
        slidersCard.addView(presetRow)

        // Largura slider
        tvWidth = TextView(this).apply {
            textSize = 13f
            setTextColor(Color.parseColor("#EFECE6"))
        }
        slidersCard.addView(tvWidth)
        val seekWidth = SeekBar(this).apply {
            max = 360
            progress = config.barWidthPx
            setOnSeekBarChangeListener(simpleSeek { p ->
                config = config.copy(barWidthPx = p)
                saveAndPush()
            })
        }
        seekWidthRef[0] = seekWidth
        slidersCard.addView(seekWidth, LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT
        ).apply { bottomMargin = dp(14) })

        // Opacidade slider
        tvOpacity = TextView(this).apply {
            textSize = 13f
            setTextColor(Color.parseColor("#EFECE6"))
        }
        slidersCard.addView(tvOpacity)
        val seekOpacity = SeekBar(this).apply {
            max = 80
            progress = (config.opacityPercent - 20).coerceIn(0, 80)
            setOnSeekBarChangeListener(simpleSeek { p ->
                config = config.copy(opacityPercent = p + 20)
                saveAndPush()
            })
        }
        slidersCard.addView(seekOpacity, LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT
        ).apply { bottomMargin = dp(14) })

        // Granulação slider
        tvGrain = TextView(this).apply {
            textSize = 13f
            setTextColor(Color.parseColor("#EFECE6"))
        }
        slidersCard.addView(tvGrain)
        val seekGrain = SeekBar(this).apply {
            max = 35
            progress = config.grainPercent.coerceIn(0, 35)
            setOnSeekBarChangeListener(simpleSeek { p ->
                config = config.copy(grainPercent = p)
                saveAndPush()
            })
        }
        slidersCard.addView(seekGrain, LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT
        ).apply { bottomMargin = dp(16) })

        // Switches
        val swLandscape = Switch(this).apply {
            text = "Mostrar apenas com tela deitada (paisagem)"
            textSize = 13f
            setTextColor(Color.parseColor("#EFECE6"))
            isChecked = config.landscapeOnly
            setPadding(0, dp(8), 0, dp(8))
            setOnCheckedChangeListener { _, checked ->
                config = config.copy(landscapeOnly = checked)
                saveAndPush()
            }
        }
        slidersCard.addView(swLandscape)

        val swNotch = Switch(this).apply {
            text = "Cobrir área do entalhe em gota"
            textSize = 13f
            setTextColor(Color.parseColor("#EFECE6"))
            isChecked = config.coverNotch
            setPadding(0, dp(8), 0, dp(4))
            setOnCheckedChangeListener { _, checked ->
                config = config.copy(coverNotch = checked)
                saveAndPush()
            }
        }
        slidersCard.addView(swNotch)

        root.addView(slidersCard)

        // Dica final
        root.addView(TextView(this).apply {
            text = "Dica: adicione o botão 'Barras Foscas' no painel rápido do Moto G20 (arraste a barra de notificações duas vezes) para ligar e desligar dentro de qualquer jogo ou vídeo."
            textSize = 12f
            setTextColor(Color.parseColor("#9B9DA3"))
            setPadding(0, dp(16), 0, 0)
        })

        scroll.addView(root)
        return scroll
    }

    private fun buildSwatches() {
        swatchContainer.removeAllViews()
        swatches.forEachIndexed { idx, (hex, _) ->
            val selected = hex.equals(config.colorHex, ignoreCase = true)
            val view = View(this).apply {
                background = roundedBg(hex, 10, if (selected) "#D89C63" else "#3A3D42")
                setOnClickListener {
                    config = config.copy(colorHex = hex)
                    buildSwatches()
                    saveAndPush()
                }
            }
            swatchContainer.addView(view, LinearLayout.LayoutParams(0, dp(40), 1f).apply {
                if (idx < swatches.size - 1) rightMargin = dp(6)
            })
        }
    }

    private fun openOverlayPermission() {
        val intent = Intent(
            Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
            Uri.parse("package:\$packageName")
        )
        startActivity(intent)
    }

    private fun toggleOverlay() {
        if (!Settings.canDrawOverlays(this)) {
            Toast.makeText(this, "Autorize a permissão de sobreposição primeiro.", Toast.LENGTH_SHORT).show()
            openOverlayPermission()
            return
        }
        val nextEnabled = !config.enabled
        config = config.copy(enabled = nextEnabled)
        MattePreferences.save(this, config)
        val intent = Intent(this, MatteOverlayService::class.java).apply {
            action = if (nextEnabled) MatteOverlayService.ACTION_START else MatteOverlayService.ACTION_STOP
        }
        if (nextEnabled) startForegroundService(intent) else startService(intent)
        refreshUi()
    }

    private fun saveAndPush() {
        MattePreferences.save(this, config)
        refreshUi()
        if (config.enabled && Settings.canDrawOverlays(this)) {
            val intent = Intent(this, MatteOverlayService::class.java).apply {
                action = MatteOverlayService.ACTION_UPDATE
            }
            startService(intent)
        }
    }

    private fun refreshUi() {
        val hasPerm = Settings.canDrawOverlays(this)
        btnPerm.visibility = if (hasPerm) View.GONE else View.VISIBLE
        btnToggle.text = if (config.enabled) "Desativar barras foscas" else "Ativar barras foscas"
        btnToggle.background = roundedBg(if (config.enabled) "#2A2D32" else "#D89C63", 14)
        btnToggle.setTextColor(Color.parseColor(if (config.enabled) "#EFECE6" else "#141517"))

        tvColorHex.text = config.colorHex.uppercase()
        colorPreview.background = roundedBg(config.colorHex, 5, "#4A4D52")
        tvWidth.text = "Largura de cada barra: \${config.barWidthPx} px"
        tvOpacity.text = "Opacidade: \${config.opacityPercent}%"
        tvGrain.text = "Textura fosca (granulação): \${config.grainPercent}%"
    }

    private fun simpleSeek(onChange: (Int) -> Unit): SeekBar.OnSeekBarChangeListener {
        return object : SeekBar.OnSeekBarChangeListener {
            override fun onProgressChanged(seekBar: SeekBar?, progress: Int, fromUser: Boolean) {
                if (fromUser) onChange(progress)
            }
            override fun onStartTrackingTouch(seekBar: SeekBar?) {}
            override fun onStopTrackingTouch(seekBar: SeekBar?) {}
        }
    }
}
`;

  const githubActionYml = `name: Compilar APK Tela Fosca

on:
  push:
    branches: [ main, master ]
  workflow_dispatch:

jobs:
  build-apk:
    runs-on: ubuntu-latest
    steps:
      - name: Baixar código do projeto
        uses: actions/checkout@v4

      - name: Configurar Java 17
        uses: actions/setup-java@v4
        with:
          distribution: temurin
          java-version: '17'

      - name: Preparar Android SDK
        shell: bash
        run: |
          SDK_DIR="\${ANDROID_HOME:-\${ANDROID_SDK_ROOT:-/usr/local/lib/android/sdk}}"
          echo "ANDROID_HOME=\$SDK_DIR" >> "\$GITHUB_ENV"
          echo "ANDROID_SDK_ROOT=\$SDK_DIR" >> "\$GITHUB_ENV"
          echo "sdk.dir=\$SDK_DIR" > local.properties
          SDKMANAGER="\$SDK_DIR/cmdline-tools/latest/bin/sdkmanager"
          if [ -x "\$SDKMANAGER" ]; then
            set +o pipefail
            yes | "\$SDKMANAGER" --licenses > /dev/null 2>&1 || true
            set -o pipefail
            "\$SDKMANAGER" "platforms;android-34" "build-tools;34.0.0"
          fi

      - name: Configurar Gradle 8.7
        uses: gradle/actions/setup-gradle@v4
        with:
          gradle-version: '8.7'

      - name: Gerar APK (Debug instalável)
        run: gradle assembleDebug --no-daemon --stacktrace

      - name: Disponibilizar APK para download
        uses: actions/upload-artifact@v4
        with:
          name: TelaFosca-MotoG20-APK
          path: app/build/outputs/apk/debug/app-debug.apk
          retention-days: 30
`;

  const readmeMd = `# Tela Fosca — APK Android para Motorola Moto G20

Aplicativo Android nativo em Kotlin que coloca **barras laterais foscas** (com textura suave anti-reflexo) por cima das faixas pretas causadas pela tela 20:9 (**720 × 1600**) do Moto G20.

## Configuração pré-carregada neste projeto
- Cor fosca inicial: \`${safeHex}\`
- Largura de cada barra: \`${safeWidth} px\` (use \`160 px\` para vídeos 16:9 e \`320 px\` para 4:3)
- Opacidade: \`${safeOpacity}%\`
- Textura fosca (granulação): \`${safeGrain}%\`
- Somente na horizontal (paisagem): \`${config.landscapeOnly ? 'Sim' : 'Não'}\`
- Cobrir entalhe em gota: \`${config.coverNotch ? 'Sim' : 'Não'}\`

## Como gerar o arquivo .APK

### Opção 1 — Sem precisar de computador / Android Studio (GitHub grátis)
1. Crie um repositório vazio no GitHub.
2. Envie todos os arquivos deste ZIP para o repositório (incluindo a pasta oculta \`.github/workflows/build-apk.yml\`).
3. Abra a aba **Actions** no GitHub e execute **Compilar APK Tela Fosca**.
4. Em cerca de 2 minutos, baixe o arquivo **TelaFosca-MotoG20-APK** (\`app-debug.apk\`) e instale no Moto G20.

### Opção 2 — No PC com Android Studio
1. Extraia este ZIP e abra a pasta no **Android Studio**.
2. Aguarde a sincronização automática do Gradle.
3. Clique em **Build → Build Bundle(s) / APK(s) → Build APK(s)**.
4. Transfira \`app/build/outputs/apk/debug/app-debug.apk\` para o Moto G20 e instale.

## Uso no Moto G20 (Android 11)
1. Abra o app **Tela Fosca** e toque em **Autorizar sobreposição sobre outros apps**.
2. Ajuste a cor, largura (\`160 px\` para 16:9 ou \`320 px\` para 4:3) e granulação.
3. Toque em **Ativar barras foscas** — elas não bloqueiam seus toques nos vídeos ou jogos.
4. Opcional: adicione o botão **Barras Foscas** no painel rápido do Moto G20 para ligar e desligar com 1 toque.
`;

  return [
    {
      path: `app/src/main/java/${pkgPath}/MatteOverlayService.kt`,
      language: 'kotlin',
      description: 'Serviço em primeiro plano que desenha as barras foscas sobre outros apps no Moto G20 sem bloquear toques.',
      content: overlayServiceKt,
    },
    {
      path: `app/src/main/java/${pkgPath}/MainActivity.kt`,
      language: 'kotlin',
      description: 'Tela principal nativa com seletor de cor, largura (160px/320px), opacidade, granulação e botão ligar/desligar.',
      content: mainActivityKt,
    },
    {
      path: `app/src/main/java/${pkgPath}/MatteBarView.kt`,
      language: 'kotlin',
      description: 'View customizada que renderiza a cor fosca e a textura leve com BitmapShader.',
      content: matteBarViewKt,
    },
    {
      path: `app/src/main/java/${pkgPath}/MatteTileService.kt`,
      language: 'kotlin',
      description: 'Atalho rápido na barra de notificações do Android para ligar/desligar em 1 toque.',
      content: tileServiceKt,
    },
    {
      path: `app/src/main/java/${pkgPath}/MattePreferences.kt`,
      language: 'kotlin',
      description: 'Salva suas configurações de cor, largura e textura com os valores que você escolheu aqui.',
      content: mattePrefsKt,
    },
    {
      path: 'app/src/main/AndroidManifest.xml',
      language: 'xml',
      description: 'Permissões de sobreposição (SYSTEM_ALERT_WINDOW), serviço e atalho rápido.',
      content: manifestXml,
    },
    {
      path: 'app/src/main/res/layout/activity_main.xml',
      language: 'xml',
      description: 'Layout reservado (a interface principal é construída em código para compilar rápido).',
      content: `<?xml version="1.0" encoding="utf-8"?>\n<FrameLayout xmlns:android="http://schemas.android.com/apk/res/android" android:layout_width="match_parent" android:layout_height="match_parent" />\n`,
    },
    {
      path: 'app/src/main/res/values/strings.xml',
      language: 'xml',
      description: 'Textos em português do aplicativo e notificação.',
      content: stringsXml,
    },
    {
      path: 'app/src/main/res/values/colors.xml',
      language: 'xml',
      description: 'Paleta grafite escura do app Android.',
      content: colorsXml,
    },
    {
      path: 'app/src/main/res/values/themes.xml',
      language: 'xml',
      description: 'Tema escuro nativo sem barra superior.',
      content: themesXml,
    },
    {
      path: 'app/src/main/res/drawable/ic_launcher.xml',
      language: 'xml',
      description: 'Ícone vetorial do Tela Fosca já com a sua cor escolhida.',
      content: launcherIconXml,
    },
    {
      path: 'app/build.gradle.kts',
      language: 'gradle',
      description: 'Configuração de compilação (minSdk 26 / targetSdk 34 — compatível com Android 11 do Moto G20).',
      content: appBuildGradle,
    },
    {
      path: 'app/proguard-rules.pro',
      language: 'gradle',
      description: 'Regras ProGuard padrão.',
      content: proguardRules,
    },
    {
      path: 'build.gradle.kts',
      language: 'gradle',
      description: 'Build Gradle raiz com AGP 8.5.2 e Kotlin 1.9.24.',
      content: rootBuildGradle,
    },
    {
      path: 'settings.gradle.kts',
      language: 'gradle',
      description: 'Definição do módulo :app.',
      content: settingsGradle,
    },
    {
      path: 'gradle.properties',
      language: 'gradle',
      description: 'Configuração de memória e encoding do Gradle.',
      content: gradleProperties,
    },
    {
      path: '.github/workflows/build-apk.yml',
      language: 'yaml',
      description: 'Compila o arquivo app-debug.apk automaticamente no GitHub sem precisar de PC ou Android Studio.',
      content: githubActionYml,
    },
    {
      path: 'README.md',
      language: 'markdown',
      description: 'Passo a passo em português para gerar e instalar o APK no Moto G20.',
      content: readmeMd,
    },
  ];
}

export async function downloadAndroidProjectZip(config: ApkOverlayConfig): Promise<string> {
  const zip = new JSZip();
  const files = generateAndroidProjectFiles(config);
  for (const file of files) {
    zip.file(file.path, file.content);
  }
  const blob = await zip.generateAsync({ type: 'blob' });
  const hexClean = config.color.replace('#', '').toLowerCase();
  const filename = `TelaFosca-MotoG20-APK-${hexClean}.zip`;
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  return filename;
}
