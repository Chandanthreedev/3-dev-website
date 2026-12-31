package com.threedev.tracker

import android.app.Activity
import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
import android.os.Bundle
import android.speech.RecognizerIntent
import android.widget.Button
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.RemoteViews
import android.widget.Toast
import androidx.room.Dao
import androidx.room.Database
import androidx.room.Entity
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.PrimaryKey
import androidx.room.Query
import androidx.room.Room
import androidx.room.RoomDatabase
import androidx.room.migration.Migration
import androidx.sqlite.db.SupportSQLiteDatabase
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.runBlocking
import org.json.JSONArray
import org.json.JSONObject
import java.util.UUID

@Entity(tableName = "quick_queue")
data class QueueEntry(
    @PrimaryKey val id: String,
    val text: String,
    val prefix: String? = null,
    val source: String = "widget",
    val createdAt: Long
)

@Dao
interface QueueDao {
    @Query("SELECT * FROM quick_queue ORDER BY createdAt ASC")
    suspend fun all(): List<QueueEntry>

    @Insert(onConflict = OnConflictStrategy.IGNORE)
    suspend fun insert(entry: QueueEntry): Long

    @Query("DELETE FROM quick_queue WHERE id IN (:ids)")
    suspend fun remove(ids: List<String>)

    @Query("SELECT COUNT(*) FROM quick_queue WHERE text = :text AND createdAt > :since")
    suspend fun recentDuplicateCount(text: String, since: Long): Int
}

@Database(entities = [QueueEntry::class], version = 2, exportSchema = false)
abstract class QuickDatabase : RoomDatabase() {
    abstract fun queueDao(): QueueDao

    companion object {
        @Volatile private var instance: QuickDatabase? = null
        fun get(context: Context): QuickDatabase = instance ?: synchronized(this) {
            instance ?: Room.databaseBuilder(context.applicationContext, QuickDatabase::class.java, "3dev-local.db")
                .addMigrations(MIGRATION_1_2)
                .build().also { instance = it }
        }
    }
}

val MIGRATION_1_2 = object : Migration(1, 2) {
    override fun migrate(database: SupportSQLiteDatabase) {
        database.execSQL("ALTER TABLE quick_queue ADD COLUMN prefix TEXT")
        database.execSQL("ALTER TABLE quick_queue ADD COLUMN source TEXT NOT NULL DEFAULT 'widget'")
    }
}

object Queue {
    fun all(c: Context): JSONArray = runBlocking(Dispatchers.IO) {
        JSONArray().also { out ->
            try {
                QuickDatabase.get(c).queueDao().all().forEach { row ->
                    out.put(JSONObject().put("id", row.id).put("text", row.text)
                        .put("at", row.createdAt).put("prefix", row.prefix ?: ""))
                }
            } catch (e: Exception) { /* queue not yet initialised */ }
        }
    }

    fun add(c: Context, text: String, prefix: String? = null): Boolean = runBlocking(Dispatchers.IO) {
        val clean = text.trim()
        if (clean.isEmpty()) return@runBlocking false
        val dao = QuickDatabase.get(c).queueDao()
        val now = System.currentTimeMillis()
        if (dao.recentDuplicateCount(clean, now - 60_000L) > 0) return@runBlocking false
        dao.insert(QueueEntry(UUID.randomUUID().toString(), clean, prefix, "widget", now)) >= 0L
    }

    fun remove(c: Context, ids: JSONArray) = runBlocking(Dispatchers.IO) {
        try {
            val values = (0 until ids.length()).map { ids.getString(it) }
            if (values.isNotEmpty()) QuickDatabase.get(c).queueDao().remove(values)
        } catch (e: Exception) { /* ignore */ }
    }
}

class QuickAddActivity : Activity() {
    private lateinit var box: EditText
    override fun onCreate(b: Bundle?) {
        super.onCreate(b)
        title = "3 DEV Quick Add"
        val shared = if (intent.action == Intent.ACTION_SEND) intent.getStringExtra(Intent.EXTRA_TEXT) else null
        val prefix = if (shared != null) "Add a note: " else intent.getStringExtra("prefix") ?: ""
        box = EditText(this).apply {
            hint = if (prefix.isNotEmpty()) "$prefix..." else "e.g. Received ₹5,000 salary"
            minLines = 3
            setSingleLine(false)
        }
        // keep shared text as one note, never as separate commands
        shared?.let { box.setText(it.replace(Regex("[.!?;]+\\s+|\\n+"), " — ")) }
        val voice = Button(this).apply {
            text = "🎙 Speak"
            setOnClickListener {
                try {
                    startActivityForResult(
                        Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH)
                            .putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
                            .putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS, 2500L)
                            .putExtra(RecognizerIntent.EXTRA_PROMPT, "Speak your 3 DEV entry"), 1)
                } catch (_: ActivityNotFoundException) { toast("Voice input is not available on this device") }
            }
        }
        val save = Button(this).apply {
            text = "Save to 3 DEV"
            setOnClickListener {
                val t = box.text.toString().trim()
                if (t.isEmpty()) toast("Type or speak something first")
                else if (Queue.add(this@QuickAddActivity, prefix + t, if (prefix.isNotEmpty()) prefix else null)) {
                    toast("Queued. Processing in 3 DEV…")
                    startActivity(Intent(this@QuickAddActivity, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
                    finish()
                } else toast("This entry was already submitted recently, or could not be saved")
            }
        }
        setContentView(LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(32, 24, 32, 24)
            addView(box, LinearLayout.LayoutParams(-1, 0, 1f))
            addView(voice)
            addView(save)
        })
        if (b == null && intent.getBooleanExtra("voice", false)) voice.performClick()
    }

    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        if (requestCode == 1 && resultCode == RESULT_OK) {
            data?.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS)?.firstOrNull()?.let { box.setText(it.trim().replaceFirstChar { c -> c.uppercase() }.trimEnd('.') + ".") }
        }
    }

    private fun toast(s: String) = Toast.makeText(this, s, Toast.LENGTH_LONG).show()
}

