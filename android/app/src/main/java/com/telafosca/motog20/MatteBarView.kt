package com.telafosca.motog20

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
 * Desenha a cor fosca com textura leve (granulação) para suavizar as bordas
 * na tela IPS LCD do Moto G20 sem bloquear toques.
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
