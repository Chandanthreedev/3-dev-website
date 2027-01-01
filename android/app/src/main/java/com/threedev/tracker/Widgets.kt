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
        val providers = listOf(
            QuickWidget::class.java to R.layout.widget,
            DashboardWidget::class.java to R.layout.widget_dash,
            FullWidget::class.java to R.layout.widget_full,
            FocusWidget::class.java to R.layout.widget_focus,
            FinanceWidget::class.java to R.layout.widget_finance,
            HabitWidget::class.java to R.layout.widget_habit,
            MoodWidget::class.java to R.layout.widget_mood,
            WaterWidget::class.java to R.layout.widget_water,
            NotesWidget::class.java to R.layout.widget_notes
        )
        providers.forEach { (k, l) ->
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
        bind(R.id.task, "Add a task: ")
        v.setOnClickPendingIntent(R.id.open, PendingIntent.getActivity(c, 1, Intent(c, MainActivity::class.java), PendingIntent.FLAG_IMMUTABLE))

        if (layout == R.layout.widget) return v

        val s = JSONObject(c.getSharedPreferences("widget", Context.MODE_PRIVATE).getString("summary", null) ?: "{}")
        val now = Date()
        val fresh = s.optString("date") == SimpleDateFormat("yyyy-MM-dd", Locale.US).format(now)
        val h = Calendar.getInstance().get(Calendar.HOUR_OF_DAY)
        val hello = if (h < 12) "Good morning" else if (h < 17) "Good afternoon" else "Good evening"

        when (layout) {
            R.layout.widget_dash -> {
                v.setTextViewText(R.id.open, "3 DEV · " + SimpleDateFormat("d MMM", Locale.getDefault()).format(now))
                v.setTextViewText(R.id.fin, if (fresh) "In ₹${s.optDouble("income", 0.0)}   Out ₹${s.optDouble("expense", 0.0)}" else "Open app to refresh")
                v.setTextViewText(R.id.net, if (fresh) "Net today ₹${s.optDouble("income", 0.0) - s.optDouble("expense", 0.0)}" else "")
            }
            R.layout.widget_full -> {
                v.setTextViewText(R.id.open, "3 DEV · " + SimpleDateFormat("d MMM", Locale.getDefault()).format(now))
                v.setTextViewText(R.id.nexttask, if (fresh) s.optString("taskList").lineSequence().firstOrNull()?.ifEmpty { "No task today" } ?: "No task today" else "Open app to refresh")
                v.setTextViewText(R.id.nextevent, if (fresh) s.optString("events").lineSequence().firstOrNull()?.ifEmpty { "No upcoming event" } ?: "No upcoming event" else "")
            }
            R.layout.widget_focus -> {
                val done = if (fresh) s.optInt("done") else 0
                val total = if (fresh) s.optInt("tasks") else 0
                v.setTextViewText(R.id.progress, if (fresh) "$done / $total tasks" else "Open app to refresh")
                v.setTextViewText(R.id.next, if (fresh) (s.optString("taskList").lineSequence().firstOrNull()?.ifEmpty { "No tasks today" } ?: "No tasks today") else "Open app to refresh")
                v.setOnClickPendingIntent(R.id.open, PendingIntent.getActivity(c, 2, Intent(c, MainActivity::class.java), PendingIntent.FLAG_IMMUTABLE))
            }
            R.layout.widget_finance -> {
                v.setTextViewText(R.id.inout, if (fresh) "In ₹${s.optDouble("income", 0.0)}   Out ₹${s.optDouble("expense", 0.0)}" else "Open app to refresh")
                v.setTextViewText(R.id.net, if (fresh) "Net today ₹${s.optDouble("income", 0.0) - s.optDouble("expense", 0.0)}" else "")
                v.setOnClickPendingIntent(R.id.open, PendingIntent.getActivity(c, 3, Intent(c, MainActivity::class.java), PendingIntent.FLAG_IMMUTABLE))
            }
            R.layout.widget_habit -> {
                val kept = if (fresh) s.optInt("habitsKept") else 0
                val total = if (fresh) s.optInt("habits") else 0
                v.setTextViewText(R.id.kept, if (fresh) "$kept / $total kept" else "Open app to refresh")
                v.setOnClickPendingIntent(R.id.open, PendingIntent.getActivity(c, 4, Intent(c, MainActivity::class.java), PendingIntent.FLAG_IMMUTABLE))
            }
            R.layout.widget_mood -> {
                val mood = if (fresh) s.optInt("mood", 0) else 0
                val emoji = when (mood) { 1 -> "😞"; 2 -> "😕"; 3 -> "😐"; 4 -> "🙂"; 5 -> "😄"; else -> "—" }
                v.setTextViewText(R.id.mood, emoji)
                v.setTextViewText(R.id.label, if (mood in 1..5) "Mood ${mood}/5" else "No mood logged")
                v.setOnClickPendingIntent(R.id.open, PendingIntent.getActivity(c, 5, Intent(c, MainActivity::class.java), PendingIntent.FLAG_IMMUTABLE))
            }
            R.layout.widget_water -> {
                val ml = if (fresh) s.optInt("waterMl") else 0
                val goal = if (fresh) s.optInt("waterGoal", 4000) else 4000
                v.setTextViewText(R.id.progress, if (fresh) "$ml / $goal ml" else "Open app to refresh")
                v.setOnClickPendingIntent(R.id.add, PendingIntent.getActivity(c, 6, Intent(c, QuickAddActivity::class.java).putExtra("prefix", "Log water: ").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_IMMUTABLE))
                v.setOnClickPendingIntent(R.id.open, PendingIntent.getActivity(c, 7, Intent(c, MainActivity::class.java), PendingIntent.FLAG_IMMUTABLE))
            }
            R.layout.widget_notes -> {
                val raw = if (fresh) s.optString("notes", "") else ""
                val note = if (fresh && raw.isNotBlank()) raw else "No notes yet"
                v.setTextViewText(R.id.last, note)
                v.setOnClickPendingIntent(R.id.add, PendingIntent.getActivity(c, 8, Intent(c, QuickAddActivity::class.java).putExtra("prefix", "Add a note: ").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_IMMUTABLE))
                v.setOnClickPendingIntent(R.id.open, PendingIntent.getActivity(c, 9, Intent(c, MainActivity::class.java), PendingIntent.FLAG_IMMUTABLE))
            }
        }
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
class FocusWidget : BaseWidget(R.layout.widget_focus)
class FinanceWidget : BaseWidget(R.layout.widget_finance)
class HabitWidget : BaseWidget(R.layout.widget_habit)
class MoodWidget : BaseWidget(R.layout.widget_mood)
class WaterWidget : BaseWidget(R.layout.widget_water)
class NotesWidget : BaseWidget(R.layout.widget_notes)
