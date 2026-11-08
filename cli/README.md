# Knowly AI CLI 🚀

**Knowly AI CLI** adalah asisten pengembang dan AI coding pintar berbasis terminal dengan keamanan tingkat industri (*Zero-Trust Terminal Architecture*), otentikasi standar **OAuth 2.0 (RFC 8252 PKCE & RFC 8628 Device Flow)**, serta terintegrasi langsung dengan gateway AI 9Router lokal.

---

## Fitur Utama

- ⚡ **One-Shot Prompt:** `knowly "Bagaimana cara kerja goroutine di Go?"`
- 💬 **Interactive Chat (REPL):** Obrolan bolak-balik berkesinambungan dengan slash commands lengkap (`/model`, `/lang`, `/clear`, `/system`, `/save`, `/stats`, `/exit`).
- 🔄 **Piped Stdin:** Jalankan `cat file.txt | knowly "ringkas"` atau `git diff | knowly "buat commit message"`.
- 🌊 **Streaming SSE:** Respon token per token yang cepat dan halus.
- 🔒 **Arsitektur Keamanan Maksimal:**
  - **OAuth 2.0 PKCE (S256):** Loopback server dinamis `127.0.0.1` single-hit dengan verifikasi state kriptografis (RFC 8252).
  - **Device Authorization Grant:** Login tanpa browser untuk SSH dan container (RFC 8628).
  - **Enkripsi Kredensial:** Disimpan dengan AES-256-GCM berizin berkas `0600` (`~/.knowly/credentials.enc`).
  - **Output Sanitization:** Menghapus escape sequence terminal berbahaya (OSC 52 clipboard injection, cursor manipulation).
  - **Secret Redaction:** Menyaring kunci API dan token secara otomatis dari pesan error dan output `--debug`.
  - **Deteksi Berkas Sensitif:** Mencegah kebocoran tidak disengaja dari berkas `.env`, `id_rsa`, `*.pem`, `*.key`.

---

## Model AI yang Tersedia

Model AI diselaraskan 100% dengan antarmuka web Knowly AI:

| Nomor | Nama Model di Web | Alias CLI | Karakteristik |
| :---: | :--- | :--- | :--- |
| **1** | **Knowly-4.3 Q-Jel** | `q-jel`, `1` | Flagship serba bisa, akurasi tinggi & cepat |
| **2** | **Knowly-3.1 GP** | `gp`, `2` | Penalaran analitis mendalam & coding kompleks |
| **3** | **Knowly 2.5** | `knowly-2.5`, `3` | Sintesis konteks & pemrosesan teks panjang |
| **4** | **Knowly MiniLM** | `minilm`, `4` | Respon instan ultra-cepat dengan latensi minimal |

---

## Instalasi

### 1. Instalasi Global via npm (Direkomendasikan)
```bash
# Dari repositori lokal
cd cli
npm install
npm run build
npm link

# Sekarang perintah `knowly` sudah aktif secara global di seluruh terminal Anda!
knowly --version
```

### 2. Pengujian Tanpa Instalasi Global
```bash
# Jalankan langsung dari folder proyek
node cli/bin/knowly.js "halo apa kabar?"
```

---

## Panduan Penggunaan

### 1. Mode Sekali Jalan (One-Shot)
```bash
# Tanya langsung
knowly "Jelaskan perbedaan synchronous vs asynchronous dalam JavaScript"

# Memilih model tertentu (menggunakan alias atau nomor model)
knowly -m gp "Tuliskan implementasi Binary Search Tree di Rust"
knowly -m minilm "Apa ibu kota Indonesia?"

# Format output JSON mentah
knowly --json "1 + 1 ="

# Sertakan berkas lokal sebagai konteks prompt
knowly -f index.ts "Review fungsi sanitasi ini dan cari potensi celah keamanan"
```

### 2. Mode Pipa Terminal (Stdin Pipe)
```bash
# Ringkas log error
cat error.log | knowly "Jelaskan penyebab error ini"

# Buat pesan commit otomatis dari perubahan Git
git diff | knowly "Buat pesan commit Git sesuai standar Conventional Commits"
```

### 3. Mode Obrolan Interaktif (REPL)
Ketik `knowly` atau `knowly chat` tanpa argumen:
```text
────────────────────────────────────────────────────────────────
 Knowly AI v1.0.0  ·  Akun: Lokal
 Model Aktif: Knowly-4.3 Q-Jel (Q-Jel)
 Direktori  : C:\Users\RAYYAN\Downloads\knowly-ai
────────────────────────────────────────────────────────────────
 Ketik /help untuk bantuan, /model untuk mengganti model, atau /exit untuk keluar.

knowly ❯ 
```

**Perintah Slash di Sesi Interaktif:**
- `/model` : Menampilkan katalog 4 model dan memilih model aktif (`/model gp`, `/model 1`, dsb.).
- `/lang id` / `/lang en` : Mengubah bahasa respons AI ke Bahasa Indonesia atau English.
- `/clear` : Membersihkan riwayat percakapan sesi aktif.
- `/system <instruksi>` : Mengubah instruksi sistem.
- `/save [nama.md]` : Menyimpan riwayat obrolan ke berkas Markdown.
- `/stats` : Melihat ringkasan jumlah pesan dan karakter.
- `/exit` : Keluar dari sesi.

---

## Autentikasi (OAuth 2.0)

### 1. Login Default (Browser PKCE S256 - RFC 8252)
```bash
knowly login
```
CLI akan membuka peramban default Anda, menangkap authorization code melalui loopback ephemeral `127.0.0.1:<random-port>`, melakukan pertukaran token dengan verifier PKCE S256, dan menyimpan token terenkripsi di `~/.knowly/credentials.enc`.

### 2. Login Perangkat Tanpa Browser (Device Flow - RFC 8628)
```bash
knowly login --device
```
Cocok untuk lingkungan SSH, server remote, atau kontainer Docker.

### 3. Login API Key (Lingkungan CI/CD)
```bash
knowly login --api-key
```
Membaca API key secara aman langsung dari prompt terminal tersembunyi (tidak pernah dari argumen baris perintah agar tidak bocor lewat `ps` atau shell history).

### 4. Logout & Pencabutan Token (RFC 7009)
```bash
knowly logout
```
Memanggil endpoint revocation di server dan melakukan penghapusan aman (*shredding*) kredensial lokal.

---

## Pengujian Otomatis

Jalankan suite pengujian unit dan integrasi keamanan:
```bash
cd cli
npm test
```
Seluruh 15 skenario pengujian mencakup verifikasi PKCE RFC 7636, mitigasi CSRF state loopback, sanitasi terminal injection, redaksi token rahasia, enkripsi AES-256-GCM, dan deteksi berkas biner/sensitif.
