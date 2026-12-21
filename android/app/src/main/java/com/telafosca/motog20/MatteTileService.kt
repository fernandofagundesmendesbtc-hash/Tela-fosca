package com.telafosca.motog20

import android.content.Intent
import android.provider.Settings
import android.service.quicksettings.Tile
import android.service.quicksettings.TileService

/**
 * Atalho rápido na barra de notificações do Moto G20 para ligar/desligar
 * as barras foscas com 1 toque.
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
