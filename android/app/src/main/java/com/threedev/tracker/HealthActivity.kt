package com.threedev.tracker
import android.app.Activity
import android.content.Intent
import android.os.Bundle
import android.widget.*
import androidx.health.connect.client.HealthConnectClient
import androidx.health.connect.client.PermissionController
import androidx.health.connect.client.aggregate.AggregateMetric
import androidx.health.connect.client.permission.HealthPermission
import androidx.health.connect.client.records.*
import androidx.health.connect.client.request.AggregateRequest
import androidx.health.connect.client.time.TimeRangeFilter
import kotlinx.coroutines.*
import org.json.JSONObject
import java.time.*

class HealthActivity : Activity() {
    private val scope = MainScope()
    private lateinit var status: TextView
    private val perms = setOf(HealthPermission.getReadPermission(StepsRecord::class), HealthPermission.getReadPermission(DistanceRecord::class), HealthPermission.getReadPermission(TotalCaloriesBurnedRecord::class), HealthPermission.getReadPermission(HeartRateRecord::class), HealthPermission.getReadPermission(SleepSessionRecord::class), HealthPermission.getReadPermission(ExerciseSessionRecord::class), HealthPermission.getReadPermission(WeightRecord::class))

    override fun onCreate(b: Bundle?) {
        super.onCreate(b)
        title = "Health Connect"
        status = TextView(this).apply { textSize = 16f }
        val box = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(48, 96, 48, 48) }
        box.addView(TextView(this).apply { text = "3 DEV reads steps, distance, calories, heart rate, sleep, exercise and weight. It stays on this phone and is never written back." })
        fun button(label: String, action: () -> Unit) = box.addView(Button(this).apply { text = label; setOnClickListener { action() } })
        button("Connect") { if (available()) startActivityForResult(PermissionController.createRequestPermissionResultContract().createIntent(this, perms), 1) }
        button("Sync now") { sync() }
        button("Disconnect") { if (available()) scope.launch {
            runCatching { HealthConnectClient.getOrCreate(this@HealthActivity).permissionController.revokeAllPermissions() }
            status.text = "Disconnected. Data already saved in 3 DEV is kept."
        } }
        box.addView(status)
        setContentView(ScrollView(this).apply { addView(box) })
        sync()
    }
    private fun available(): Boolean {
        val ok = HealthConnectClient.getSdkStatus(this) == HealthConnectClient.SDK_AVAILABLE
        if (!ok) status.text = "Health Connect is unavailable or needs an update."
        return ok
    }
    override fun onActivityResult(r: Int, c: Int, d: Intent?) { if (r == 1) sync() }
    override fun onDestroy() { scope.cancel(); super.onDestroy() }

    private fun sync() {
        if (!available()) return
        scope.launch {
            try {
                val client = HealthConnectClient.getOrCreate(this@HealthActivity)
                if (client.permissionController.getGrantedPermissions().none { it in perms }) { status.text = "Not connected"; return@launch }
                val now = Instant.now()
                val start = LocalDate.now().atStartOfDay(ZoneId.systemDefault()).toInstant()
                suspend fun <T : Any> read(m: AggregateMetric<T>, from: Instant = start): T? =
                    try { client.aggregate(AggregateRequest(setOf(m), TimeRangeFilter.between(from, now)))[m] }
                    catch (e: SecurityException) { null }
                val j = JSONObject().put("date", LocalDate.now().toString())
                read(StepsRecord.COUNT_TOTAL)?.let { j.put("steps", it) }
                read(DistanceRecord.DISTANCE_TOTAL)?.let { j.put("km", it.inMeters / 1000) }
                read(TotalCaloriesBurnedRecord.ENERGY_TOTAL)?.let { j.put("kcal", it.inKilocalories.toLong()) }
                read(HeartRateRecord.BPM_AVG)?.let { j.put("bpm", it) }
                read(SleepSessionRecord.SLEEP_DURATION_TOTAL, start.minusSeconds(21600))?.let { j.put("sleep", it.toMinutes() / 60.0) }
                read(ExerciseSessionRecord.EXERCISE_DURATION_TOTAL)?.let { j.put("exerciseMin", it.toMinutes()) }
                read(WeightRecord.WEIGHT_AVG, start.minusSeconds(2592000))?.let { j.put("kg", it.inKilograms) }
                getSharedPreferences("widget", MODE_PRIVATE).edit().putString("health", j.toString()).apply()
                status.text = "Last sync: " + LocalTime.now().withNano(0) + "\n\n" + j.toString(2)
            } catch (e: Exception) { status.text = "Sync failed: " + e.message }
        }
    }
}
