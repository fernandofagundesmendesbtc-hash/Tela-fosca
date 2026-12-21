package com.telafosca.motog20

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
            Color.parseColor("#26282B")
        }
        val alpha = ((opacityPercent.coerceIn(20, 100) / 100f) * 255f).toInt()
        return Color.argb(alpha, Color.red(base), Color.green(base), Color.blue(base))
    }
}

object MattePreferences {
    private const val PREF_NAME = "tela_fosca_prefs"

    const val DEFAULT_COLOR = "#26282B"
    const val DEFAULT_WIDTH_PX = 160
    const val DEFAULT_OPACITY = 100
    const val DEFAULT_GRAIN = 12
    const val DEFAULT_LANDSCAPE_ONLY = true
    const val DEFAULT_COVER_NOTCH = true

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
