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
import android.content.res.ColorStateList
import android.graphics.Color
import android.os.Build
import android.os.Bundle
import android.view.View
import android.webkit.CookieManager
import android.webkit.WebChromeClient
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Button
import android.widget.LinearLayout
import android.widget.Toast
import androidx.appcompat.app.AppCompatActivity
import androidx.core.app.ActivityCompat
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat

/**
 * DuaWA Android — Menggunakan satu penyimpanan sesi WebView bersama sehingga
 * login sekali di Slot 1 otomatis ikut login di Slot 2 tanpa perlu scan QR
 * ulang. Mendukung posisi aman di bawah status bar, toggle Full Screen,
 * notifikasi real-time, reply/copy bawaan, dan bar emot cepat (✅ ❌ di depan).
 */
class MainActivity : AppCompatActivity() {

    private val channelId = "duawa_messages"
    private val waUrl = "https://web.whatsapp.com"
    private val slot1Label = "Slot 1 · Utama"
    private val slot2Label = "Slot 2 · Cadangan"
    private val quickEmojis = listOf("✅", "❌", "👍", "❤️", "😂", "😮", "😢", "🙏")
    private val desktopUserAgent =
        "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"

    private lateinit var rootLayout: LinearLayout
    private lateinit var webContainer: LinearLayout
    private lateinit var webSlot1: WebView
    private var webSlot2: WebView? = null
    private lateinit var divider: View
    private lateinit var btnSlot1: Button
    private lateinit var btnSlot2: Button
    private lateinit var btnSplit: Button
    private lateinit var btnFullscreen: Button
    private lateinit var btnZoomOut: Button
    private lateinit var btnZoomReset: Button
    private lateinit var btnZoomIn: Button

    private var currentMode = "slot1"
    private var isFullscreen = false
    private var zoomPercent = 100
    private val lastUnread = mutableMapOf(1 to 0, 2 to 0)
    private val unreadRegex = Regex("\\((\\d+)\\)")

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        WindowCompat.setDecorFitsSystemWindows(window, false)
        setContentView(R.layout.activity_main)

        rootLayout = findViewById(R.id.rootLayout)
        webContainer = findViewById(R.id.webContainer)
        btnSlot1 = findViewById(R.id.btnSlot1)
        btnSlot2 = findViewById(R.id.btnSlot2)
        btnSplit = findViewById(R.id.btnSplit)
        btnFullscreen = findViewById(R.id.btnFullscreen)
        btnZoomOut = findViewById(R.id.btnZoomOut)
        btnZoomReset = findViewById(R.id.btnZoomReset)
        btnZoomIn = findViewById(R.id.btnZoomIn)

        val prefs = getSharedPreferences("duawa_prefs", Context.MODE_PRIVATE)
        zoomPercent = prefs.getInt("zoom_percent", 100).coerceIn(50, 160)
        setupZoomControls()

        setupSystemBarInsets()
        createNotificationChannel()
        requestNotificationPermission()
        setupQuickEmojiBar()

        // Pastikan cookie & penyimpanan sesi bersama aktif dan tersimpan permanen
        val cookieManager = CookieManager.getInstance()
        cookieManager.setAcceptCookie(true)

        webSlot1 = createSharedWebView(slotId = 1)
        divider = View(this).apply {
            layoutParams = LinearLayout.LayoutParams(
                (resources.displayMetrics.density).toInt().coerceAtLeast(1),
                LinearLayout.LayoutParams.MATCH_PARENT
            )
            setBackgroundColor(Color.parseColor("#E2E6EA"))
            visibility = View.GONE
        }
        webContainer.addView(webSlot1)
        webContainer.addView(divider)

        btnSlot1.setOnClickListener { setLayout("slot1") }
        btnSlot2.setOnClickListener { setLayout("slot2") }
        btnSplit.setOnClickListener { setLayout("split") }
        btnFullscreen.setOnClickListener { toggleFullscreen() }

        val targetSlot = intent.getIntExtra("target_slot", 0)
        when (targetSlot) {
            2 -> setLayout("slot2")
            else -> setLayout("slot1")
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        when (intent.getIntExtra("target_slot", 0)) {
            1 -> setLayout("slot1")
            2 -> setLayout("slot2")
        }
    }

    override fun onPause() {
        super.onPause()
        CookieManager.getInstance().flush()
    }

    private fun ensureSlot2(): WebView {
        val existing = webSlot2
        if (existing != null) return existing

        // Flush cookie Slot 1 agar sesi login langsung tersedia saat Slot 2 dibuka
        CookieManager.getInstance().flush()
        val created = createSharedWebView(slotId = 2)
        webSlot2 = created
        webContainer.addView(created)
        return created
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun createSharedWebView(slotId: Int): WebView {
        val webView = WebView(this)
        CookieManager.getInstance().setAcceptThirdPartyCookies(webView, true)

        webView.layoutParams = LinearLayout.LayoutParams(
            0,
            LinearLayout.LayoutParams.MATCH_PARENT,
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
                applyZoom(view)
                if ((slotId == 1 && currentMode == "slot1") ||
                    (slotId == 2 && currentMode == "slot2")
                ) {
                    claimSessionIfPrompted(view)
                }
            }
        }
        webView.webChromeClient = object : WebChromeClient() {
            override fun onReceivedTitle(view: WebView?, title: String?) {
                super.onReceivedTitle(view, title)
                val count = unreadRegex.find(title ?: "")?.groupValues?.get(1)?.toIntOrNull() ?: 0
                val prev = lastUnread[slotId] ?: 0
                lastUnread[slotId] = count
                updateTabLabels()
                if (count > prev) {
                    showRealtimeNotification(slotId, count)
                }
            }
        }

        webView.loadUrl(waUrl)
        return webView
    }

    /**
     * Saat beralih antara Slot 1 dan Slot 2 pada sesi bersama, otomatis tekan
     * tombol "Gunakan di sini" / "Use here" jika muncul di tab aktif (sekali saja,
     * tidak dijalankan di mode Split agar kedua tab tidak saling berebut).
     */
    private fun claimSessionIfPrompted(webView: WebView?) {
        webView ?: return
        val script = """
            (function() {
              try {
                var buttons = Array.from(document.querySelectorAll('button, [role="button"]'));
                var target = buttons.find(function(el) {
                  var t = (el.textContent || '').trim().toLowerCase();
                  return t === 'gunakan di sini' || t === 'use here';
                });
                if (target) target.click();
              } catch (e) {}
            })();
        """.trimIndent()
        webView.postDelayed({
            if (currentMode != "split") {
                webView.evaluateJavascript(script, null)
            }
        }, 450)
    }

    private fun setupSystemBarInsets() {
        val controller = WindowCompat.getInsetsController(window, window.decorView)
        controller.isAppearanceLightStatusBars = true
        controller.isAppearanceLightNavigationBars = true
        controller.systemBarsBehavior =
            WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE

        ViewCompat.setOnApplyWindowInsetsListener(rootLayout) { view, windowInsets ->
            val ime = windowInsets.getInsets(WindowInsetsCompat.Type.ime())
            if (isFullscreen) {
                view.setPadding(0, 0, 0, ime.bottom)
            } else {
                val bars = windowInsets.getInsets(
                    WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout()
                )
                view.setPadding(
                    bars.left,
                    bars.top,
                    bars.right,
                    maxOf(bars.bottom, ime.bottom)
                )
            }
            windowInsets
        }
    }

    private fun toggleFullscreen() {
        isFullscreen = !isFullscreen
        val controller = WindowCompat.getInsetsController(window, window.decorView)
        if (isFullscreen) {
            controller.hide(WindowInsetsCompat.Type.systemBars())
            btnFullscreen.text = "Normal"
            styleButton(btnFullscreen, active = true)
            Toast.makeText(
                this,
                "Mode Full Screen — geser dari tepi atas untuk melihat status bar",
                Toast.LENGTH_SHORT
            ).show()
        } else {
            controller.show(WindowInsetsCompat.Type.systemBars())
            btnFullscreen.text = "Full"
            styleButton(btnFullscreen, active = false)
        }
        ViewCompat.requestApplyInsets(rootLayout)
    }

    private fun styleButton(button: Button, active: Boolean) {
        val bg = if (active) Color.parseColor("#0F7A53") else Color.parseColor("#E2E6EA")
        val fg = if (active) Color.WHITE else Color.parseColor("#111820")
        button.backgroundTintList = ColorStateList.valueOf(bg)
        button.setTextColor(fg)
    }

    private fun setupZoomControls() {
        btnZoomReset.text = "${zoomPercent}%"
        btnZoomOut.setOnClickListener { setZoom(zoomPercent - 10) }
        btnZoomIn.setOnClickListener { setZoom(zoomPercent + 10) }
        btnZoomReset.setOnClickListener { setZoom(100) }
    }

    private fun setZoom(nextPercent: Int) {
        zoomPercent = nextPercent.coerceIn(50, 160)
        btnZoomReset.text = "${zoomPercent}%"
        getSharedPreferences("duawa_prefs", Context.MODE_PRIVATE)
            .edit()
            .putInt("zoom_percent", zoomPercent)
            .apply()
        applyZoom(webSlot1)
        applyZoom(webSlot2)
    }

    private fun applyZoom(webView: WebView?) {
        webView ?: return
        val factor = zoomPercent / 100.0
        webView.evaluateJavascript(
            "try { document.documentElement.style.zoom = '$factor'; } catch (e) {}",
            null
        )
    }

    private fun setupQuickEmojiBar() {
        val bar = findViewById<LinearLayout>(R.id.quickEmojiBar)
        val clipboard = getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
        for (emoji in quickEmojis) {
            val btn = Button(this).apply {
                text = emoji
                textSize = 15f
                minWidth = 0
                minimumWidth = 0
                setPadding(22, 0, 22, 0)
                setBackgroundColor(0x00000000)
                setOnClickListener {
                    clipboard.setPrimaryClip(ClipData.newPlainText("emoji", emoji))
                    Toast.makeText(
                        this@MainActivity,
                        "Tersalin: $emoji — tempel ke chat",
                        Toast.LENGTH_SHORT
                    ).show()
                }
            }
            bar.addView(btn)
        }
    }

    private fun setLayout(mode: String) {
        currentMode = mode
        when (mode) {
            "split" -> {
                val slot2 = ensureSlot2()
                webSlot1.visibility = View.VISIBLE
                divider.visibility = View.VISIBLE
                slot2.visibility = View.VISIBLE
                webSlot1.onResume()
                slot2.onResume()
                styleButton(btnSlot1, active = false)
                styleButton(btnSlot2, active = false)
                styleButton(btnSplit, active = true)
                Toast.makeText(
                    this,
                    "Sesi login bersama — jika muncul 'Terbuka di jendela lain', ketuk Gunakan di sini",
                    Toast.LENGTH_LONG
                ).show()
            }
            "slot2" -> {
                val slot2 = ensureSlot2()
                webSlot1.onPause()
                webSlot1.visibility = View.GONE
                divider.visibility = View.GONE
                slot2.visibility = View.VISIBLE
                slot2.onResume()
                claimSessionIfPrompted(slot2)
                styleButton(btnSlot1, active = false)
                styleButton(btnSlot2, active = true)
                styleButton(btnSplit, active = false)
            }
            else -> {
                webSlot2?.onPause()
                webSlot1.visibility = View.VISIBLE
                divider.visibility = View.GONE
                webSlot2?.visibility = View.GONE
                webSlot1.onResume()
                claimSessionIfPrompted(webSlot1)
                styleButton(btnSlot1, active = true)
                styleButton(btnSlot2, active = false)
                styleButton(btnSplit, active = false)
            }
        }
    }

    private fun updateTabLabels() {
        val u1 = lastUnread[1] ?: 0
        val u2 = lastUnread[2] ?: 0
        btnSlot1.text = if (u1 > 0) "$slot1Label ($u1)" else slot1Label
        btnSlot2.text = if (u2 > 0) "$slot2Label ($u2)" else slot2Label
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
            putExtra("target_slot", slotId)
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
