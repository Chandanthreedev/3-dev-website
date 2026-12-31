package com.threedev.tracker

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.net.ConnectivityManager
import android.net.NetworkCapabilities

class ConnectivityReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val cm = context.getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager
        val net = cm.activeNetwork ?: return
        val caps = cm.getNetworkCapabilities(net) ?: return
        if (caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)) {
            // Connectivity returned: MainActivity (if running) will drain the queue.
            // No JS engine can run while the WebView is closed, so this is a best-effort signal.
        }
    }
}
