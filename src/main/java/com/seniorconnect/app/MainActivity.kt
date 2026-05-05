package com.seniorconnect.app

import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.speech.tts.TextToSpeech
import android.webkit.JavascriptInterface
import android.webkit.PermissionRequest
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.ComponentActivity
import androidx.activity.addCallback
import java.util.Locale

class MainActivity : ComponentActivity() {

    private lateinit var webView: WebView
    private lateinit var tts: TextToSpeech
    private var ttsReady = false

    // ── Native TTS Bridge ──
    inner class TTSBridge {
        @JavascriptInterface
        fun speak(text: String, lang: String) {
            if (!ttsReady) return
            val locale = when (lang) {
                "hi-IN" -> Locale("hi", "IN")
                "kn-IN" -> Locale("kn", "IN")
                "ta-IN" -> Locale("ta", "IN")
                "te-IN" -> Locale("te", "IN")
                else    -> Locale("en", "IN")
            }
            val result = tts.setLanguage(locale)
            if (result == TextToSpeech.LANG_MISSING_DATA ||
                result == TextToSpeech.LANG_NOT_SUPPORTED) {
                tts.setLanguage(Locale.ENGLISH)
            }
            tts.stop()
            tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, "SC_TTS")
        }

        @JavascriptInterface
        fun stop() {
            if (ttsReady) tts.stop()
        }

        @JavascriptInterface
        fun isSpeaking(): Boolean {
            return ttsReady && tts.isSpeaking
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        // ── Initialize Native TTS ──
        tts = TextToSpeech(this) { status ->
            if (status == TextToSpeech.SUCCESS) {
                ttsReady = true
                tts.setSpeechRate(0.85f)
                tts.setPitch(1.0f)
                tts.setLanguage(Locale("en", "IN"))
            }
        }

        // ── Setup WebView ──
        webView = WebView(this)

        webView.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            allowFileAccess = true
            @Suppress("DEPRECATION") allowFileAccessFromFileURLs = true
            @Suppress("DEPRECATION") allowUniversalAccessFromFileURLs = true
            loadWithOverviewMode = true
            useWideViewPort = true
            cacheMode = WebSettings.LOAD_NO_CACHE
            mixedContentMode = WebSettings.MIXED_CONTENT_ALWAYS_ALLOW
            mediaPlaybackRequiresUserGesture = false
        }

        // ── Open external links in browser ──
        webView.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(
                view: WebView,
                request: WebResourceRequest
            ): Boolean {
                val url = request.url.toString()
                if (url.startsWith("http://") || url.startsWith("https://")) {
                    val intent = Intent(Intent.ACTION_VIEW, Uri.parse(url))
                    startActivity(intent)
                    return true
                }
                return false
            }
        }

        webView.webChromeClient = object : WebChromeClient() {
            override fun onPermissionRequest(request: PermissionRequest) {
                request.grant(request.resources)
            }
        }

        // ── TTS Bridge ──
        webView.addJavascriptInterface(TTSBridge(), "AndroidTTS")

        webView.loadUrl("file:///android_asset/index.html")

        setContentView(webView)

        // ── Back button handler (replaces deprecated onBackPressed) ──
        onBackPressedDispatcher.addCallback(this) {
            if (webView.canGoBack()) webView.goBack()
            else finish()
        }
    }

    override fun onDestroy() {
        tts.stop()
        tts.shutdown()
        super.onDestroy()
    }
}