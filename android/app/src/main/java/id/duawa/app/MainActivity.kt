package id.duawa.app

import android.Manifest
import android.annotation.SuppressLint
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Color
import android.os.Build
import android.os.Bundle
import android.view.Gravity
import android.view.HapticFeedbackConstants
import android.view.MotionEvent
import android.view.View
import android.webkit.CookieManager
import android.webkit.WebChromeClient
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import android.widget.ImageButton
import android.widget.ImageView
import android.widget.LinearLayout
import androidx.activity.OnBackPressedCallback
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

/**
 * DuaWA Android — Antarmuka bersih tanpa toolbar maupun bar bawah:
 * langsung menampilkan 2 layar WhatsApp Web secara split atas-bawah.
 * Slot 1 memakai profil default dan Slot 2 memakai profil terisolasi
 * (Multi-Profile WebView) agar keduanya bisa dibuka bersamaan tanpa
 * bentrok "WhatsApp sedang terbuka di jendela lain".
 */
class MainActivity : AppCompatActivity() {

    private val channelId = "duawa_messages"
    private val waUrl = "https://web.whatsapp.com"
    private val slot2ProfileName = "slot2"
    private val slot1Label = "Slot 1 · Atas"
    private val slot2Label = "Slot 2 · Bawah"
    private val desktopUserAgent =
        "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"

    private lateinit var rootLayout: LinearLayout
    private lateinit var webContainer: LinearLayout
    private lateinit var webSlot1: WebView
    private lateinit var webSlot2: WebView
    private var slot2CookieManager: CookieManager? = null
    private var lastTouchedSlotId: Int = 1

    private val mobileViewScript: String by lazy {
        assets.open("mobile_view.js").bufferedReader().use { it.readText() }
    }

    private val lastUnread = mutableMapOf(1 to 0, 2 to 0)
    private val unreadRegex = Regex("\\((\\d+)\\)")

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        WindowCompat.setDecorFitsSystemWindows(window, false)
        setContentView(R.layout.activity_main)

        rootLayout = findViewById(R.id.rootLayout)
        webContainer = findViewById(R.id.webContainer)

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

        // Saat tidak berada di dalam chat, kirim aplikasi ke latar belakang agar sesi chat tetap terbuka tanpa refresh
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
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
