package com.threedev.tracker
import android.app.*
import android.content.*
import android.net.Uri
import org.json.JSONObject
import java.io.File
import java.text.SimpleDateFormat
import java.util.Locale

object Reminders {
    fun schedule(c: Context) {
        try {
            val file = File(c.filesDir, "snapshot.json")
            if (!file.exists()) return
            val list = JSONObject(file.readText()).optJSONArray("reminders") ?: return
            val alarms = c.getSystemService(AlarmManager::class.java)
            val prefs = c.getSharedPreferences("reminders", Context.MODE_PRIVATE)
            fun pending(id: String, title: String) = PendingIntent.getBroadcast(c, 0,
                Intent(c, ReminderReceiver::class.java).setData(Uri.fromParts("d3r", id, null)).putExtra("title", title),
                PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
            prefs.getStringSet("ids", emptySet())!!.forEach { alarms.cancel(pending(it, "")) }
            val ids = mutableSetOf<String>()
            val format = SimpleDateFormat("yyyy-MM-dd HH:mm", Locale.US)
            val now = System.currentTimeMillis()
            for (i in 0 until list.length()) {
                val r = list.optJSONObject(i) ?: continue
                if (r.optBoolean("done")) continue
                var at = runCatching { format.parse(r.optString("date") + " " + r.optString("time"))!!.time }.getOrNull() ?: continue
                if (r.optString("repeat") == "daily") while (at <= now) at += 86400000L
                if (at <= now) continue
                val id = r.optString("id")
                alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pending(id, r.optString("title")))
                ids.add(id)
                if (ids.size >= 100) break
            }
            prefs.edit().putStringSet("ids", ids).apply()
        } catch (_: Exception) { }
    }
}

class ReminderReceiver : BroadcastReceiver() {
    override fun onReceive(c: Context, i: Intent) {
        if (i.action == Intent.ACTION_BOOT_COMPLETED) { Reminders.schedule(c); return }
        val n = c.getSystemService(NotificationManager::class.java)
        n.createNotificationChannel(NotificationChannel("reminders", "Reminders", NotificationManager.IMPORTANCE_HIGH))
        val open = PendingIntent.getActivity(c, 0, Intent(c, MainActivity::class.java), PendingIntent.FLAG_IMMUTABLE)
        n.notify(i.dataString.hashCode(), Notification.Builder(c, "reminders")
            .setSmallIcon(R.drawable.ic_launcher_monochrome).setContentTitle("3 DEV reminder")
            .setContentText(i.getStringExtra("title")).setContentIntent(open).setAutoCancel(true).build())
        Reminders.schedule(c)
    }
}
