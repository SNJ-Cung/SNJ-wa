package id.duawa.app

import android.Manifest
import android.annotation.SuppressLint
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Color
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.view.Gravity
import android.view.HapticFeedbackConstants
import android.view.MotionEvent
import android.view.View
import android.view.animation.DecelerateInterpolator
import android.webkit.CookieManager
import android.webkit.JavascriptInterface
import android.webkit.WebChromeClient
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import android.widget.ImageButton
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.TextView
import android.widget.Toast
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.core.app.ActivityCompat
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.webkit.ProfileStore
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature
import org.json.JSONObject
import java.util.concurrent.Executors

/**
 * DuaWA Android — 2 layar WhatsApp Web split atas-bawah (Multi-Profile)
 * plus slide halaman kedua untuk membuka & mencari file Excel (.xlsx/.csv/.tsv)
 * secara offline tanpa mengganggu sesi WhatsApp.
 */
class MainActivity : AppCompatActivity() {

    private val channelId = "duawa_messages"
    private val waUrl = "https://web.whatsapp.com"
    private val slot2ProfileName = "slot2"
    private val slot1Label = "Slot 1 · Atas"
    private val slot2Label = "Slot 2 · Bawah"
    private val prefsName = "duawa_excel_prefs"
    private val prefLastExcelUri = "last_excel_uri"
    private val prefLastExcelName = "last_excel_name"
    private val prefFreezeRows = "freeze_rows"
    private val prefFreezeCols = "freeze_cols"
    private val prefRowHeight = "excel_row_height"
    private val prefWrapText = "excel_wrap_text"
    private val desktopUserAgent =
        "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"

    private lateinit var rootLayout: FrameLayout
    private lateinit var webContainer: LinearLayout
    private lateinit var webSlot1: WebView
    private lateinit var webSlot2: WebView
    private lateinit var excelPage: LinearLayout
    private lateinit var excelSlideHandle: TextView
    private lateinit var waSlideHandle: TextView
    private lateinit var excelFileTitle: TextView
    private lateinit var excelWebView: WebView
    private lateinit var btnBackToWa: TextView
    private lateinit var btnPickExcel: TextView

    private var slot2CookieManager: CookieManager? = null
    private var lastTouchedSlotId: Int = 1
    private var isExcelVisible: Boolean = false
    private var isExcelViewerReady: Boolean = false
    private var pendingExcelJs: String? = null
    private var pendingCsvContent: String? = null
    private var hasAttemptedAutoRestoreExcel: Boolean = false
    private val excelExecutor = Executors.newSingleThreadExecutor()

    private val mobileViewScript: String by lazy {
        assets.open("mobile_view.js").bufferedReader().use { it.readText() }
    }

    private val lastUnread = mutableMapOf(1 to 0, 2 to 0)
    private val unreadRegex = Regex("\\((\\d+)\\)")

    private val pickExcelLauncher = registerForActivityResult(
        ActivityResultContracts.OpenDocument()
    ) { uri: Uri? ->
        if (uri != null) {
            try {
                contentResolver.takePersistableUriPermission(
                    uri,
                    Intent.FLAG_GRANT_READ_URI_PERMISSION
                )
            } catch (_: Exception) {
                // Provider sementara tetap bisa dibaca pada sesi aktif ini
            }
            openExcelUri(uri, saveAsLast = true)
        }
    }

    private val exportCsvLauncher = registerForActivityResult(
        ActivityResultContracts.CreateDocument("text/csv")
    ) { uri: Uri? ->
        val content = pendingCsvContent
        pendingCsvContent = null
        if (uri != null && content != null) {
            excelExecutor.execute {
                try {
                    contentResolver.openOutputStream(uri)?.use { out ->
                        // UTF-8 BOM agar karakter Indonesia terbaca rapi saat dibuka di Microsoft Excel
                        out.write(byteArrayOf(0xEF.toByte(), 0xBB.toByte(), 0xBF.toByte()))
                        out.write(content.toByteArray(Charsets.UTF_8))
                    }
                    runOnUiThread {
                        Toast.makeText(this@MainActivity, "File CSV berhasil disimpan", Toast.LENGTH_SHORT).show()
                    }
                } catch (e: Exception) {
                    runOnUiThread {
                        Toast.makeText(
                            this@MainActivity,
                            "Gagal menyimpan: ${e.message ?: "error"}",
                            Toast.LENGTH_SHORT
                        ).show()
                    }
                }
            }
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        WindowCompat.setDecorFitsSystemWindows(window, false)
        setContentView(R.layout.activity_main)

        rootLayout = findViewById(R.id.rootLayout)
        webContainer = findViewById(R.id.webContainer)
        excelPage = findViewById(R.id.excelPage)
        excelSlideHandle = findViewById(R.id.excelSlideHandle)
        waSlideHandle = findViewById(R.id.waSlideHandle)
        excelFileTitle = findViewById(R.id.excelFileTitle)
        excelWebView = findViewById(R.id.excelWebView)
        btnBackToWa = findViewById(R.id.btnBackToWa)
        btnPickExcel = findViewById(R.id.btnPickExcel)

        setupSystemBarInsets()
        createNotificationChannel()
        requestNotificationPermission()

        webContainer.orientation = LinearLayout.VERTICAL
        webSlot1 = createSlotWebView(slotId = 1)
        val divider = View(this).apply {
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                (2 * resources.displayMetrics.density).toInt().coerceAtLeast(2)
            )
            setBackgroundColor(Color.parseColor("#CBD3DB"))
        }
        webSlot2 = createSlotWebView(slotId = 2)

        webContainer.addView(createSlotContainer(slotId = 1, webView = webSlot1))
        webContainer.addView(divider)
        webContainer.addView(createSlotContainer(slotId = 2, webView = webSlot2))

        setupExcelSlide()

        // Muat URL hanya jika belum ada state tersimpan agar tidak reload saat dibuka kembali
        val slot1State = savedInstanceState?.getBundle("webview_slot_1")
        val slot2State = savedInstanceState?.getBundle("webview_slot_2")
        lastTouchedSlotId = savedInstanceState?.getInt("last_touched_slot", 1) ?: 1

        if (slot1State == null || webSlot1.restoreState(slot1State) == null) {
            webSlot1.loadUrl(waUrl)
        }
        if (slot2State == null || webSlot2.restoreState(slot2State) == null) {
            webSlot2.loadUrl(waUrl)
        }

        // Back button: tutup slide Excel dulu, lalu tutup chat WA, lalu kirim ke latar belakang
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (isExcelVisible) {
                    hideExcelSlide()
                    return
                }
                val primary = if (lastTouchedSlotId == 2) webSlot2 else webSlot1
                val secondary = if (lastTouchedSlotId == 2) webSlot1 else webSlot2
                primary.evaluateJavascript("(function(){return window.__duawaCloseChat ? window.__duawaCloseChat() : false;})()") { res ->
                    if (res == "true") return@evaluateJavascript
                    secondary.evaluateJavascript("(function(){return window.__duawaCloseChat ? window.__duawaCloseChat() : false;})()") { res2 ->
                        if (res2 != "true") {
                            moveTaskToBack(true)
                        }
                    }
                }
            }
        })
    }

    @SuppressLint("SetJavaScriptEnabled", "ClickableViewAccessibility")
    private fun setupExcelSlide() {
        excelWebView.setLayerType(View.LAYER_TYPE_HARDWARE, null)
        excelWebView.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = false
            allowFileAccess = true
            allowContentAccess = false
            setSupportZoom(true)
            builtInZoomControls = true
            displayZoomControls = false
            cacheMode = WebSettings.LOAD_NO_CACHE
        }
        excelWebView.addJavascriptInterface(ExcelBridge(), "ExcelBridge")
        excelWebView.webViewClient = object : WebViewClient() {
            override fun onPageFinished(view: WebView?, url: String?) {
                super.onPageFinished(view, url)
                isExcelViewerReady = true
                pendingExcelJs?.let { js ->
                    pendingExcelJs = null
                    excelWebView.evaluateJavascript(js, null)
                }
            }
        }
        excelWebView.loadUrl("file:///android_asset/excel_viewer.html")

        val savedName = getSharedPreferences(prefsName, Context.MODE_PRIVATE)
            .getString(prefLastExcelName, null)
        if (!savedName.isNullOrBlank()) {
            excelFileTitle.text = savedName
        }

        // Handle geser/ketuk di tepi kanan untuk membuka slide Excel
        var downRawX = 0f
        var dragging = false
        val touchSlop = (12 * resources.displayMetrics.density)
        excelSlideHandle.setOnTouchListener { view, event ->
            val parentW = rootLayout.width.toFloat().coerceAtLeast(1f)
            when (event.actionMasked) {
                MotionEvent.ACTION_DOWN -> {
                    downRawX = event.rawX
                    dragging = false
                    true
                }
                MotionEvent.ACTION_MOVE -> {
                    val dx = downRawX - event.rawX
                    if (dx > touchSlop && !dragging) {
                        dragging = true
                        excelPage.visibility = View.VISIBLE
                        excelPage.translationX = parentW
                    }
                    if (dragging) {
                        excelPage.translationX = (parentW - dx).coerceIn(0f, parentW)
                    }
                    true
                }
                MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL -> {
                    if (dragging) {
                        val dx = downRawX - event.rawX
                        if (dx > parentW * 0.22f) {
                            showExcelSlide(fromCurrentPosition = true)
                        } else {
                            hideExcelSlide()
                        }
                    } else {
                        view.performHapticFeedback(HapticFeedbackConstants.VIRTUAL_KEY)
                        showExcelSlide(fromCurrentPosition = false)
                    }
                    true
                }
                else -> false
            }
        }

        // Handle geser/ketuk di tepi kiri halaman Excel untuk kembali ke halaman WA
        var backDownRawX = 0f
        var backDragging = false
        waSlideHandle.setOnTouchListener { view, event ->
            val parentW = rootLayout.width.toFloat().coerceAtLeast(1f)
            when (event.actionMasked) {
                MotionEvent.ACTION_DOWN -> {
                    backDownRawX = event.rawX
                    backDragging = false
                    true
                }
                MotionEvent.ACTION_MOVE -> {
                    val dx = event.rawX - backDownRawX
                    if (dx > touchSlop && !backDragging) {
                        backDragging = true
                    }
                    if (backDragging) {
                        excelPage.translationX = dx.coerceIn(0f, parentW)
                    }
                    true
                }
                MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL -> {
                    if (backDragging) {
                        val dx = event.rawX - backDownRawX
                        if (dx > parentW * 0.22f) {
                            hideExcelSlide()
                        } else {
                            showExcelSlide(fromCurrentPosition = true)
                        }
                    } else {
                        view.performHapticFeedback(HapticFeedbackConstants.VIRTUAL_KEY)
                        hideExcelSlide()
                    }
                    true
                }
                else -> false
            }
        }

        btnBackToWa.setOnClickListener {
            it.performHapticFeedback(HapticFeedbackConstants.VIRTUAL_KEY)
            hideExcelSlide()
        }

        btnPickExcel.setOnClickListener {
            it.performHapticFeedback(HapticFeedbackConstants.VIRTUAL_KEY)
            pickExcelLauncher.launch(
                arrayOf(
                    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                    "application/vnd.ms-excel",
                    "text/csv",
                    "text/comma-separated-values",
                    "text/tab-separated-values",
                    "*/*"
                )
            )
        }
    }

    private fun showExcelSlide(fromCurrentPosition: Boolean) {
        isExcelVisible = true
        excelSlideHandle.visibility = View.GONE
        val width = rootLayout.width.toFloat().coerceAtLeast(resources.displayMetrics.widthPixels.toFloat())
        excelPage.visibility = View.VISIBLE
        if (!fromCurrentPosition) {
            excelPage.translationX = width
        }
        excelPage.animate().cancel()
        excelPage.animate()
            .translationX(0f)
            .setDuration(230)
            .setInterpolator(DecelerateInterpolator())
            .start()

        // Muat ulang file Excel terakhir secara otomatis saat halaman dibuka pertama kali
        if (!hasAttemptedAutoRestoreExcel) {
            hasAttemptedAutoRestoreExcel = true
            val savedUriStr = getSharedPreferences(prefsName, Context.MODE_PRIVATE)
                .getString(prefLastExcelUri, null)
            if (!savedUriStr.isNullOrBlank()) {
                try {
                    openExcelUri(Uri.parse(savedUriStr), saveAsLast = false)
                } catch (_: Exception) {
                    // Abaikan jika izin URI lama sudah dicabut
                }
            }
        }
    }

    private fun hideExcelSlide() {
        isExcelVisible = false
        val width = rootLayout.width.toFloat().coerceAtLeast(resources.displayMetrics.widthPixels.toFloat())
        excelPage.animate().cancel()
        excelPage.animate()
            .translationX(width)
            .setDuration(210)
            .setInterpolator(DecelerateInterpolator())
            .withEndAction {
                if (!isExcelVisible) {
                    excelPage.visibility = View.GONE
                    excelSlideHandle.visibility = View.VISIBLE
                }
            }
            .start()
    }

    private fun openExcelUri(uri: Uri, saveAsLast: Boolean) {
        val displayName = ExcelParser.queryDisplayName(contentResolver, uri)
        excelFileTitle.text = displayName
        runExcelJs("window.showExcelLoading(${JSONObject.quote(displayName)});")

        excelExecutor.execute {
            try {
                val result = ExcelParser.parse(contentResolver, uri)
                if (saveAsLast) {
                    getSharedPreferences(prefsName, Context.MODE_PRIVATE)
                        .edit()
                        .putString(prefLastExcelUri, uri.toString())
                        .putString(prefLastExcelName, result.fileName)
                        .apply()
                }
                val safeJson = result.json
                    .replace("\u2028", "\\u2028")
                    .replace("\u2029", "\\u2029")
                runOnUiThread {
                    excelFileTitle.text = result.fileName
                    runExcelJs("window.renderWorkbook($safeJson);")
                }
            } catch (e: Exception) {
                val message = e.message ?: "Gagal membaca file Excel."
                runOnUiThread {
                    runExcelJs("window.showExcelError(${JSONObject.quote(message)});")
                }
            }
        }
    }

    private fun runExcelJs(js: String) {
        if (isExcelViewerReady) {
            excelWebView.evaluateJavascript(js, null)
        } else {
            pendingExcelJs = js
        }
    }

    private inner class ExcelBridge {
        @JavascriptInterface
        fun copyText(text: String) {
            runOnUiThread {
                val clipboard = getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
                clipboard.setPrimaryClip(ClipData.newPlainText("DuaWA Excel", text))
                Toast.makeText(this@MainActivity, "Sel disalin", Toast.LENGTH_SHORT).show()
            }
        }

        @JavascriptInterface
        fun getClipboardText(): String {
            return try {
                val clipboard = getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
                val clip = clipboard.primaryClip
                if (clip != null && clip.itemCount > 0) {
                    clip.getItemAt(0).coerceToText(this@MainActivity)?.toString() ?: ""
                } else {
                    ""
                }
            } catch (_: Exception) {
                ""
            }
        }

        @JavascriptInterface
        fun saveFreeze(rows: Int, cols: Int) {
            getSharedPreferences(prefsName, Context.MODE_PRIVATE)
                .edit()
                .putInt(prefFreezeRows, rows.coerceIn(0, 3))
                .putInt(prefFreezeCols, cols.coerceIn(0, 3))
                .apply()
        }

        @JavascriptInterface
        fun getFreeze(): String {
            val prefs = getSharedPreferences(prefsName, Context.MODE_PRIVATE)
            val rows = prefs.getInt(prefFreezeRows, 1).coerceIn(0, 3)
            val cols = prefs.getInt(prefFreezeCols, 0).coerceIn(0, 3)
            return JSONObject().put("rows", rows).put("cols", cols).toString()
        }

        @JavascriptInterface
        fun saveViewPrefs(rows: Int, cols: Int, rowHeight: Int, wrapText: Boolean) {
            getSharedPreferences(prefsName, Context.MODE_PRIVATE)
                .edit()
                .putInt(prefFreezeRows, rows.coerceIn(0, 3))
                .putInt(prefFreezeCols, cols.coerceIn(0, 3))
                .putInt(prefRowHeight, rowHeight.coerceIn(22, 96))
                .putBoolean(prefWrapText, wrapText)
                .apply()
        }

        @JavascriptInterface
        fun getViewPrefs(): String {
            val prefs = getSharedPreferences(prefsName, Context.MODE_PRIVATE)
            val rows = prefs.getInt(prefFreezeRows, 1).coerceIn(0, 3)
            val cols = prefs.getInt(prefFreezeCols, 0).coerceIn(0, 3)
            val rowHeight = prefs.getInt(prefRowHeight, 36).coerceIn(22, 96)
            val wrapText = prefs.getBoolean(prefWrapText, false)
            return JSONObject()
                .put("rows", rows)
                .put("cols", cols)
                .put("rowHeight", rowHeight)
                .put("wrapText", wrapText)
                .toString()
        }

        @JavascriptInterface
        fun exportCsv(suggestedName: String, csvContent: String) {
            runOnUiThread {
                pendingCsvContent = csvContent
                val name = suggestedName.ifBlank { "DuaWA-Excel.csv" }
                exportCsvLauncher.launch(name)
            }
        }
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        if (::webSlot1.isInitialized) {
            val slot1State = Bundle()
            webSlot1.saveState(slot1State)
            outState.putBundle("webview_slot_1", slot1State)
        }
        if (::webSlot2.isInitialized) {
            val slot2State = Bundle()
            webSlot2.saveState(slot2State)
            outState.putBundle("webview_slot_2", slot2State)
        }
        outState.putInt("last_touched_slot", lastTouchedSlotId)
    }

    override fun onPause() {
        super.onPause()
        CookieManager.getInstance().flush()
        slot2CookieManager?.flush()
    }

    override fun onDestroy() {
        excelExecutor.shutdownNow()
        super.onDestroy()
    }

    private fun createSlotContainer(slotId: Int, webView: WebView): FrameLayout {
        val density = resources.displayMetrics.density
        val buttonSize = (30 * density).toInt()
        val buttonMargin = (8 * density).toInt()
        val buttonPadding = (6 * density).toInt()

        val container = FrameLayout(this).apply {
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                0,
                1f
            )
        }

        val reloadButton = ImageButton(this).apply {
            layoutParams = FrameLayout.LayoutParams(buttonSize, buttonSize).apply {
                gravity = Gravity.TOP or Gravity.END
                topMargin = buttonMargin
                marginEnd = buttonMargin
            }
            setImageResource(R.drawable.ic_reload)
            setBackgroundResource(R.drawable.bg_reload_button)
            scaleType = ImageView.ScaleType.FIT_CENTER
            setPadding(buttonPadding, buttonPadding, buttonPadding, buttonPadding)
            alpha = 0.72f
            elevation = 4 * density
            contentDescription = "Mulai ulang layar $slotId"
            setOnClickListener { view ->
                view.performHapticFeedback(HapticFeedbackConstants.VIRTUAL_KEY)
                view.animate().cancel()
                view.animate().rotationBy(360f).setDuration(420).start()
                if (webView.url.isNullOrBlank()) {
                    webView.loadUrl(waUrl)
                } else {
                    webView.reload()
                }
            }
        }

        container.addView(webView)
        container.addView(reloadButton)
        return container
    }

    @SuppressLint("SetJavaScriptEnabled", "ClickableViewAccessibility")
    private fun createSlotWebView(slotId: Int): WebView {
        val webView = WebView(this)

        // Profil harus ditetapkan segera setelah WebView dibuat & sebelum loadUrl/evalJS
        val activeCookieManager: CookieManager = if (
            slotId == 2 && WebViewFeature.isFeatureSupported(WebViewFeature.MULTI_PROFILE)
        ) {
            val profile = ProfileStore.getInstance().getOrCreateProfile(slot2ProfileName)
            WebViewCompat.setProfile(webView, slot2ProfileName)
            profile.cookieManager.also { slot2CookieManager = it }
        } else {
            CookieManager.getInstance()
        }
        activeCookieManager.setAcceptCookie(true)
        activeCookieManager.setAcceptThirdPartyCookies(webView, true)

        webView.layoutParams = FrameLayout.LayoutParams(
            FrameLayout.LayoutParams.MATCH_PARENT,
            FrameLayout.LayoutParams.MATCH_PARENT
        )

        webView.setOnTouchListener { _, event ->
            if (event.action == MotionEvent.ACTION_DOWN) {
                lastTouchedSlotId = slotId
            }
            false
        }

        // Akselerasi GPU & pra-raster di luar layar agar fast scroll tetap mulus walau jaringan lambat
        webView.setLayerType(View.LAYER_TYPE_HARDWARE, null)
        webView.isVerticalScrollBarEnabled = false
        webView.isHorizontalScrollBarEnabled = false
        webView.overScrollMode = View.OVER_SCROLL_NEVER

        // Gunakan lebar viewport asli ponsel; tetap memakai desktop User-Agent agar WhatsApp Web tidak diblokir
        webView.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            databaseEnabled = true
            useWideViewPort = false
            loadWithOverviewMode = false
            mediaPlaybackRequiresUserGesture = false
            offscreenPreRaster = true
            setSupportZoom(true)
            builtInZoomControls = true
            displayZoomControls = false
            cacheMode = WebSettings.LOAD_DEFAULT
            userAgentString = desktopUserAgent
        }

        // Pertahankan fungsi seleksi teks, copy, dan menu reply bawaan WhatsApp Web
        webView.isLongClickable = true
        webView.isHapticFeedbackEnabled = true

        webView.webViewClient = object : WebViewClient() {
            override fun onPageCommitVisible(view: WebView?, url: String?) {
                super.onPageCommitVisible(view, url)
                view?.evaluateJavascript(mobileViewScript, null)
            }

            override fun onPageFinished(view: WebView?, url: String?) {
                super.onPageFinished(view, url)
                activeCookieManager.flush()
                view?.evaluateJavascript(mobileViewScript, null)
            }
        }

        webView.webChromeClient = object : WebChromeClient() {
            override fun onReceivedTitle(view: WebView?, title: String?) {
                super.onReceivedTitle(view, title)
                val count = unreadRegex.find(title ?: "")?.groupValues?.get(1)?.toIntOrNull() ?: 0
                val prev = lastUnread[slotId] ?: 0
                lastUnread[slotId] = count
                if (count > prev) {
                    showRealtimeNotification(slotId, count)
                }
            }
        }

        return webView
    }

    private fun setupSystemBarInsets() {
        val controller = WindowCompat.getInsetsController(window, window.decorView)
        controller.isAppearanceLightStatusBars = true
        controller.isAppearanceLightNavigationBars = true

        ViewCompat.setOnApplyWindowInsetsListener(rootLayout) { view, windowInsets ->
            val bars = windowInsets.getInsets(
                WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout()
            )
            val ime = windowInsets.getInsets(WindowInsetsCompat.Type.ime())
            view.setPadding(
                bars.left,
                bars.top,
                bars.right,
                maxOf(bars.bottom, ime.bottom)
            )
            windowInsets
        }
    }

    private fun showRealtimeNotification(slotId: Int, count: Int) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
            ActivityCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS)
            != PackageManager.PERMISSION_GRANTED
        ) {
            return
        }

        val slotName = if (slotId == 1) slot1Label else slot2Label
        val intent = Intent(this, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP
        }
        val pi = PendingIntent.getActivity(
            this,
            slotId,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val notification = NotificationCompat.Builder(this, channelId)
            .setSmallIcon(android.R.drawable.ic_dialog_email)
            .setContentTitle("$slotName · Pesan Baru")
            .setContentText("$count percakapan belum dibaca")
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setAutoCancel(true)
            .setContentIntent(pi)
            .build()

        NotificationManagerCompat.from(this).notify(100 + slotId, notification)
    }

    private fun createNotificationChannel() {
        val channel = NotificationChannel(
            channelId,
            "DuaWA Notifikasi Pesan",
            NotificationManager.IMPORTANCE_HIGH
        )
        val manager = getSystemService(NotificationManager::class.java)
        manager.createNotificationChannel(channel)
    }

    private fun requestNotificationPermission() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
            ActivityCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS)
            != PackageManager.PERMISSION_GRANTED
        ) {
            ActivityCompat.requestPermissions(
                this,
                arrayOf(Manifest.permission.POST_NOTIFICATIONS),
                1001
            )
        }
    }
}
