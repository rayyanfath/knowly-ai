# Knowly AI Android ProGuard Rules

# Preserve WebView JavaScript Interfaces and WebKit callbacks
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}

-keepattributes JavascriptInterface
-keepattributes *Annotation*

# Keep AndroidX WebKit
-keep class androidx.webkit.** { *; }

# Keep Material & ViewBinding
-keepclassmembers class * implements androidx.viewbinding.ViewBinding {
    public static *** inflate(...);
    public static *** bind(...);
}

# Keep Knowly AI Models & Clients
-keep class id.my.knowly.ai.** { *; }
