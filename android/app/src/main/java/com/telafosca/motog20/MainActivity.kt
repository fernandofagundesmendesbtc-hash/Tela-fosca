package com.telafosca.motog20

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

    companion object {
        private const val REQ_PICK_VIDEO = 202
    }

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

    @Deprecated("Deprecated in Java")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        if (requestCode == REQ_PICK_VIDEO && resultCode == RESULT_OK) {
            val uri = data?.data ?: return
            try {
                contentResolver.takePersistableUriPermission(
                    uri,
                    Intent.FLAG_GRANT_READ_URI_PERMISSION
                )
            } catch (_: Exception) {}
            val playIntent = Intent(this, FullscreenVideoActivity::class.java).apply {
                this.data = uri
                addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
            }
            startActivity(playIntent)
        }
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

        root.addView(TextView(this).apply {
            text = "Tela Fosca"
            textSize = 26f
            typeface = Typeface.create("sans-serif-medium", Typeface.BOLD)
            setTextColor(Color.parseColor("#EFECE6"))
        })

        root.addView(TextView(this).apply {
            text = "Tela cheia 20:9 e barras foscas para o Moto G20 (720×1600)."
            textSize = 14f
            setTextColor(Color.parseColor("#9B9DA3"))
            setPadding(0, dp(6), 0, dp(18))
        })

        // Bloco principal: Tela Cheia Real
        val fullscreenCard = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            background = roundedBg("#1C1E21", 18, "#303338")
            setPadding(dp(18), dp(18), dp(18), dp(18))
        }
        fullscreenCard.addView(TextView(this).apply {
            text = "Tela cheia (sem barras pretas)"
            textSize = 15f
            typeface = Typeface.create("sans-serif-medium", Typeface.BOLD)
            setTextColor(Color.parseColor("#EFECE6"))
        })
        fullscreenCard.addView(TextView(this).apply {
            text = "O Android não deixa um app esticar a tela dentro de jogos ou Netflix diretamente. Use os dois modos reais abaixo:"
            textSize = 12f
            setTextColor(Color.parseColor("#9B9DA3"))
            setPadding(0, dp(6), 0, dp(14))
        })

        val btnOpenVideo = Button(this).apply {
            text = "Abrir vídeo em Tela Cheia (Zoom / Esticar)"
            isAllCaps = false
            textSize = 14f
            typeface = Typeface.create("sans-serif-medium", Typeface.BOLD)
            setTextColor(Color.parseColor("#141517"))
            background = roundedBg("#D89C63", 12)
            setPadding(dp(14), dp(14), dp(14), dp(14))
            setOnClickListener { pickVideoForFullscreen() }
        }
        fullscreenCard.addView(btnOpenVideo, LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT,
            LinearLayout.LayoutParams.WRAP_CONTENT
        ).apply { bottomMargin = dp(10) })

        val btnDisplaySettings = Button(this).apply {
            text = "Forçar Tela Cheia em apps (Ajustes do Moto G20)"
            isAllCaps = false
            textSize = 13f
            setTextColor(Color.parseColor("#EFECE6"))
            background = roundedBg("#24262A", 12, "#3A3D42")
            setPadding(dp(14), dp(12), dp(14), dp(12))
            setOnClickListener { openDisplayFullscreenSettings() }
        }
        fullscreenCard.addView(btnDisplaySettings, LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT,
            LinearLayout.LayoutParams.WRAP_CONTENT
        ))

        root.addView(fullscreenCard, LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT,
            LinearLayout.LayoutParams.WRAP_CONTENT
        ).apply { bottomMargin = dp(20) })

        // Seção secundária: Sobreposição de barras foscas
        root.addView(TextView(this).apply {
            text = "Ou usar cor fosca sobre as bordas"
            textSize = 13f
            typeface = Typeface.create("sans-serif-medium", Typeface.BOLD)
            setTextColor(Color.parseColor("#9B9DA3"))
            setPadding(0, 0, 0, dp(10))
        })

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

        val slidersCard = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            background = roundedBg("#1C1E21", 18)
            setPadding(dp(18), dp(18), dp(18), dp(18))
        }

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

    private fun pickVideoForFullscreen() {
        val intent = Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
            addCategory(Intent.CATEGORY_OPENABLE)
            type = "video/*"
        }
        try {
            startActivityForResult(intent, REQ_PICK_VIDEO)
        } catch (_: Exception) {
            Toast.makeText(this, "Nenhum seletor de vídeo encontrado.", Toast.LENGTH_SHORT).show()
        }
    }

    private fun openDisplayFullscreenSettings() {
        try {
            startActivity(Intent(Settings.ACTION_DISPLAY_SETTINGS))
            Toast.makeText(
                this,
                "Toque em 'Tela cheia' ou 'Exibição de apps' para ativar 20:9.",
                Toast.LENGTH_LONG
            ).show()
        } catch (_: Exception) {
            try {
                startActivity(Intent(Settings.ACTION_SETTINGS))
            } catch (_: Exception) {}
        }
    }

    private fun openOverlayPermission() {
        val intent = Intent(
            Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
            Uri.parse("package:$packageName")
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
        tvWidth.text = "Largura de cada barra: ${config.barWidthPx} px"
        tvOpacity.text = "Opacidade: ${config.opacityPercent}%"
        tvGrain.text = "Textura fosca (granulação): ${config.grainPercent}%"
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
