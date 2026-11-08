# Panduan Integrasi Telegram & WhatsApp Bot — Knowly AI

Knowly AI kini dilengkapi dengan dukungan bot resmi untuk **Telegram** dan **WhatsApp** yang terhubung langsung ke mesin Retrieval-Augmented Generation (RAG).

---

## 1. Telegram Bot

### Fitur
- Perintah `/start` untuk inisialisasi sesi.
- Perintah `/help` untuk petunjuk lengkap.
- **Kirim Berkas PDF, Word (DOCX), atau PPTX**: Bot otomatis mengunduh berkas dan mengindeksnya.
- **Tanya Jawab Dokumen**: Mengajukan pertanyaan teks langsung dijawab oleh AI dengan sitasi halaman terverifikasi.

### Cara Menjalankan
1. Buat bot baru di Telegram melalui [@BotFather](https://t.me/BotFather) dan dapatkan `API Token`.
2. Masukkan token ke berkas `.env`:
   ```bash
   TELEGRAM_BOT_TOKEN="your_telegram_bot_token_here"
   ```
3. Set Webhook ke server backend Knowly AI:
   ```bash
   curl -F "url=https://your-domain.com/api/v1/bots/telegram/webhook" https://api.telegram.org/bot<YOUR_TOKEN>/setWebhook
   ```

---

## 2. WhatsApp Bot (Cloud API)

### Fitur
- Mendukung pesan teks tanya-jawab dokumen secara instan.
- Menerima unggahan dokumen (PDF / Word) via WhatsApp chat.
- Mengirimkan rangkuman dan sitasi resmi dokumen ke kontak pengguna.

### Cara Menjalankan
1. Daftar akun di **Meta for Developers** (WhatsApp Cloud API).
2. Dapatkan `Permanent Access Token`, `Phone Number ID`, dan set `Verify Token`.
3. Masukkan konfigurasi ke `.env`:
   ```bash
   WHATSAPP_TOKEN="your_meta_system_user_token"
   WHATSAPP_PHONE_NUMBER_ID="your_phone_number_id"
   WHATSAPP_VERIFY_TOKEN="knowly_whatsapp_verify_token"
   ```
4. Daftarkan Callback URL di Meta App Dashboard:
   - **Callback URL**: `https://your-domain.com/api/v1/bots/whatsapp/webhook`
   - **Verify Token**: `knowly_whatsapp_verify_token`
   - Beri centang webhook subscription untuk event `messages`.
