package com.threedev.tracker

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

class BootReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action != Intent.ACTION_BOOT_COMPLETED) return
        // Ensure the Room database exists after a reboot so the widget keeps working.
        QuickDatabase.get(context)
    }
}
