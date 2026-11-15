# Panduan Resmi Integrasi Bot WhatsApp & Telegram — Knowly AI

Knowly AI dilengkapi dengan bot resmi untuk **Telegram** dan **WhatsApp** yang terhubung langsung ke pipeline Retrieval-Augmented Generation (RAG) backend Knowly AI.

Pengguna dapat mengirimkan berkas PDF/dokumen langsung ke ruang obrolan, menunggu proses indexing, lalu bertanya dan berdiskusi dengan AI yang memberikan jawaban berlandaskan sitasi nomor halaman resmi.

Diciptakan dan dikembangkan oleh: **Rayyan Fathan Addani**

---

## Fitur Utama Bot

1. **Unggah Dokumen Otomatis**:
   - Kirimkan file PDF langsung ke chat Telegram atau WhatsApp.
   - Dokumen otomatis diunduh, diekstrak, dibagi ke dalam chunks, dan di-embed ke vector database.
2. **Tanya Jawab Dokumen dengan Sitasi Terverifikasi**:
   - AI menelusuri potongan konteks relevan dan menyertakan nomor halaman asli dari dokumen.
3. **Perintah Interaktif (Telegram)**:
   - `/start` — Sambutan awal, info fitur, dan panduan.
   - `/docs` — Daftar dokumen aktif Anda di Knowly AI.
   - `/reset` — Bersihkan sesi obrolan lama untuk mengawali telaah baru.
   - `/help` — Panduan penggunaan lengkap.
4. **Creator Attribution**:
   - Menjawab pertanyaan identitas pencipta ("siapa pembuatmu?", "who created you?", dll.) dengan atribusi resmi: **Rayyan Fathan Addani**.

---

## 1. Panduan Menjalankan Telegram Bot

Telegram Bot dapat dijalankan dengan **2 mode**:
- **Mode 1 (Localhost / Development - Sangat Mudah)**: Menggunakan *Long-Polling*. Tidak butuh domain publik, tidak butuh ngrok!
- **Mode 2 (Production)**: Menggunakan *Webhook* melalui server Knowly AI (`https://www.knowly-ai.my.id`).

### Langkah 1: Dapatkan Bot Token dari Telegram
1. Buka aplikasi Telegram, cari akun resmi **[@BotFather](https://t.me/BotFather)**.
2. Ketik `/newbot` lalu ikuti instruksi untuk memberi nama dan username bot (contoh username: `knowly_ai_bot`).
3. BotFather akan memberikan **HTTP API Token**, contoh: `7123456789:AAFxxx_your_token_here`.

### Langkah 2: Konfigurasi Environment Variable
Buka berkas `.env` di folder `backend/` (atau set environment variable sistem):
```env
TELEGRAM_BOT_TOKEN="7123456789:AAFxxx_your_token_here"
```

---

### Cara Menjalankan di Localhost (Mode Polling)

Jalankan worker bot langsung dari terminal:
```bash
cd backend
python -m app.bots.telegram_bot
```
*Output yang muncul:*
```text
🔄 Menghapus webhook lama untuk beralih ke Long Polling...
🚀 Knowly AI Telegram Bot berjalan dalam mode polling! (Tekan Ctrl+C untuk berhenti)
```
Sekarang buka bot Anda di Telegram dan ketik `/start` atau kirim file PDF. Bot langsung merespons secara real-time!

---

### Cara Menjalankan di Production (Mode Webhook)

Jika backend Anda sudah di-deploy (misalnya di Railway atau server production `https://www.knowly-ai.my.id`):
1. Pastikan `TELEGRAM_BOT_TOKEN` sudah diset di environment variables server production.
2. Daftarkan webhook Telegram ke endpoint Knowly AI:
```bash
curl -F "url=https://www.knowly-ai.my.id/api/v1/bots/telegram/webhook" https://api.telegram.org/bot<YOUR_TOKEN>/setWebhook
```
3. Telegram akan merespons:
```json
{"ok": true, "result": true, "description": "Webhook was set"}
```
Setiap pesan yang dikirim ke bot akan diteruskan oleh Telegram ke FastAPI endpoint `/api/v1/bots/telegram/webhook`.

---

## 2. Panduan Menjalankan WhatsApp Bot (Meta Cloud API)

WhatsApp Bot Knowly AI memanfaatkan **Meta WhatsApp Cloud API resmi** sehingga stabil, aman, dan tidak berisiko diblokir.

### Langkah 1: Registrasi di Meta for Developers
1. Kunjungi portal [Meta for Developers](https://developers.facebook.com/) dan login menggunakan akun Facebook Anda.
2. Klik **My Apps** → **Create App** → Pilih tipe **Other** → Pilih **Business**.
3. Di panel produk, tambahkan produk **WhatsApp**.
4. Di menu **WhatsApp** → **API Setup**:
   - Catat **Temporary Access Token** (atau buat *System User Permanent Token* di Business Manager).
   - Catat **Phone Number ID** (nomor uji coba dari Meta).
   - Masukkan nomor HP pribadi Anda di bagian *To* untuk menerima pesan uji coba.

### Langkah 2: Konfigurasi Environment Variable
Tambahkan kredensial ke berkas `.env` di `backend/`:
```env
WHATSAPP_TOKEN="EAAxxxxxxx_token_meta_anda"
WHATSAPP_PHONE_NUMBER_ID="104928374829102"
WHATSAPP_VERIFY_TOKEN="knowly_whatsapp_verify_token"
```

---

### Cara Menjalankan di Localhost (Menggunakan Tunnel)

Karena WhatsApp Cloud API mengirimkan pesan via Webhook HTTP POST dari server Meta, server localhost Anda perlu dapat diakses oleh Meta:

1. Jalankan backend Knowly AI di localhost:
   ```bash
   cd backend
   python -m uvicorn app.main:get_app --factory --host 127.0.0.1 --port 8000
   ```
2. Jalankan tunneling (misalnya dengan **ngrok** atau **Cloudflare Tunnel**):
   ```bash
   ngrok http 8000
   ```
   Salin URL forwarding HTTPS yang diberikan ngrok (contoh: `https://abcd-123.ngrok-free.app`).
3. Di Dashboard Meta Developer:
   - Buka menu **WhatsApp** → **Configuration** → **Webhook**.
   - Klik **Edit**:
     - **Callback URL**: `https://abcd-123.ngrok-free.app/api/v1/bots/whatsapp/webhook`
     - **Verify Token**: `knowly_whatsapp_verify_token` (sesuai yang Anda isi di `.env`)
   - Klik **Verify and Save**. Meta akan mengirimkan verifikasi GET request dan tervalidasi secara instan.
   - Klik **Manage Webhook Fields**, lalu beri centang pada `messages`.

---

### Cara Menjalankan di Production

1. Tambahkan `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, dan `WHATSAPP_VERIFY_TOKEN` di dashboard hosting backend (Railway / Docker).
2. Di Dashboard Meta Developer:
   - **Callback URL**: `https://www.knowly-ai.my.id/api/v1/bots/whatsapp/webhook`
   - **Verify Token**: `knowly_whatsapp_verify_token`
   - Beri centang subscription untuk event `messages`.
3. Selesai! Pengguna sekarang dapat mengirim berkas PDF dan langsung bertanya ke nomor WhatsApp bot Anda.

---

## 3. Verifikasi Status Bot

Anda dapat memeriksa status koneksi bot kapan saja melalui endpoint status:

```bash
curl http://127.0.0.1:8000/api/v1/bots/status
```
*Respons:*
```json
{
  "status": "online",
  "telegram": {
    "configured": true,
    "webhook_path": "/api/v1/bots/telegram/webhook"
  },
  "whatsapp": {
    "configured": true,
    "webhook_path": "/api/v1/bots/whatsapp/webhook"
  }
}
```
