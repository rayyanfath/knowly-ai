package id.my.knowly.ai

import android.app.Activity
import android.app.DownloadManager
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.os.Environment
import android.view.View
import android.webkit.CookieManager
import android.webkit.URLUtil
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebSettings
import android.widget.Toast
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.core.splashscreen.SplashScreen.Companion.installSplashScreen
import id.my.knowly.ai.databinding.ActivityMainBinding

class MainActivity : AppCompatActivity() {

    companion object {
        const val HOME_URL = "https://www.knowly-ai.my.id/"
        private const val BACK_PRESS_INTERVAL = 2000L // 2 seconds
    }

    private lateinit var binding: ActivityMainBinding
    private lateinit var knowlyWebViewClient: KnowlyWebViewClient

    // File upload callback for native file picker
    private var fileUploadCallback: ValueCallback<Array<Uri>>? = null

    // Back press double-tap tracking
    private var lastBackPressTime: Long = 0L

    // Native File Chooser launcher (supports PDF multi-select)
    private val fileChooserLauncher = registerForActivityResult(
        ActivityResultContracts.StartActivityForResult()
    ) { result ->
        if (result.resultCode == Activity.RESULT_OK) {
            val data = result.data
            val clipData = data?.clipData
            val uris = when {
                clipData != null -> {
                    Array(clipData.itemCount) { i -> clipData.getItemAt(i).uri }
                }
                data?.data != null -> {
                    arrayOf(data.data!!)
                }
                else -> null
            }
            fileUploadCallback?.onReceiveValue(uris)
        } else {
            fileUploadCallback?.onReceiveValue(null)
        }
        fileUploadCallback = null
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        // 1. Android 12+ Core Splash Screen API
        installSplashScreen()

        super.onCreate(savedInstanceState)
        binding = ActivityMainBinding.inflate(layoutInflater)
        setContentView(binding.root)

        // 2. Setup Components
        setupWebView()
        setupSwipeRefresh()
        setupOfflineRetry()
        setupBackNavigation()

        // 3. Load Knowly AI Web Application
        if (savedInstanceState == null) {
            loadWebsite()
        } else {
            binding.webView.restoreState(savedInstanceState)
        }
    }

    private fun setupWebView() {
        knowlyWebViewClient = KnowlyWebViewClient(
            context = this,
            offlineLayout = binding.layoutOffline,
            webView = binding.webView
        )

        binding.webView.apply {
            webViewClient = knowlyWebViewClient
            webChromeClient = KnowlyWebChromeClient(
                progressBar = binding.progressBar,
                swipeRefreshLayout = binding.swipeRefreshLayout,
                onFileChooser = { callback, _ ->
                    openNativePdfChooser(callback)
                }
            )

            settings.apply {
                javaScriptEnabled = true
                domStorageEnabled = true
                databaseEnabled = true
                useWideViewPort = true
                loadWithOverviewMode = true
                setSupportZoom(true)
                builtInZoomControls = true
                displayZoomControls = false
                allowFileAccess = true
                allowContentAccess = true
                mediaPlaybackRequiresUserGesture = false

                // Enforce HTTPS security
                mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW

                // Modern mobile user agent with Knowly AI app identifier
                val originalUserAgent = userAgentString
                userAgentString = "$originalUserAgent KnowlyApp/1.0.0 (Android Native Wrapper)"

                cacheMode = if (NetworkUtils.isNetworkAvailable(this@MainActivity)) {
                    WebSettings.LOAD_DEFAULT
                } else {
                    WebSettings.LOAD_CACHE_ELSE_NETWORK
                }
            }

            // Enable cookies and session persistence
            val cookieManager = CookieManager.getInstance()
            cookieManager.setAcceptCookie(true)
            cookieManager.setAcceptThirdPartyCookies(this, true)

            // Native Download Listener for PDF and exported files
            setDownloadListener { url, userAgent, contentDisposition, mimetype, _ ->
                handleDownload(url, userAgent, contentDisposition, mimetype)
            }
        }
    }

    private fun setupSwipeRefresh() {
        binding.swipeRefreshLayout.apply {
            setColorSchemeResources(R.color.brand_amber, R.color.brand_primary)
            setOnRefreshListener {
                if (NetworkUtils.isNetworkAvailable(this@MainActivity)) {
                    knowlyWebViewClient.hideOfflineScreen()
                    binding.webView.reload()
                } else {
                    isRefreshing = false
                    knowlyWebViewClient.showOfflineScreen()
                }
            }
        }
    }

    private fun setupOfflineRetry() {
        binding.btnRetry.setOnClickListener {
            if (NetworkUtils.isNetworkAvailable(this)) {
                knowlyWebViewClient.hideOfflineScreen()
                loadWebsite()
            } else {
                Toast.makeText(
                    this,
                    R.string.offline_still_no_internet,
                    Toast.LENGTH_SHORT
                ).show()
            }
        }
    }

    private fun loadWebsite() {
        if (NetworkUtils.isNetworkAvailable(this)) {
            knowlyWebViewClient.hideOfflineScreen()
            binding.webView.loadUrl(HOME_URL)
        } else {
            knowlyWebViewClient.showOfflineScreen()
        }
    }

    private fun openNativePdfChooser(callback: ValueCallback<Array<Uri>>?): Boolean {
        // Cancel any pending callback to avoid blocking the WebView
        fileUploadCallback?.onReceiveValue(null)
        fileUploadCallback = callback

        val intent = Intent(Intent.ACTION_GET_CONTENT).apply {
            type = "*/*"
            putExtra(Intent.EXTRA_MIME_TYPES, arrayOf("application/pdf"))
            addCategory(Intent.CATEGORY_OPENABLE)
            putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true)
        }

        return try {
            fileChooserLauncher.launch(
                Intent.createChooser(intent, getString(R.string.file_picker_title))
            )
            true
        } catch (e: Exception) {
            fileUploadCallback?.onReceiveValue(null)
            fileUploadCallback = null
            false
        }
    }

    private fun handleDownload(
        url: String,
        userAgent: String,
        contentDisposition: String,
        mimetype: String
    ) {
        try {
            val filename = URLUtil.guessFileName(url, contentDisposition, mimetype)
            val request = DownloadManager.Request(Uri.parse(url)).apply {
                setMimeType(mimetype)
                addRequestHeader("User-Agent", userAgent)
                addRequestHeader("Cookie", CookieManager.getInstance().getCookie(url))
                setDescription(getString(R.string.download_started))
                setTitle(filename)
                setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED)
                setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, filename)
            }

            val downloadManager = getSystemService(Context.DOWNLOAD_SERVICE) as DownloadManager
            downloadManager.enqueue(request)

            Toast.makeText(
                this,
                "${getString(R.string.download_started)}: $filename",
                Toast.LENGTH_SHORT
            ).show()
        } catch (e: Exception) {
            Toast.makeText(this, "Gagal memulai unduhan: ${e.message}", Toast.LENGTH_SHORT).show()
        }
    }

    private fun setupBackNavigation() {
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                // If in offline screen, check if we can go back in WebView history
                if (binding.layoutOffline.visibility == View.VISIBLE) {
                    if (binding.webView.canGoBack()) {
                        knowlyWebViewClient.hideOfflineScreen()
                        binding.webView.goBack()
                        return
                    }
                }

                // If WebView has browsing history, navigate back
                if (binding.webView.canGoBack()) {
                    binding.webView.goBack()
                } else {
                    // Double-tap to exit app at root page
                    val currentTime = System.currentTimeMillis()
                    if (currentTime - lastBackPressTime < BACK_PRESS_INTERVAL) {
                        isEnabled = false
                        finish()
                    } else {
                        lastBackPressTime = currentTime
                        Toast.makeText(
                            this@MainActivity,
                            R.string.press_back_again_to_exit,
                            Toast.LENGTH_SHORT
                        ).show()
                    }
                }
            }
        })
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        binding.webView.saveState(outState)
    }

    override fun onDestroy() {
        binding.webView.destroy()
        super.onDestroy()
    }
}
