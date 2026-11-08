# Security Policy — Knowly AI CLI

Keamanan adalah prioritas utama dalam ekosistem Knowly AI. Dokumen ini menjelaskan kebijakan keamanan, pelaporan kerentanan, dan mitigasi risiko yang diterapkan pada Knowly AI CLI.

---

## 1. Versi yang Didukung

| Versi | Didukung Pembaruan Keamanan | Status |
| :--- | :--- | :--- |
| `1.0.x` | Ya | Aktif (Rilis Saat Ini) |
| `< 1.0.0` | Tidak | Tidak Didukung |

---

## 2. Melaporkan Kerentanan (Reporting a Vulnerability)

Jika Anda menemukan potensi kerentanan keamanan pada Knowly AI CLI:

1. **JANGAN membuka GitHub Issue publik** untuk masalah kerentanan keamanan.
2. Kirim laporan terperinci secara privat melalui email ke:
   `security@knowly-ai.my.id` (atau buka GitHub Private Vulnerability Advisory).
3. Sertakan detail berikut:
   - Deskripsi kerentanan dan potensi dampak.
   - Langkah reproduksi (Proof-of-Concept jika memungkinkan).
   - Versi Node.js, OS, dan versi Knowly AI CLI yang digunakan.
4. Tim kami akan memberikan konfirmasi tanda terima dalam waktu 24–48 jam dan merilis patch keamanan dalam siklus rilis yang dipercepat.

---

## 3. Prinsip Desain Keamanan CLI

Knowly AI CLI dibangun dengan prinsip *Security by Design* dan *Least Privilege*:

1. **OAuth 2.0 Native App (RFC 8252):**
   - Menggunakan **Authorization Code Grant + PKCE (S256)**.
   - CLI adalah *public client*: tidak ada `client_secret` yang disimpan di binary CLI.
   - Loopback server terikat secara eksklusif ke `127.0.0.1` (bukan `localhost` atau `0.0.0.0`) dengan port acak, validasi parameter `state` kriptografis konstan (constant-time comparison), dan mati seketika setelah menerima 1 callback atau timeout 2 menit.
2. **Penyimpanan Kredensial Terenkripsi:**
   - Kredensial disimpan di `~/.knowly/credentials.enc` terenkripsi dengan algoritma **AES-256-GCM** menggunakan kunci unik turunan mesin (scrypt).
   - Hak akses direktori `~/.knowly` diatur strictly ke `0700` (`rwx------`) dan file ke `0600` (`rw-------`).
3. **Pembersihan Escape Sequence Terminal (Untrusted Output Sanitization):**
   - Semua respons AI disanitasi sebelum dicetak ke terminal untuk mencegah serangan manipulasi terminal (seperti OSC 52 clipboard hijacking, window title override, atau cursor injection).
4. **Pencegahan Kebocoran Rahasia (Automatic Redaction):**
   - Pola Bearer token, kunci API (`sk-...`), JWT, dan parameter rahasia disaring dan disamarkan secara otomatis (`[REDACTED]`) dari log error dan output `--debug`.
5. **Inspeksi Berkas Aman (`--file`):**
   - Memverifikasi canonical path (mencegah symlink traversal attack).
   - Membatasi ukuran berkas maksimal 5MB.
   - Menolak berkas biner secara otomatis.
   - Mendeteksi dan memblokir berkas kunci rahasia (`.env`, `id_rsa`, `*.pem`, `*.key`, `credentials.json`) agar tidak terunggah secara tidak sengaja.
6. **Supply Chain & Dependensi:**
   - Dependensi minimal, terkurasi, dan bebas dari vulnerabilitas (`npm audit: 0 vulnerabilities`).
   - Tidak ada postinstall script yang mengeksekusi kode asing.
