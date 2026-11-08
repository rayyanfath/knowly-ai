# Knowly AI — Android Application (WebView Wrapper)

Aplikasi Android resmi untuk **Knowly AI** (https://www.knowly-ai.my.id), dibangun dengan arsitektur **Native Kotlin WebView Wrapper (AndroidX + Material 3)** berkinerja tinggi, aman, dan mematuhi standar Google Play Store.

---

## 1. Analisis & Pemilihan Pendekatan

| Kriteria | **Native Kotlin Wrapper** *(Dipilih)* | **Capacitor / Ionic** | **TWA (Bubblewrap)** |
|---|---|---|---|
| **Ukuran APK** | **Sangat Ringan (~3-4 MB)** | Sedang (~15-25 MB) | Sangat Ringan (~2 MB) |
| **Kontrol File Picker PDF** | **100% Kontrol Penuh** (`onShowFileChooser`) | Memerlukan Plugin Tambahan | Bergantung pada Chrome Tab |
| **Layar Offline Kustom** | **Native UI + Tombol Retry Instan** | Sulit (butuh plugin listener) | Hanya halaman Chrome "Dino" |
| **Ketergantungan Domain** | **Bebas (Tidak butuh file server)** | Bebas | **Wajib `assetlinks.json` di server** |
| **Kustomisasi Back Button** | **Double-tap Exit & History Web** | Sering delay / reload issue | Terbatas pada Tab Chrome |
| **Performa & Responsif** | **Instan tanpa bridge JS overhead** | Ada bridge layer | Cepat (Chrome) |

> **Alasan Pemilihan Native Kotlin Wrapper**:
> Native Kotlin memberikan kontrol 100% terhadap lifecycle file picker PDF (`input type="file"`), penanganan koneksi terputus dengan layar offline native yang andal, pencegahan URL bar browser agar tidak muncul tanpa perlu ketergantungan `assetlinks.json`, serta ukuran APK yang sangat kecil dan efisien.

---

## 2. Struktur Direktori Proyek

```text
android/
├── app/
│   ├── build.gradle.kts                  # Konfigurasi SDK 35, dependensi, signing
│   ├── proguard-rules.pro                # Proteksi obfuscation WebKit & Javascript
│   └── src/main/
│       ├── AndroidManifest.xml           # Izin (Storage, Internet), Activity, HTTPS only
│       ├── java/id/my/knowly/ai/
│       │   ├── MainActivity.kt           # Lifecycle, File Chooser launcher, Download & Back handler
│       │   ├── KnowlyWebViewClient.kt    # Filter domain, link eksternal, penanganan offline
│       │   ├── KnowlyWebChromeClient.kt  # Progress bar sync & File Chooser callback
│       │   └── NetworkUtils.kt           # Validasi konektivitas real-time (API 24 - 35)
│       └── res/
│           ├── drawable/                 # Icon Knowly, wifi off, refresh, button ripple
│           ├── layout/activity_main.xml  # Layout: SwipeRefresh + WebView + ProgressBar + Offline UI
│           ├── mipmap-anydpi-v26/        # Adaptive icon Android
│           ├── values/                   # colors.xml, strings.xml, themes.xml (Splash API)
│           ├── values-night/             # Dark mode themes.xml
│           └── xml/
│               └── network_security_config.xml # Enforce HTTPS only (anti cleartext)
├── gradle/wrapper/                       # Gradle Wrapper 8.7
├── build.gradle.kts                      # Root Gradle config
├── settings.gradle.kts                   # Project name & repository management
├── build-apk.bat                         # Script 1-klik build lokal Windows
└── README.md                             # Dokumentasi ini
```

---

## 3. Fitur Utama yang Diterapkan

1. **Splash Screen Terintegrasi**: Menggunakan AndroidX Core SplashScreen API resmi dengan emblem Knowly AI dan background adaptif.
2. **Native PDF File Picker**: Menggunakan `WebChromeClient.onShowFileChooser` yang dihubungkan ke `ActivityResultContracts` dengan filter eksklusif MIME `application/pdf`, mendukung pemilihan dokumen tunggal maupun multi-berkas.
3. **Internal PDF & Citation Viewer**: JavaScript, DOM Storage, dan Cookie diaktifkan secara permanen, sehingga sesi autentikasi dan penampil sitasi halaman PDF web tetap utuh di dalam aplikasi.
4. **Android Back Button Smart Handling**: Menavigasi riwayat halaman web mundur langkah demi langkah. Jika sudah berada di beranda utama, aplikasi menerapkan proteksi double-tap (*"Tekan sekali lagi untuk keluar"*) agar pengguna tidak sengaja menutup aplikasi saat membaca dokumen.
5. **Pull-to-Refresh & Top Progress Bar**: `SwipeRefreshLayout` native yang dipadukan dengan progress bar horizontal tipis di bagian atas.
6. **Layar Offline Elegan**: Jika internet mati atau gagal memuat, aplikasi otomatis menampilkan ilustrasi native dengan tombol **"Coba Lagi"** yang mengecek status jaringan secara real-time.
7. **Strict Domain Lockdown & External Link Router**:
   - Domain `https://knowly-ai.my.id` dan sub-domainnya dimuat di dalam aplikasi.
   - Tautan eksternal (Google OAuth, GitHub, WhatsApp, email `mailto:`, dll.) otomatis dilempar ke browser/aplikasi eksternal bawaan perangkat.
8. **Download Manager Native**: Pengunduhan berkas PDF atau ekspor hasil riset otomatis ditangani oleh Android `DownloadManager` dengan notifikasi unduhan sistem.
9. **HTTPS Only & Anti-Cleartext**: `android:usesCleartextTraffic="false"` dengan konfigurasi `network_security_config.xml`.

---

## 4. Cara Build APK

### Pilihan A: Menggunakan Android Studio (Paling Mudah)

1. Buka **Android Studio**.
2. Pilih **File > Open**, lalu pilih folder `c:\Users\RAYYAN\Downloads\knowly-ai\android`.
3. Tunggu *Gradle Sync* selesai mengunduh komponen.
4. Klik menu **Build > Build Bundle(s) / APK(s) > Build APK(s)** untuk menghasilkan file Debug APK.
5. File siap di: `android/app/build/outputs/apk/debug/app-debug.apk`.

---

### Metode 2: Menggunakan Terminal / Command Line (Gradle)

#### A. Build Debug APK:
Buka PowerShell atau Command Prompt pada folder `android/`:
```bash
cd android
./gradlew assembleDebug
```
*Hasil file:* `android/app/build/outputs/apk/debug/app-debug.apk`

---

#### B. Membuat Keystore & Build Release APK / AAB (Untuk Play Store):

1. **Buat file Keystore signing (sekali saja)**:
```bash
keytool -genkey -v -keystore knowly-release-key.jks -keyalg RSA -keysize 2048 -validity 10000 -alias knowly-key
```
*(Isi kata sandi dan data organisasi yang diminta)*.

2. **Kompilasi Release Bundle (AAB untuk Google Play)**:
```bash
./gradlew bundleRelease
```
*Hasil file:* `android/app/build/outputs/bundle/release/app-release.aab`

3. **Kompilasi Release APK mandiri (untuk dibagikan langsung)**:
```bash
./gradlew assembleRelease
```
*Hasil file:* `android/app/build/outputs/apk/release/app-release-unsigned.apk`

4. **Tandatangani APK Release**:
```bash
jarsigner -verbose -sigalg SHA256withRSA -digestalg SHA-256 -keystore knowly-release-key.jks app/build/outputs/apk/release/app-release-unsigned.apk knowly-key
```

---

### Metode 3: Build Otomatis via Cloud (GitHub Actions)
Jika komputer Anda belum terpasang Android Studio atau Java:
1. Push branch atau folder `android/` dan `.github/workflows/build-apk.yml` ke repositori GitHub Anda.
2. Buka tab **Actions** di repositori GitHub Anda.
3. Pilih workflow **Build Knowly AI Android APK** lalu klik **Run workflow**.
4. GitHub akan otomatis melakukan kompilasi di server cloud Ubuntu dan menyediakan file **`KnowlyAI-Debug-APK.zip`** yang dapat langsung Anda unduh dan install ke HP!

---

## 5. Checklist Pengujian Aplikasi (QA Checklist)

- [ ] **Splash Screen**: Logo Knowly AI muncul dengan background rapi saat pertama kali dibuka, kemudian langsung memuat web tanpa layar putih kosong (*blank screen*).
- [ ] **Upload Dokumen PDF**: Klik tombol upload file PDF di web Knowly AI. Kotak dialog native file picker Android harus terbuka dengan filter berkas `.pdf`.
- [ ] **Multi-File PDF**: Coba pilih 1 dokumen atau beberapa dokumen sekaligus. Proses upload dan ekstraksi RAG harus berjalan normal.
- [ ] **Pratinjau PDF & Sitasi**: Buka salah satu dokumen, klik sitasi nomor halaman. Penampil PDF web harus menampilkan halaman referensi secara presisi di dalam aplikasi.
- [ ] **Navigasi Back Button**:
  - Masuk ke menu `/docs` atau dokumen tertentu, lalu tekan tombol Back di HP. Aplikasi harus kembali ke halaman sebelumnya.
  - Saat berada di halaman utama / beranda, tekan tombol Back sekali: muncul pesan toast *"Tekan sekali lagi untuk keluar dari aplikasi"*.
  - Tekan Back dua kali berturut-turut: aplikasi tertutup dengan benar.
- [ ] **Mode Offline**:
  - Matikan Wi-Fi dan Data Seluler di HP.
  - Buka aplikasi atau lakukan refresh: layar native *"Tidak Ada Koneksi Internet"* muncul dengan ilustrasi.
  - Nyalakan kembali Wi-Fi / Data Seluler, lalu tekan tombol **"Coba Lagi"**: aplikasi langsung memuat web Knowly AI kembali.
- [ ] **Tautan Eksternal**: Buka halaman dokumen atau tautan keluar (misalnya tautan GitHub / kontak / email). Tautan harus terbuka di browser Chrome/aplikasi eksternal, bukan di dalam WebView.
- [ ] **Sesi & Login**: Login menggunakan akun Anda, tutup aplikasi sepenuhnya (*force close*), lalu buka kembali. Akun Anda harus tetap berada dalam kondisi login (Cookie & DOM Storage persisten).

---

## 6. Panduan Publikasi ke Google Play Store

1. **Memenuhi Kebijakan *Minimum Functionality*:**
   - Google melarang aplikasi yang sekadar membungkus website tanpa fitur aplikasi mobile.
   - Proyek ini telah dilengkapi dengan: penanganan offline native interaktif, integrasi sistem file picker Android, download manager di latar belakang, dan navigasi back button native.

2. **Kepatuhan Kebijakan Privasi (Privacy Policy):**
   - Saat mengisi formulir di Google Play Console, cantumkan URL kebijakan privasi resmi yang sudah kita terapkan: `https://www.knowly-ai.my.id/privacy` dan `https://www.knowly-ai.my.id/security`.

3. **Format Rilis Wajib AAB:**
   - Google Play mewajibkan pengunggahan berkas dalam format Android App Bundle ( `.aab` ). Gunakan perintah `./gradlew bundleRelease` untuk menghasilkan berkas tersebut.

4. **Target SDK 35 (Android 15):**
   - File konfigurasi Gradle sudah disetel ke `targetSdk = 35` sehingga telah melampaui batas minimum API 34 yang diwajibkan Google Play tahun ini.
