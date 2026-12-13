package com.rezadev.walletkeepalive

import android.content.Context
import android.content.Intent
import android.util.Log
import androidx.core.content.ContextCompat
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class WalletKeepAliveModule : Module() {
    override fun definition() = ModuleDefinition {
        Name("WalletKeepAlive")

        Function("start") { title: String, channelName: String ->
            val context = context() ?: return@Function false
            val intent = Intent(context, WalletKeepAliveService::class.java)
                .putExtra(WalletKeepAliveService.EXTRA_TITLE, title)
                .putExtra(WalletKeepAliveService.EXTRA_CHANNEL_NAME, channelName)
            try {
                ContextCompat.startForegroundService(context, intent)
                true
            } catch (e: Exception) {
                Log.w(TAG, "Could not start the keep-alive service", e)
                false
            }
        }

        Function("stop") {
            context()?.let { it.stopService(Intent(it, WalletKeepAliveService::class.java)) }
            Unit
        }
    }

    private fun context(): Context? = appContext.reactContext?.applicationContext

    companion object {
        private const val TAG = "WalletKeepAlive"
    }
}
