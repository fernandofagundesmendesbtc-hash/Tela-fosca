package com.telafosca.motog20

import android.app.Activity
import android.graphics.Color
import android.graphics.Matrix
import android.graphics.SurfaceTexture
import android.graphics.drawable.GradientDrawable
import android.media.MediaPlayer
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.view.Gravity
import android.view.Surface
import android.view.TextureView
import android.view.View
import android.view.WindowInsets
import android.view.WindowInsetsController
import android.view.WindowManager
import android.widget.Button
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.SeekBar
import android.widget.TextView
import android.widget.Toast

/**
 * Reprodutor em tela cheia real para o Moto G20 (20:9, cobrindo o entalhe em gota).
 * Permite alternar entre:
 * - Preencher (zoom uniforme sem barras pretas)
 * - Esticar (ocupa 100% da tela sem cortar bordas)
 * - Ajustar (proporção original com cor fosca nas laterais)
 */
class FullscreenVideoActivity : Activity(), TextureView.SurfaceTextureListener {

    enum class ScaleMode(val label: String) {
        FILL("Preencher (Zoom)"),
        STRETCH("Esticar (100%)"),
        FIT("Ajustar (Fosco)")
    }

    private lateinit var rootLayout: FrameLayout
    private lateinit var textureView: TextureView
    private lateinit var controlsOverlay: LinearLayout
    private lateinit var btnPlayPause: Button
    private lateinit var btnMode: Button
    private lateinit var seekBar: SeekBar
    private lateinit var tvTime: TextView

    private var mediaPlayer: MediaPlayer? = null
    private var videoUri: Uri? = null
    private var videoWidth = 0
    private var videoHeight = 0
    private var scaleMode = ScaleMode.FILL
    private var controlsVisible = true
    private var matteColorHex = "#26282B"

    private val handler = Handler(Looper.getMainLooper())
    private val hideControlsRunnable = Runnable { setControlsVisible(false) }
    private val progressRunnable = object : Runnable {
        override fun run() {
            val mp = mediaPlayer
            if (mp != null && mp.isPlaying) {
                val pos = mp.currentPosition
                val dur = mp.duration.coerceAtLeast(1)
                seekBar.max = dur
                seekBar.progress = pos
                tvTime.text = "${formatMs(pos)} / ${formatMs(dur)}"
            }
            handler.postDelayed(this, 400)
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        val config = MattePreferences.load(this)
        matteColorHex = config.colorHex
        videoUri = intent?.data

        if (videoUri == null) {
            Toast.makeText(this, "Nenhum vídeo selecionado.", Toast.LENGTH_SHORT).show()
            finish()
            return
        }

        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            window.attributes = window.attributes.apply {
                layoutInDisplayCutoutMode =
                    WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES
            }
        }

        setContentView(buildUi())
        enterImmersiveMode()
        scheduleHideControls()
    }

    override fun onWindowFocusChanged(hasFocus: Boolean) {
        super.onWindowFocusChanged(hasFocus)
        if (hasFocus) enterImmersiveMode()
    }

    override fun onPause() {
        super.onPause()
        mediaPlayer?.let {
            if (it.isPlaying) {
                it.pause()
                btnPlayPause.text = "Reproduzir"
            }
        }
    }

    override fun onDestroy() {
        handler.removeCallbacksAndMessages(null)
        releasePlayer()
        super.onDestroy()
    }

    private fun dp(value: Int): Int = (value * resources.displayMetrics.density).toInt()

    private fun roundedBg(colorHex: String, radiusDp: Int = 12): GradientDrawable {
        return GradientDrawable().apply {
            setColor(Color.parseColor(colorHex))
            cornerRadius = dp(radiusDp).toFloat()
        }
    }

    private fun buildUi(): View {
        val bgInt = try {
            Color.parseColor(matteColorHex)
        } catch (_: IllegalArgumentException) {
            Color.parseColor("#26282B")
        }

        rootLayout = FrameLayout(this).apply {
            setBackgroundColor(bgInt)
            setOnClickListener {
                setControlsVisible(!controlsVisible)
                if (controlsVisible) scheduleHideControls()
            }
        }

        textureView = TextureView(this).apply {
            surfaceTextureListener = this@FullscreenVideoActivity
            addOnLayoutChangeListener { _, _, _, _, _, _, _, _, _ ->
                applyVideoMatrix()
            }
        }
        rootLayout.addView(
            textureView,
            FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT,
                Gravity.CENTER
            )
        )

        controlsOverlay = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.BOTTOM
            setPadding(dp(20), dp(16), dp(20), dp(20))
            setBackgroundColor(Color.parseColor("#99141517"))
        }

        // Barra superior interna (Voltar + Modo de tela cheia)
        val topRow = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setPadding(0, 0, 0, dp(10))
        }

        val btnBack = Button(this).apply {
            text = "Voltar"
            isAllCaps = false
            textSize = 13f
            setTextColor(Color.parseColor("#EFECE6"))
            background = roundedBg("#24262A", 10)
            setOnClickListener { finish() }
        }
        topRow.addView(btnBack, LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.WRAP_CONTENT, dp(40)
        ).apply { rightMargin = dp(10) })

        btnMode = Button(this).apply {
            text = scaleMode.label
            isAllCaps = false
            textSize = 13f
            setTextColor(Color.parseColor("#141517"))
            background = roundedBg("#D89C63", 10)
            setPadding(dp(14), 0, dp(14), 0)
            setOnClickListener {
                cycleScaleMode()
                scheduleHideControls()
            }
        }
        topRow.addView(btnMode, LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.WRAP_CONTENT, dp(40)
        ))

        tvTime = TextView(this).apply {
            text = "0:00 / 0:00"
            textSize = 12f
            gravity = Gravity.END
            setTextColor(Color.parseColor("#EFECE6"))
        }
        topRow.addView(tvTime, LinearLayout.LayoutParams(
            0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f
        ))

        controlsOverlay.addView(topRow)

        // Barra inferior (Play/Pause + SeekBar)
        val bottomRow = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
        }

        btnPlayPause = Button(this).apply {
            text = "Pausar"
            isAllCaps = false
            textSize = 13f
            setTextColor(Color.parseColor("#EFECE6"))
            background = roundedBg("#24262A", 10)
            setOnClickListener {
                togglePlayPause()
                scheduleHideControls()
            }
        }
        bottomRow.addView(btnPlayPause, LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.WRAP_CONTENT, dp(42)
        ).apply { rightMargin = dp(12) })

        seekBar = SeekBar(this).apply {
            setOnSeekBarChangeListener(object : SeekBar.OnSeekBarChangeListener {
                override fun onProgressChanged(sb: SeekBar?, progress: Int, fromUser: Boolean) {
                    if (fromUser) {
                        mediaPlayer?.seekTo(progress)
                        val dur = mediaPlayer?.duration ?: 0
                        tvTime.text = "${formatMs(progress)} / ${formatMs(dur)}"
                    }
                }
                override fun onStartTrackingTouch(sb: SeekBar?) {
                    handler.removeCallbacks(hideControlsRunnable)
                }
                override fun onStopTrackingTouch(sb: SeekBar?) {
                    scheduleHideControls()
                }
            })
        }
        bottomRow.addView(seekBar, LinearLayout.LayoutParams(
            0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f
        ))

        controlsOverlay.addView(bottomRow)

        rootLayout.addView(
            controlsOverlay,
            FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.WRAP_CONTENT,
                Gravity.BOTTOM
            )
        )

        return rootLayout
    }

    private fun cycleScaleMode() {
        scaleMode = when (scaleMode) {
            ScaleMode.FILL -> ScaleMode.STRETCH
            ScaleMode.STRETCH -> ScaleMode.FIT
            ScaleMode.FIT -> ScaleMode.FILL
        }
        btnMode.text = scaleMode.label
        applyVideoMatrix()
    }

    private fun applyVideoMatrix() {
        val viewW = textureView.width.toFloat()
        val viewH = textureView.height.toFloat()
        if (viewW <= 0f || viewH <= 0f || videoWidth <= 0 || videoHeight <= 0) return

        val matrix = Matrix()
        val vRatio = videoWidth.toFloat() / videoHeight.toFloat()
        val sRatio = viewW / viewH

        val (scaleX, scaleY) = when (scaleMode) {
            ScaleMode.STRETCH -> Pair(1f, 1f)
            ScaleMode.FILL -> {
                if (vRatio > sRatio) {
                    Pair(vRatio / sRatio, 1f)
                } else {
                    Pair(1f, sRatio / vRatio)
                }
            }
            ScaleMode.FIT -> {
                if (vRatio > sRatio) {
                    Pair(1f, sRatio / vRatio)
                } else {
                    Pair(vRatio / sRatio, 1f)
                }
            }
        }

        matrix.setScale(scaleX, scaleY, viewW / 2f, viewH / 2f)
        textureView.setTransform(matrix)
    }

    private fun togglePlayPause() {
        val mp = mediaPlayer ?: return
        if (mp.isPlaying) {
            mp.pause()
            btnPlayPause.text = "Reproduzir"
        } else {
            mp.start()
            btnPlayPause.text = "Pausar"
        }
    }

    private fun setControlsVisible(visible: Boolean) {
        controlsVisible = visible
        controlsOverlay.visibility = if (visible) View.VISIBLE else View.GONE
        if (!visible) enterImmersiveMode()
    }

    private fun scheduleHideControls() {
        handler.removeCallbacks(hideControlsRunnable)
        handler.postDelayed(hideControlsRunnable, 4000)
    }

    private fun enterImmersiveMode() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            window.insetsController?.let { controller ->
                controller.hide(WindowInsets.Type.statusBars() or WindowInsets.Type.navigationBars())
                controller.systemBarsBehavior =
                    WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
            }
        } else {
            @Suppress("DEPRECATION")
            window.decorView.systemUiVisibility =
                View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY or
                    View.SYSTEM_UI_FLAG_FULLSCREEN or
                    View.SYSTEM_UI_FLAG_HIDE_NAVIGATION or
                    View.SYSTEM_UI_FLAG_LAYOUT_STABLE or
                    View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN or
                    View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
        }
    }

    override fun onSurfaceTextureAvailable(surface: SurfaceTexture, width: Int, height: Int) {
        val uri = videoUri ?: return
        releasePlayer()
        try {
            val mp = MediaPlayer().apply {
                setDataSource(this@FullscreenVideoActivity, uri)
                setSurface(Surface(surface))
                isLooping = false
                setOnPreparedListener { player ->
                    this@FullscreenVideoActivity.videoWidth = player.videoWidth
                    this@FullscreenVideoActivity.videoHeight = player.videoHeight
                    applyVideoMatrix()
                    seekBar.max = player.duration.coerceAtLeast(1)
                    tvTime.text = "0:00 / ${formatMs(player.duration)}"
                    player.start()
                    btnPlayPause.text = "Pausar"
                    handler.post(progressRunnable)
                }
                setOnVideoSizeChangedListener { _, w, h ->
                    this@FullscreenVideoActivity.videoWidth = w
                    this@FullscreenVideoActivity.videoHeight = h
                    applyVideoMatrix()
                }
                setOnCompletionListener {
                    btnPlayPause.text = "Reproduzir"
                    setControlsVisible(true)
                }
                setOnErrorListener { _, _, _ ->
                    Toast.makeText(
                        this@FullscreenVideoActivity,
                        "Formato de vídeo não suportado.",
                        Toast.LENGTH_SHORT
                    ).show()
                    true
                }
                prepareAsync()
            }
            mediaPlayer = mp
        } catch (_: Exception) {
            Toast.makeText(this, "Não foi possível abrir o vídeo.", Toast.LENGTH_SHORT).show()
            finish()
        }
    }

    override fun onSurfaceTextureSizeChanged(surface: SurfaceTexture, width: Int, height: Int) {
        applyVideoMatrix()
    }

    override fun onSurfaceTextureDestroyed(surface: SurfaceTexture): Boolean {
        releasePlayer()
        return true
    }

    override fun onSurfaceTextureUpdated(surface: SurfaceTexture) {}

    private fun releasePlayer() {
        handler.removeCallbacks(progressRunnable)
        mediaPlayer?.let {
            try {
                if (it.isPlaying) it.stop()
            } catch (_: Exception) {}
            try {
                it.release()
            } catch (_: Exception) {}
        }
        mediaPlayer = null
    }

    private fun formatMs(ms: Int): String {
        val totalSec = (ms / 1000).coerceAtLeast(0)
        val m = totalSec / 60
        val s = totalSec % 60
        return String.format("%d:%02d", m, s)
    }
}
