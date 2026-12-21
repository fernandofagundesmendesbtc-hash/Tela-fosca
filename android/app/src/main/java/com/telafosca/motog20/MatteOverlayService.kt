package com.telafosca.motog20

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
        const val ACTION_START = "com.telafosca.motog20.START"
        const val ACTION_UPDATE = "com.telafosca.motog20.UPDATE"
        const val ACTION_STOP = "com.telafosca.motog20.STOP"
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

        val leftParams = buildOverlayParams(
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
            windowManager.addView(it, leftParams)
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
