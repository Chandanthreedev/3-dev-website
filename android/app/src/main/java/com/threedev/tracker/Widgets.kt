package com.threedev.tracker
import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.widget.RemoteViews
import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.*

object Widgets {
    fun refresh(c: Context) {
        val m = AppWidgetManager.getInstance(c)
        listOf(QuickWidget::class.java to R.layout.widget, DashboardWidget::class.java to R.layout.widget_dash,
            FullWidget::class.java to R.layout.widget_full).forEach { (k, l) ->
            m.getAppWidgetIds(ComponentName(c, k)).forEach { m.updateAppWidget(it, build(c, l)) }
        }
    }
    fun build(c: Context, layout: Int): RemoteViews {
        val v = RemoteViews(c.packageName, layout)
        fun bind(id: Int, prefix: String, voice: Boolean = false) {
            val i = Intent(c, QuickAddActivity::class.java).setData(Uri.parse("d3://$id"))
                .putExtra("prefix", prefix).putExtra("voice", voice)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TASK)
            v.setOnClickPendingIntent(id, PendingIntent.getActivity(c, id, i, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT))
        }
        bind(R.id.mic, "", true); bind(R.id.money, ""); bind(R.id.note, "Add a note: ")
        bind(R.id.event, "Schedule "); bind(R.id.task, "Add a task: ")
        v.setOnClickPendingIntent(R.id.open, PendingIntent.getActivity(c, 1, Intent(c, MainActivity::class.java), PendingIntent.FLAG_IMMUTABLE))
        if (layout == R.layout.widget) return v
        val s = JSONObject(c.getSharedPreferences("widget", Context.MODE_PRIVATE).getString("summary", null) ?: "{}")
        val now = Date()
        val fresh = s.optString("date") == SimpleDateFormat("yyyy-MM-dd", Locale.US).format(now)
        val h = Calendar.getInstance().get(Calendar.HOUR_OF_DAY)
        val hello = if (h < 12) "Good morning" else if (h < 17) "Good afternoon" else "Good evening"
        v.setTextViewText(R.id.open, "3 DEV · " + SimpleDateFormat("d MMM", Locale.getDefault()).format(now))
        v.setTextViewText(R.id.fin, if (fresh) "In ₹${s.optLong("income")}   Out ₹${s.optLong("expense")}" else "Open app to refresh")
        v.setTextViewText(R.id.info, if (fresh) "${s.optInt("tasks")} tasks today · ${s.optInt("notes")} notes" else "")
        v.setTextViewText(R.id.net, if (fresh) "Net today ₹${s.optLong("income") - s.optLong("expense")}" else "")
        v.setTextViewText(R.id.nexttask, if (fresh) s.optString("taskList").lineSequence().first().ifEmpty { "No task today" } else "Open app to refresh")
        v.setTextViewText(R.id.nextevent, if (fresh) s.optString("events").lineSequence().first().ifEmpty { "No upcoming event" } else "")
        return v
    }
}
open class BaseWidget(private val layout: Int) : AppWidgetProvider() {
    override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
        ids.forEach { manager.updateAppWidget(it, Widgets.build(context, layout)) }
    }
}
class QuickWidget : BaseWidget(R.layout.widget)
class DashboardWidget : BaseWidget(R.layout.widget_dash)
class FullWidget : BaseWidget(R.layout.widget_full)
