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
import android.os.Build
import android.os.Bundle
import android.view.View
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
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature

/**
 * DuaWA Android — Membuka 2 sesi WhatsApp Web terpisah menggunakan
 * AndroidX WebKit Multi-Profile (wa_slot_1 & wa_slot_2) sehingga 1 nomor yang
 * sama dapat ditautkan 2 kali dengan chat berbeda, notifikasi real-time,
 * reply/copy bawaan, serta bar emot cepat (ceklis & silang di depan).
 */
class MainActivity : AppCompatActivity() {

    private val channelId = "duawa_messages"
    private val waUrl = "https://web.whatsapp.com"
    private val slot1Label = "Slot 1 · Utama"
    private val slot2Label = "Slot 2 · Cadangan"
    private val quickEmojis = listOf("✅", "❌", "👍", "❤️", "😂", "😮", "😢", "🙏")
    private val desktopUserAgent =
        "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"

    private lateinit var webSlot1: WebView
    private lateinit var webSlot2: WebView
    private lateinit var divider: View
    private lateinit var btnSlot1: Button
    private lateinit var btnSlot2: Button
    private lateinit var btnSplit: Button

    private val lastUnread = mutableMapOf(1 to 0, 2 to 0)
    private val unreadRegex = Regex("\\((\\d+)\\)")

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)

        createNotificationChannel()
        requestNotificationPermission()

        webSlot1 = findViewById(R.id.webSlot1)
        webSlot2 = findViewById(R.id.webSlot2)
        divider = findViewById(R.id.divider)
        btnSlot1 = findViewById(R.id.btnSlot1)
        btnSlot2 = findViewById(R.id.btnSlot2)
        btnSplit = findViewById(R.id.btnSplit)

        setupQuickEmojiBar()
        setupWebView(webSlot1, slotId = 1, profileName = "wa_slot_1")
        setupWebView(webSlot2, slotId = 2, profileName = "wa_slot_2")

        btnSlot1.setOnClickListener { setLayout("slot1") }
        btnSlot2.setOnClickListener { setLayout("slot2") }
        btnSplit.setOnClickListener { setLayout("split") }

        val targetSlot = intent.getIntExtra("target_slot", 0)
        when {
            targetSlot == 1 -> setLayout("slot1")
            targetSlot == 2 -> setLayout("slot2")
            resources.configuration.smallestScreenWidthDp >= 720 -> setLayout("split")
            else -> setLayout("slot1")
        }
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

    @SuppressLint("SetJavaScriptEnabled")
    private fun setupWebView(webView: WebView, slotId: Int, profileName: String) {
        if (WebViewFeature.isFeatureSupported(WebViewFeature.MULTI_PROFILE)) {
            WebViewCompat.setProfile(webView, profileName)
        }

        webView.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            databaseEnabled = true
            useWideViewPort = true
            loadWithOverviewMode = true
            userAgentString = desktopUserAgent
        }

        // Pertahankan fungsi seleksi teks, copy, dan menu reply bawaan WhatsApp Web
        webView.isLongClickable = true
        webView.isHapticFeedbackEnabled = true

        webView.webViewClient = WebViewClient()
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
    }

    private fun setLayout(mode: String) {
        when (mode) {
            "split" -> {
                webSlot1.visibility = View.VISIBLE
                divider.visibility = View.VISIBLE
                webSlot2.visibility = View.VISIBLE
            }
            "slot2" -> {
                webSlot1.visibility = View.GONE
                divider.visibility = View.GONE
                webSlot2.visibility = View.VISIBLE
            }
            else -> {
                webSlot1.visibility = View.VISIBLE
                divider.visibility = View.GONE
                webSlot2.visibility = View.GONE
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
