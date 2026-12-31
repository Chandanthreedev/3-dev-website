package com.threedev.tracker
import android.app.Activity
import android.content.*
import android.net.Uri
import android.os.*
import android.provider.MediaStore
import android.util.Base64
import android.webkit.*
import android.widget.Toast
import androidx.webkit.WebViewAssetLoader
import org.json.JSONArray

class MainActivity : Activity() {
    private lateinit var web: WebView
    private var picker: ValueCallback<Array<Uri>>? = null
    override fun onCreate(b: Bundle?) {
        super.onCreate(b)
        val loader = WebViewAssetLoader.Builder().addPathHandler("/", WebViewAssetLoader.AssetsPathHandler(this)).build()
        if (android.os.Build.VERSION.SDK_INT >= 33) requestPermissions(arrayOf("android.permission.POST_NOTIFICATIONS"), 9)
        web = WebView(this); web.fitsSystemWindows = true; setContentView(web)
        web.settings.javaScriptEnabled = true
        web.settings.domStorageEnabled = true
        web.settings.allowFileAccess = false
        web.settings.allowContentAccess = true
        web.settings.javaScriptCanOpenWindowsAutomatically = false
        web.settings.setSupportMultipleWindows(false)
        web.settings.mixedContentMode = android.webkit.WebSettings.MIXED_CONTENT_NEVER_ALLOW
        web.addJavascriptInterface(Bridge(), "D3Native")
        web.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(v: WebView, r: WebResourceRequest) =
                if (r.url.path == "/registerSW.js") WebResourceResponse("text/javascript", "utf-8", "".byteInputStream()) else loader.shouldInterceptRequest(r.url)
            override fun shouldOverrideUrlLoading(v: WebView, r: WebResourceRequest): Boolean {
                if (r.url.host == "appassets.androidplatform.net") return false
                try { startActivity(Intent(Intent.ACTION_VIEW, r.url)) } catch (e: ActivityNotFoundException) {}
                return true
            }
        }
        web.webChromeClient = object : WebChromeClient() {
            override fun onShowFileChooser(v: WebView, cb: ValueCallback<Array<Uri>>, p: FileChooserParams): Boolean {
                picker?.onReceiveValue(null); picker = cb; startActivityForResult(p.createIntent(), 2); return true
            }
        }
        web.loadUrl("https://appassets.androidplatform.net/index.html")
    }
    override fun onActivityResult(r: Int, code: Int, d: Intent?) {
        if (r == 2) { picker?.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(code, d)); picker = null }
    }
    override fun onRestart() { super.onRestart(); web.evaluateJavascript("window.__d3drain&&window.__d3drain()", null) }
    @Deprecated("Deprecated in Java") override fun onBackPressed() { if (web.canGoBack()) web.goBack() else super.onBackPressed() }
    inner class Bridge {
        @JavascriptInterface fun snapshot(json: String) = java.io.File(filesDir, "snapshot.json").writeText(json).also { Reminders.schedule(this@MainActivity) }
        @JavascriptInterface fun restoreData() = java.io.File(filesDir, "restore.json").let { if (it.exists()) it.readText() else "" }
        @JavascriptInterface fun restoreDone(msg: String) { java.io.File(filesDir, "restore.json").delete(); say(msg) }
        @JavascriptInterface fun health() = getSharedPreferences("widget", MODE_PRIVATE).getString("health", "") ?: ""
        @JavascriptInterface fun connected() = startActivity(Intent(this@MainActivity, ConnectedActivity::class.java))
        @JavascriptInterface fun summary(json: String) {
            getSharedPreferences("widget", MODE_PRIVATE).edit().putString("summary", json).apply()
            Widgets.refresh(this@MainActivity)
        }
        @JavascriptInterface fun pending() = Queue.all(this@MainActivity).toString()
        @JavascriptInterface fun done(ids: String, msg: String) { Queue.remove(this@MainActivity, JSONArray(ids)); say(msg) }
        @JavascriptInterface fun saveFile(name: String, data: String) {
            try {
                val v = ContentValues().apply { put(MediaStore.Downloads.DISPLAY_NAME, name) }
                val u = contentResolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v)!!
                contentResolver.openOutputStream(u)!!.use { it.write(Base64.decode(data, Base64.DEFAULT)) }
                say("Saved to Downloads: $name")
            } catch (e: Exception) { say("Could not save $name") }
        }
    }
    private fun say(s: String) = runOnUiThread { Toast.makeText(this, s, Toast.LENGTH_LONG).show() }
}
