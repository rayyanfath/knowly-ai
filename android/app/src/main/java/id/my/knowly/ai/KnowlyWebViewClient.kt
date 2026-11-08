package id.my.knowly.ai

import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.net.Uri
import android.view.View
import android.webkit.CookieManager
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Toast

class KnowlyWebViewClient(
    private val context: Context,
    private val offlineLayout: View,
    private val webView: WebView
) : WebViewClient() {

    companion object {
        const val ALLOWED_DOMAIN = "knowly-ai.my.id"
    }

    override fun shouldOverrideUrlLoading(view: WebView?, request: WebResourceRequest?): Boolean {
        val uri = request?.url ?: return false
        val scheme = uri.scheme?.lowercase() ?: ""
        val host = uri.host?.lowercase() ?: ""

        // Handle internal app URLs (knowly-ai.my.id or its subdomains)
        if (scheme == "https" && (host == ALLOWED_DOMAIN || host.endsWith(".$ALLOWED_DOMAIN"))) {
            return false // Let WebView load it internally
        }

        // Handle blob and data URIs (commonly used for PDF rendering and canvas)
        if (scheme == "blob" || scheme == "data") {
            return false
        }

        // Handle common custom schemes: mailto, tel, whatsapp
        if (scheme in listOf("mailto", "tel", "sms", "whatsapp")) {
            return try {
                val intent = Intent(Intent.ACTION_VIEW, uri).apply {
                    flags = Intent.FLAG_ACTIVITY_NEW_TASK
                }
                context.startActivity(intent)
                true
            } catch (e: Exception) {
                Toast.makeText(context, "Aplikasi untuk membuka tautan ini tidak ditemukan.", Toast.LENGTH_SHORT).show()
                true
            }
        }

        // Open any other external link in the user's default browser
        return try {
            val intent = Intent(Intent.ACTION_VIEW, uri).apply {
                flags = Intent.FLAG_ACTIVITY_NEW_TASK
            }
            context.startActivity(intent)
            true
        } catch (e: Exception) {
            false
        }
    }

    override fun onPageStarted(view: WebView?, url: String?, favicon: Bitmap?) {
        super.onPageStarted(view, url, favicon)
        if (!NetworkUtils.isNetworkAvailable(context)) {
            showOfflineScreen()
        }
    }

    override fun onPageFinished(view: WebView?, url: String?) {
        super.onPageFinished(view, url)
        // Flush cookies to persistent storage
        CookieManager.getInstance().flush()

        // Hide offline screen if page loaded successfully
        if (NetworkUtils.isNetworkAvailable(context)) {
            hideOfflineScreen()
        }
    }

    override fun onReceivedError(
        view: WebView?,
        request: WebResourceRequest?,
        error: WebResourceError?
    ) {
        super.onReceivedError(view, request, error)

        // Only handle main frame errors to prevent false-positives from missing ads/images
        if (request?.isForMainFrame == true) {
            showOfflineScreen()
        }
    }

    fun showOfflineScreen() {
        offlineLayout.visibility = View.VISIBLE
        webView.visibility = View.GONE
    }

    fun hideOfflineScreen() {
        offlineLayout.visibility = View.GONE
        webView.visibility = View.VISIBLE
    }
}
