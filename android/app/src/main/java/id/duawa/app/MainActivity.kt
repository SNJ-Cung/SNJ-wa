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
import android.view.View
import android.webkit.CookieManager
import android.webkit.WebChromeClient
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.LinearLayout
import androidx.appcompat.app.AppCompatActivity
import androidx.core.app.ActivityCompat
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat

/**
 * DuaWA Android — Antarmuka bersih tanpa toolbar maupun bar bawah:
 * langsung menampilkan 2 layar WhatsApp Web secara split atas-bawah,
 * memakai satu sesi login bersama, aman di bawah status bar, mendukung
 * pinch-to-zoom, reply/copy bawaan, dan notifikasi real-time.
 */
class MainActivity : AppCompatActivity() {

    private val channelId = "duawa_messages"
    private val waUrl = "https://web.whatsapp.com"
    private val slot1Label = "Slot 1 · Atas"
    private val slot2Label = "Slot 2 · Bawah"
    private val desktopUserAgent =
        "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"

    private lateinit var rootLayout: LinearLayout
    private lateinit var webContainer: LinearLayout
    private lateinit var webSlot1: WebView
    private lateinit var webSlot2: WebView

    private var slot2Loaded = false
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

        CookieManager.getInstance().setAcceptCookie(true)

        webContainer.orientation = LinearLayout.VERTICAL
        webSlot1 = createSharedWebView(slotId = 1)
        val divider = View(this).apply {
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                (2 * resources.displayMetrics.density).toInt().coerceAtLeast(2)
            )
            setBackgroundColor(Color.parseColor("#CBD3DB"))
        }
        webSlot2 = createSharedWebView(slotId = 2)

        webContainer.addView(webSlot1)
        webContainer.addView(divider)
        webContainer.addView(webSlot2)

        webSlot1.loadUrl(waUrl)
        webSlot2.postDelayed({
            if (!slot2Loaded) {
                slot2Loaded = true
                CookieManager.getInstance().flush()
                webSlot2.loadUrl(waUrl)
            }
        }, 1200)
    }

    override fun onPause() {
        super.onPause()
        CookieManager.getInstance().flush()
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun createSharedWebView(slotId: Int): WebView {
        val webView = WebView(this)
        CookieManager.getInstance().setAcceptThirdPartyCookies(webView, true)

        webView.layoutParams = LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT,
            0,
            1f
        )

        webView.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            databaseEnabled = true
            useWideViewPort = true
            loadWithOverviewMode = true
            setSupportZoom(true)
            builtInZoomControls = true
            displayZoomControls = false
            userAgentString = desktopUserAgent
        }

        // Pertahankan fungsi seleksi teks, copy, dan menu reply bawaan WhatsApp Web
        webView.isLongClickable = true
        webView.isHapticFeedbackEnabled = true

        webView.webViewClient = object : WebViewClient() {
            override fun onPageFinished(view: WebView?, url: String?) {
                super.onPageFinished(view, url)
                CookieManager.getInstance().flush()
                if (slotId == 1 && !slot2Loaded) {
                    slot2Loaded = true
                    webSlot2.loadUrl(waUrl)
                }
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
