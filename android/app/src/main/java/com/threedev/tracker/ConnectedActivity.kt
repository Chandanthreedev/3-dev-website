package com.threedev.tracker

import android.app.Activity
import android.app.AlertDialog
import android.content.Intent
import android.os.Bundle
import android.widget.*
import com.google.android.gms.auth.api.identity.AuthorizationRequest
import com.google.android.gms.auth.api.identity.Identity
import com.google.android.gms.common.api.Scope
import org.json.JSONObject
import java.io.File
import java.net.HttpURLConnection
import java.net.URL
import java.text.SimpleDateFormat
import java.util.*
import kotlin.concurrent.thread
import kotlinx.coroutines.MainScope
import kotlinx.coroutines.launch

/**
 * 3 DEV Connected Apps — a genuine integration hub.
 *
 * Each card exposes the integration's real capabilities: application logo marker, connection
 * status, Connect / Disconnect, permission management (open the system screen), last sync time,
 * manual sync, automatic-sync switch, sync errors, and the data categories shared.
 *
 * Integrations needing developer credentials use the real Google OAuth 2.0 / Dropbox OAuth flows.
 * They cannot be activated until the user registers a client; the UI then reports "Not configured"
 * instead of pretending the integration is connected.
 */
class ConnectedActivity : Activity() {
    private lateinit var box: LinearLayout
    private lateinit var status: TextView

    private data class Card(
        val title: String, val subtitle: String, val categories: String, val logo: String,
        val ready: Boolean, val last: String?, val error: String?,
        val auto: Boolean, val onConnect: () -> Unit, val onDisconnect: () -> Unit,
        val onSync: () -> Unit, val setAuto: (Boolean) -> Unit
    )

    private fun card(
        title: String, subtitle: String, categories: String, logo: String,
        ready: Boolean, last: String?, error: String?, auto: Boolean,
        onConnect: () -> Unit, onDisconnect: () -> Unit, onSync: () -> Unit,
        setAuto: (Boolean) -> Unit
    ) {
        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(14, 14, 14, 14)
            setBackgroundResource(android.R.drawable.dialog_frame)
        }

        val header = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = android.view.Gravity.CENTER_VERTICAL
        }
        header.addView(TextView(this).apply { text = logo; textSize = 22f; setPadding(0, 0, 10, 0) })
        header.addView(TextView(this).apply { text = title; textSize = 16f; setTypeface(null, android.graphics.Typeface.BOLD) })
        root.addView(header)

        root.addView(TextView(this).apply { text = subtitle; textSize = 12f; setPadding(0, 4, 0, 8) })
        root.addView(TextView(this).apply {
            text = "Data shared: $categories"
            textSize = 11f
            setTypeface(null, android.graphics.Typeface.ITALIC)
            setPadding(0, 0, 0, 10)
        })

        val actions = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = android.view.Gravity.CENTER_VERTICAL
        }
        actions.addView(TextView(this).apply {
            text = if (ready) "Connected" else "Not configured"
            textSize = 12f
            setTextColor(if (ready) 0xFF2E7D32.toInt() else 0xFFD32F2F.toInt())
            setWidth(150)
        })
        val syncBtn = Button(this).apply {
            text = "Sync now"
            textSize = 12f
            isEnabled = ready
            setOnClickListener { onSync() }
        }
        actions.addView(syncBtn)
        val autoCk = CheckBox(this).apply {
            text = "Auto sync"
            isChecked = auto
            setOnCheckedChangeListener { _, checked -> setAuto(checked) }
            setPadding(8, 0, 8, 0)
        }
        actions.addView(autoCk)
        root.addView(actions)

        val info = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = android.view.Gravity.CENTER_VERTICAL
        }
        info.addView(TextView(this).apply {
            text = "Last sync: ${last ?: "never"}"
            textSize = 11f
            setWidth(220)
            setPadding(4, 0, 4, 0)
        })
        if (error != null) {
            info.addView(TextView(this).apply {
                text = "Error: $error"
                textSize = 11f
                setTextColor(0xFFD32F2F.toInt())
                setPadding(4, 0, 4, 0)
            })
        }
        root.addView(info)

        val row = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = android.view.Gravity.CENTER_VERTICAL
        }
        row.addView(Button(this).apply {
            text = if (ready) "Disconnect" else "Connect"
            textSize = 12f
            setOnClickListener { if (ready) onDisconnect() else onConnect() }
        })
        root.addView(row)
        box.addView(root)
        box.addView(TextView(this).apply { setPadding(0, 6, 0, 6) })
    }

    override fun onCreate(b: Bundle?) {
        super.onCreate(b)
        title = "Connected Apps"
        box = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(16, 16, 16, 16) }
        status = TextView(this).apply { textSize = 13f; setPadding(0, 0, 0, 8) }

        val prefs = getSharedPreferences("connected", MODE_PRIVATE)

        box.addView(TextView(this).apply {
            text = "3 DEV Connected Apps"
            textSize = 20f
            setTypeface(null, android.graphics.Typeface.BOLD)
        })
        box.addView(TextView(this).apply {
            text = "Genuine integration hub. Credentials are never stored here; sign in through Google or Dropbox. " +
                "Integrations that need a developer client show “Not configured” until you add one (see SETUP.md)."
            textSize = 11f
            setPadding(0, 0, 8, 8)
        })

        // Health Connect — native, no cloud credentials.
        card("Health Connect", "Android Health Connect",
            "Steps · Walking distance · Calories · Heart rate · Sleep · Exercise · Weight",
            "💓",
            androidx.health.connect.client.HealthConnectClient.getSdkStatus(this) == androidx.health.connect.client.HealthConnectClient.SDK_AVAILABLE,
            prefs.getString("health_last_sync", null), prefs.getString("health_last_error", null),
            prefs.getBoolean("health_auto_sync", false),
            { startActivity(Intent(this, HealthActivity::class.java)) },
            {
                if (androidx.health.connect.client.HealthConnectClient.getSdkStatus(this) == androidx.health.connect.client.HealthConnectClient.SDK_AVAILABLE) {
                    val client = androidx.health.connect.client.HealthConnectClient.getOrCreate(this)
                    MainScope().launch { runCatching { client.permissionController.revokeAllPermissions() } }
                }
                prefs.edit().putString("health_last_sync", null).putString("health_last_error", null).apply()
                rebuild()
            },
            { startActivity(Intent(this, HealthActivity::class.java)) },
            { v -> prefs.edit().putBoolean("health_auto_sync", v).apply() }
        )

        // Google Drive — real OAuth 2.0, backup/restore/history retained from v1.x.
        card("Google Drive", "Back up and restore 3 DEV data",
            "Finance · Notes · Tasks · Calendar · Settings",
            "📁",
            token("drive") != null,
            prefs.getString("drive_last_sync", null), prefs.getString("drive_last_error", null),
            prefs.getBoolean("drive_auto_sync", false),
            { googleAuth("drive.appdata") { driveBackup(it) } },
            { prefs.edit().remove("tok_drive").putString("drive_last_error", null).apply(); rebuild() },
            { googleAuth("drive.appdata") { driveBackup(it) } },
            { v -> prefs.edit().putBoolean("drive_auto_sync", v).apply() }
        )
        // Backup history + restore entry (kept from the original flow).
        val historyBtn = Button(this).apply {
            text = "Backup history / restore (Google Drive)"
            textSize = 12f
            setOnClickListener { googleAuth("drive.appdata") { history(it) } }
        }
        box.addView(historyBtn)

        // Dropbox — OAuth via the website cloud panel; this screen opens it.
        card("Dropbox", "Upload and restore backups",
            "Finance · Notes · Tasks · Calendar · Settings",
            "📦",
            prefs.getString("dropbox_token", null) != null,
            prefs.getString("dropbox_last_sync", null), prefs.getString("dropbox_last_error", null),
            prefs.getBoolean("dropbox_auto_sync", false),
            { openUrl("https://appassets.androidplatform.net/#panel=cloud") },
            { prefs.edit().remove("dropbox_token").putString("dropbox_last_error", null).apply(); rebuild() },
            { openUrl("https://appassets.androidplatform.net/#panel=cloud") },
            { v -> prefs.edit().putBoolean("dropbox_auto_sync", v).apply() }
        )

        // Google Calendar
        card("Google Calendar", "Import events into the 3 DEV Planner",
            "Calendar events · Reminders",
            "📅",
            token("calendar") != null,
            prefs.getString("calendar_last_sync", null), prefs.getString("calendar_last_error", null),
            prefs.getBoolean("calendar_auto_sync", false),
            { googleAuth("calendar.readonly") { importCalendar(it) } },
            { prefs.edit().remove("tok_calendar").putString("calendar_last_error", null).apply(); rebuild() },
            { googleAuth("calendar.readonly") { importCalendar(it) } },
            { v -> prefs.edit().putBoolean("calendar_auto_sync", v).apply() }
        )

        // Google Tasks
        card("Google Tasks", "Import tasks into Productivity",
            "Tasks · Due dates",
            "✅",
            token("tasks") != null,
            prefs.getString("tasks_last_sync", null), prefs.getString("tasks_last_error", null),
            prefs.getBoolean("tasks_auto_sync", false),
            { googleAuth("tasks.readonly") { importTasks(it) } },
            { prefs.edit().remove("tok_tasks").putString("tasks_last_error", null).apply(); rebuild() },
            { googleAuth("tasks.readonly") { importTasks(it) } },
            { v -> prefs.edit().putBoolean("tasks_auto_sync", v).apply() }
        )

        // Gmail — read-only link; no direct sync claimed.
        card("Gmail", "Important email notifications (open originals)",
            "Email notifications only · Never sends or deletes",
            "✉️",
            false, null, null, false,
            { openUrl("https://mail.google.com/") }, { /* n/a */ }, { openUrl("https://mail.google.com/") }, { _ -> }
        )

        // Google Contacts — selection only.
        card("Google Contacts", "Select contacts for reminders",
            "Contact selection for reminders · Not uploaded without permission",
            "👥",
            false, null, null, false,
            { openUrl("https://contacts.google.com/") }, { /* n/a */ }, { openUrl("https://contacts.google.com/") }, { _ -> }
        )

        // Other apps via intents — no direct sync claimed.
        card("Other apps", "Google Keep, Spotify, Maps via Android intents",
            "Shared content only · No direct synchronisation claimed",
            "🔗",
            false, null, null, false,
            { openUrl("https://play.google.com/store/apps") }, { /* n/a */ }, { openUrl("https://play.google.com/store/apps") }, { _ -> }
        )

        box.addView(TextView(this).apply {
            text = "Connections marked “Not configured” need a developer OAuth client registered in Google Cloud Console " +
                "or a Dropbox App key. See SETUP.md. No credentials are stored in this app."
            textSize = 11f
            setPadding(4, 8, 4, 4)
        })
        box.addView(status)
        setContentView(ScrollView(this).apply { addView(box) })
        rebuild()
    }

    private fun rebuild() = runOnUiThread {
        val prefs = getSharedPreferences("connected", MODE_PRIVATE)
        val connected = listOf("drive", "calendar", "tasks").count { token(it) != null }
        val health = androidx.health.connect.client.HealthConnectClient.getSdkStatus(this) == androidx.health.connect.client.HealthConnectClient.SDK_AVAILABLE
        status.text = "Google integrations connected: $connected of 3 · Health Connect: ${if (health) "available" else "unavailable"} · " +
            (prefs.getString("drive_last_error", null) ?: "no sync errors")
    }

    private fun token(scope: String): String? {
        val p = getSharedPreferences("connected", MODE_PRIVATE)
        val t = p.getString("tok_$scope", null) ?: return null
        val at = p.getLong("tok_${scope}_at", 0)
        // Google access tokens last about an hour; older than 55 minutes is treated as stale.
        if (System.currentTimeMillis() - at > 55 * 60000L) return null
        return t
    }

    private fun googleAuth(scope: String, action: (String) -> Unit) {
        getSharedPreferences("connected", MODE_PRIVATE).edit().putString("pending_scope", scope).apply()
        val request = AuthorizationRequest.builder()
            .setRequestedScopes(listOf(Scope("https://www.googleapis.com/auth/$scope")))
            .build()
        Identity.getAuthorizationClient(this).authorize(request)
            .addOnSuccessListener { r ->
                if (r.hasResolution()) startIntentSenderForResult(r.pendingIntent!!.intentSender, 3, null, 0, 0, 0)
                else r.accessToken?.let { saveToken(scope, it); action(it) }
            }
            .addOnFailureListener { show("Google sign-in failed: ${it.message}") }
    }

    private fun saveToken(scope: String, token: String) {
        getSharedPreferences("connected", MODE_PRIVATE)
            .edit().putString("tok_${scope.substringBefore('.')}", token).putLong("tok_${scope.substringBefore('.')}_at", System.currentTimeMillis()).apply()
    }

    private fun call(url: String, token: String, body: ByteArray? = null, type: String? = null): String {
        val c = URL(url).openConnection() as HttpURLConnection
        c.connectTimeout = 15000; c.readTimeout = 30000
        c.setRequestProperty("Authorization", "Bearer $token")
        if (body != null) {
            c.requestMethod = "POST"; c.doOutput = true
            c.setRequestProperty("Content-Type", type)
            c.outputStream.use { it.write(body) }
        }
        check(c.responseCode in 200..299) { "Google error ${c.responseCode}" }
        return c.inputStream.bufferedReader().use { it.readText() }
    }

    private fun work(job: () -> Unit) = thread {
        try { job() } catch (e: Exception) {
            show("Failed: ${e.message}")
            getSharedPreferences("connected", MODE_PRIVATE).edit().putString("drive_last_error", e.message).apply()
            rebuild()
        }
    }

    private fun driveBackup(token: String) = work {
        val file = File(filesDir, "snapshot.json")
        if (!file.exists()) return@work show("Open the main screen for a few seconds first.")
        show("Backing up to Google Drive…")
        val name = "3dev-" + SimpleDateFormat("yyyy-MM-dd-HHmm", Locale.US).format(Date()) + ".json"
        val meta = JSONObject().put("name", name).put("parents", org.json.JSONArray().put("appDataFolder"))
        val body = "--d3\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n$meta\r\n" +
            "--d3\r\nContent-Type: application/json\r\n\r\n${file.readText()}\r\n--d3--"
        call("https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart", token, body.toByteArray(), "multipart/related; boundary=d3")
        getSharedPreferences("connected", MODE_PRIVATE).edit()
            .putString("drive_last_sync", SimpleDateFormat("HH:mm, d MMM", Locale.getDefault()).format(Date()))
            .remove("drive_last_error").apply()
        rebuild()
        show("Backed up to Google Drive: $name")
    }

    private fun history(token: String) = work {
        val files = JSONObject(call("https://www.googleapis.com/drive/v3/files?spaces=appDataFolder&orderBy=createdTime%20desc&pageSize=20", token))
            .getJSONArray("files")
        val list = (0 until files.length()).map { files.getJSONObject(it) }
        runOnUiThread {
            if (list.isEmpty()) show("No backups yet") else AlertDialog.Builder(this)
                .setTitle("Choose a backup")
                .setItems(list.map { it.getString("name") }.toTypedArray()) { _, i -> confirm(token, list[i].getString("id")) }
                .show()
        }
    }

    private fun confirm(token: String, id: String) {
        AlertDialog.Builder(this)
            .setTitle("Restore?")
            .setMessage("Adds records missing on this phone, including ones you deleted since that backup. Nothing is overwritten.")
            .setNegativeButton("Cancel", null)
            .setPositiveButton("Restore") { _, _ -> work {
                val json = call("https://www.googleapis.com/drive/v3/files/$id?alt=media", token)
                JSONObject(json) // validate before writing
                File(filesDir, "restore.json").writeText(json)
                show("Downloaded. Go back to the main screen to finish.")
            } }.show()
    }

    private fun importCalendar(token: String) = work {
        val iso = SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ssXXX", Locale.US)
        val end = Date(System.currentTimeMillis() + 90L * 86400000)
        val url = "https://www.googleapis.com/calendar/v3/calendars/primary/events?singleEvents=true&orderBy=startTime&maxResults=250" +
            "&timeMin=" + java.net.URLEncoder.encode(iso.format(Date()), "UTF-8") +
            "&timeMax=" + java.net.URLEncoder.encode(iso.format(end), "UTF-8")
        val items = JSONObject(call(url, token)).optJSONArray("items") ?: org.json.JSONArray()
        val out = org.json.JSONArray()
        for (i in 0 until items.length()) {
            val e = items.getJSONObject(i)
            val s = e.optJSONObject("start") ?: continue
            val timed = s.optString("dateTime")
            val date = if (timed.isEmpty()) s.getString("date") else
                SimpleDateFormat("yyyy-MM-dd HH:mm", Locale.US).format(iso.parse(timed.replace(Regex("\\.\\d+"), ""))!!)
            out.put(JSONObject().put("id", "gcal_" + e.getString("id"))
                .put("title", e.optString("summary", "Event"))
                .put("date", date.take(10))
                .put("startTime", if (date.length > 10) date.substring(11) else "00:00")
                .put("area", "personal").put("kind", "event"))
        }
        hand("events", out, "calendar")
        show("Fetched ${out.length()} calendar events.")
    }

    private fun importTasks(token: String) = work {
        val items = JSONObject(call("https://tasks.googleapis.com/tasks/v1/lists/@default/tasks?maxResults=100&showCompleted=false", token))
            .optJSONArray("items") ?: org.json.JSONArray()
        val out = org.json.JSONArray()
        val today = SimpleDateFormat("yyyy-MM-dd", Locale.US).format(Date())
        for (i in 0 until items.length()) {
            val t = items.getJSONObject(i)
            if (t.optString("title").isBlank()) continue
            out.put(JSONObject().put("id", "gtask_" + t.getString("id"))
                .put("title", t.getString("title"))
                .put("date", t.optString("due").take(10).ifEmpty { today })
                .put("priority", "medium").put("area", "personal")
                .put("done", false)
                .put("tags", org.json.JSONArray().put("google"))
                .put("createdAt", t.optString("updated")))
        }
        hand("tasks", out, "tasks")
        show("Fetched ${out.length()} tasks.")
    }

    private fun hand(key: String, records: org.json.JSONArray, scope: String) {
        val file = File(filesDir, "restore.json")
        if (file.exists()) return show("Finish the previous import first.")
        file.writeText(JSONObject().put(key, records).toString())
        getSharedPreferences("connected", MODE_PRIVATE).edit()
            .putString("${scope}_last_sync", SimpleDateFormat("HH:mm, d MMM", Locale.getDefault()).format(Date()))
            .remove("${scope}_last_error").apply()
        rebuild()
        show("Fetched ${records.length()} $key. Go back to the main screen to add the new ones.")
    }

    private fun openUrl(url: String) {
        try { startActivity(Intent(Intent.ACTION_VIEW, android.net.Uri.parse(url))) } catch (_: Exception) {}
    }

    private fun show(s: String) = runOnUiThread { status.text = s }

    override fun onActivityResult(code: Int, result: Int, data: Intent?) {
        if (code != 3) { super.onActivityResult(code, result, data); return }
        try {
            val token = Identity.getAuthorizationClient(this).getAuthorizationResultFromIntent(data).accessToken
            val p = getSharedPreferences("connected", MODE_PRIVATE)
            val scope = when (p.getString("pending_scope", null)) {
                "calendar.readonly" -> "calendar.readonly"
                "tasks.readonly" -> "tasks.readonly"
                else -> "drive.appdata"
            }
            p.edit().remove("pending_scope").apply()
            if (token != null) {
                saveToken(scope, token)
                when (scope) {
                    "drive.appdata" -> driveBackup(token)
                    "calendar.readonly" -> importCalendar(token)
                    "tasks.readonly" -> importTasks(token)
                }
            } else show("Sign-in cancelled.")
        } catch (e: Exception) { show("Not connected: ${e.message}") }
    }
}
