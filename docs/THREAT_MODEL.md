# Threat Model — Knowly AI CLI

Dokumen ini memetakan aset kritis, aktor ancaman, vektor serangan, serta arsitektur mitigasi keamanan pada **Knowly AI CLI**.

---

## 1. Aset Kritis (Assets)

1. **OAuth Tokens (Access Token & Refresh Token):**
   - Memberikan akses otentikasi ke akun pengguna dan dokumen RAG.
2. **Kunci API Pribadi (API Keys):**
   - Kunci LLM gateway (9Router) atau OpenAI-compatible provider.
3. **Kerahasiaan Berkas Lokal Pengguna:**
   - Berkas sensitif seperti `.env`, berkas kunci privat SSH (`id_rsa`), sertifikat SSL/TLS (`.pem`/`.key`), dan kredensial cloud.
4. **Integritas Sesi Terminal Host:**
   - Mencegah eksekusi kode berbahaya, injeksi clipboard terminal, atau manipulasi tampilan terminal melalui respons AI yang disusupi.

---

## 2. Aktor Ancaman (Threat Actors)

1. **Malicious / Compromised AI Upstream:**
   - Model atau penyerang Man-in-the-Middle (MitM) yang menyisipkan escape sequence terminal berbahaya ke dalam output streaming.
2. **Untrusted Third-Party Repositories:**
   - Repositori asing yang di-clone oleh pengguna yang memicu CLI untuk membaca atau membocorkan file rahasia lokal.
3. **Local Unprivileged Malware / Multi-User Host:**
   - Proses lain pada mesin pengguna yang mencoba membaca file token konfigurasi dari disk atau argumen baris perintah (`ps`).
4. **Network Attacker / Public Wi-Fi Sniffer:**
   - Penyerang jaringan yang mencoba mencegat callback OAuth atau token saat transmisi.

---

## 3. Matriks Ancaman & Mitigasi Keamanan

| ID Ancaman | Vektor Serangan | Dampak | Mitigasi yang Diterapkan di Knowly CLI |
| :--- | :--- | :--- | :--- |
| **TH-01** | **ANSI / OSC Injection (Terminal Hijacking)** | Penyerang menyisipkan OSC 52 (baca/tulis clipboard), CSI cursor manipulation, atau escape sequence untuk menyamarkan instruksi berbahaya. | **`sanitizeOutput()`**: Memfilter seluruh OSC sequences, dangerous CSI sequences, dan non-printable ASCII characters sebelum dicetak ke stdout. |
| **TH-02** | **OAuth Callback Interception / CSRF** | Penyerang memanipulasi parameter callback URL untuk mencuri authorization code atau memasukkan token penyerang ke sesi korban. | **RFC 8252 + PKCE S256**: Loopback server mengikat secara ketat hanya ke `127.0.0.1` (port dinamis), menggunakan parameter `state` kriptografis 64-karakter dengan validasi *constant-time comparison* (`crypto.timingSafeEqual`), dan server langsung mati seketika setelah 1 kali hit. |
| **TH-03** | **Credential Snooping via `ps` & Shell History** | Memasukkan API key atau token lewat argumen baris perintah (`--api-key sk-...`) membuat token terlihat di `ps aux` dan `~/.bash_history`. | **Argumen Terisolasi**: Flag `--api-key` membaca langsung dari stdin atau prompt tersembunyi terminal, tidak pernah dari argumen baris perintah. |
| **TH-04** | **Pencurian Kredensial di Disk** | Malware lokal atau user lain membaca token dari direktori home. | **Enkripsi AES-256-GCM**: Kredensial dienkripsi dengan kunci unik mesin (scrypt machine ID) dan hak akses file diatur ke `0600` (direktori `0700`). |
| **TH-05** | **Sensitif File Leakage via Context (`-f`)** | Pengguna secara tidak sengaja menyertakan `.env` atau `id_rsa` ke dalam prompt model. | **`readSafeFile()`**: Memindai nama file terhadap pola berkas rahasia (`.env`, `id_rsa`, `*.pem`, `*.key`), memverifikasi symlink traversal, membatasi ukuran 5MB, dan menolak file biner. |
| **TH-06** | **Token Leakage in Logs / Debugging** | Token bocor pada pesan error stack trace saat terjadi kegagalan HTTP. | **`redactSecrets()`**: Seluruh output error, log, dan debug stack trace disaring secara otomatis terhadap pola Bearer token, JWT, API key (`sk-...`), dan OAuth parameter. |
| **TH-07** | **Token Replay / Zombie Session** | Token yang dicuri tetap aktif setelah pengguna keluar. | **RFC 7009 Token Revocation**: Perintah `knowly logout` memanggil endpoint revocations di server sebelum menghapus data lokal secara aman (*shredding*). |

---

## 4. Rekomendasi Checklist untuk Server Backend OAuth

1. **Wajibkan PKCE (RFC 7636):** Tolak permintaan authorization code tanpa `code_challenge` (metode `S256`).
2. **Loopback Redirect URI Enforcement (RFC 8252):** Izinkan redirect URI loopback dengan format `http://127.0.0.1:<port>/callback` (port dinamis acak) khusus untuk client publik native app.
3. **Refresh Token Rotation (RTR):** Setiap kali refresh token digunakan, server harus menerbitkan refresh token baru dan membatalkan refresh token sebelumnya.
4. **Token Revocation (RFC 7009):** Sediakan endpoint `/oauth/revoke` untuk mencabut akses token saat pengguna logout.
5. **Rate Limiting Device Flow (RFC 8628):** Terapkan limit frekuensi polling pada endpoint token untuk mencegah *brute-force* kode perangkat.
