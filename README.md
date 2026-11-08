# Knowly AI

Tanya jawab dokumen PDF berbasis RAG. Setiap jawaban menyertakan halaman sumber yang dapat dibuka dan diverifikasi.
Acuan: [`prd.md`](prd.md), [`design.md`](design.md), [`AGENTS.md`](AGENTS.md). Penyimpangan dari desain ada di [`docs/architecture.md`](docs/architecture.md).

## Menjalankan dengan Docker

```bash
cp .env.example .env
# Isi POSTGRES_PASSWORD, JWT_SECRET (openssl rand -hex 32), LLM_API_KEY, LLM_MODEL
docker compose up --build
```

- Frontend: http://localhost:3000
- API + dokumentasi interaktif: http://localhost:8000/docs (nonaktif jika `ENVIRONMENT=production`)
- Migrasi database dijalankan otomatis saat backend start (`python -m app.db.migrate`).
- Pertama kali jalan, model embedding (`paraphrase-multilingual-MiniLM-L12-v2`) diunduh dan di-cache di volume `hfcache`.

LLM bisa endpoint OpenAI-compatible apa pun (`LLM_BASE_URL`), termasuk server model lokal.

## Pengembangan lokal

Backend (butuh PostgreSQL dengan ekstensi pgvector):

```bash
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements-dev.txt
export $(grep -v '^#' ../.env | xargs)      # atau set variabel secara manual
export DATABASE_URL=postgresql://knowly:<password>@localhost:5432/knowly
python -m app.db.migrate
uvicorn app.main:get_app --factory --reload
pytest
```

Untuk mencoba tanpa mengunduh model embedding, set `EMBEDDING_PROVIDER=hashing` (hanya mencocokkan kata yang sama, bukan semantik; jangan dipakai selain untuk uji).

Frontend:

```bash
cd frontend
npm install
npm run dev        # http://localhost:3000
npm run typecheck && npm run lint && npm test
```

## Variabel environment

Lihat `.env.example`. Aplikasi menolak start dengan pesan yang jelas jika variabel wajib kosong atau `JWT_SECRET` kurang dari 32 karakter.

## Batasan yang diketahui

- PDF hasil scan (tanpa teks) ditolak dengan pesan jelas; OCR di luar lingkup MVP.
- Pemrosesan dokumen berjalan di proses yang sama dengan API (background task). Dokumen yang macet lebih dari `STUCK_DOCUMENT_MINUTES` ditandai `failed` saat backend start berikutnya. Untuk beban besar, pindahkan ke worker terpisah.
- Rate limiting ada di memori per proses; dengan banyak worker pasang limiter bersama di reverse proxy.
- Pertanyaan lanjutan memakai riwayat percakapan di prompt, tetapi pencarian chunk memakai pertanyaan terbaru saja. Pertanyaan yang sangat pendek ("jelaskan lebih lanjut") bisa mengambil chunk yang kurang relevan.
- Token login disimpan di `localStorage` (sederhana untuk MVP; rentan jika ada skrip pihak ketiga di origin yang sama).
- Belum ada indeks ANN (HNSW/IVFFlat): pencarian eksak cukup untuk skala MVP; tambahkan setelah evaluasi.
- Belum ada dataset evaluasi RAG otomatis (Recall@K, faithfulness); lihat `docs/evaluation.md`.

---

## Knowly AI — Versi Terminal (CLI)

Knowly AI menyediakan antarmuka CLI kelas produksi (*Enterprise & Security Grade*) yang dibangun dengan TypeScript dan Node.js 20+, mendukung otentikasi **OAuth 2.0 PKCE S256 (RFC 8252)**, **Device Flow (RFC 8628)**, token revocation (RFC 7009), enkripsi kredensial AES-256-GCM, serta pembersihan injeksi terminal (*Terminal Output Sanitization*).

Dokumentasi keamanan lengkap: [`SECURITY.md`](SECURITY.md) & [`THREAT_MODEL.md`](THREAT_MODEL.md).

### Cara Menjalankan & Instalasi

```bash
# 1. Masuk ke folder CLI dan link secara global via npm
cd cli
npm install
npm run build
npm link

# 2. Sekarang perintah 'knowly' langsung aktif di terminal mana pun!
knowly --version

# Atau jalankan langsung dari root repositori:
knowly "halo siapa kamu?"
```

### 1. Mode Sekali Jalan (Single-Shot)
Ajukan pertanyaan langsung dan dapatkan jawaban streaming instan:
```bash
knowly "Bagaimana cara kerja goroutine dan channels di Go?"
knowly "Tuliskan regex untuk memvalidasi format email."
```

### 2. Mode Pipe (Stdin)
Kirimkan output dari perintah terminal lain atau log error langsung ke AI:
```bash
cat error.log | knowly "Jelaskan penyebab error ini dan berikan solusinya"
git diff | knowly "Review perubahan kode ini dan cari potensi bug"
docker logs my-app | knowly "Apakah ada warning kritis di log ini?"
```

### 3. Mode Konteks Berkas (`-f` / `--file`)
Sertakan satu atau beberapa berkas lokal sebagai konteks prompt:
```bash
knowly -f main.py "Tolong buatkan unit test untuk file ini"
knowly -f backend/app/cli/main.py -f backend/app/cli/config.py "Jelaskan hubungan kedua file ini"
```

### 4. Mode Interaktif (REPL)
Jalankan tanpa argumen atau dengan perintah `chat` untuk masuk ke obrolan interaktif bolak-balik:
```bash
knowly
# atau
knowly chat
```
**Slash commands yang tersedia di dalam sesi:**
- `/help` : Tampilkan daftar perintah slash
- `/clear` : Bersihkan riwayat percakapan sesi aktif
- `/model` : Lihat daftar model website & pilih model (`Q-Jel`, `GP`, `Knowly 2.5`, `MiniLM`, atau nomor 1-4)
- `/lang [id/en]` : Ganti bahasa respons AI (Bilingual: Bahasa Indonesia / English)
- `/system <instruksi>` : Ubah system prompt sesi
- `/save [nama.md]` : Simpan transkrip percakapan ke file Markdown
- `/stats` : Lihat statistik jumlah pesan dan token sesi
- `/exit` atau `/quit` : Keluar dari sesi interaktif (atau tekan `Ctrl+C`)

### 5. Model AI (9Router Terintegrasi)
Model di CLI diselaraskan 100% dengan model di antarmuka Web Knowly AI:
1. **`Knowly-4.3 Q-Jel`** (`q-jel` / `1`) : Flagship serba bisa & cepat (`9router: cx/gpt-6-luna`)
2. **`Knowly-3.1 GP`** (`gp` / `2`) : Penalaran analitis mendalam (`9router: cx/gpt-5.6-terra`)
3. **`Knowly 2.5`** (`knowly-2.5` / `3`) : Sintesis konteks & teks panjang (`9router: cx/gpt-5.6-luna`)
4. **`Knowly MiniLM`** (`minilm` / `4`) : Model kecepatan tinggi (`9router: ag/gemini-3.8-flash-low`)

### 6. Konfigurasi CLI
Konfigurasi tersimpan otomatis di `~/.knowly/config.json` dan memprioritaskan environment variable (`KNOWLY_API_KEY`, `OPENAI_API_KEY`, `LLM_API_KEY`):
```bash
# Melihat konfigurasi saat ini
knowly config show

# Mengubah konfigurasi (API Key, Model, Base URL)
knowly config set api_key sk-your-key-here
knowly config set model q-jel
knowly config set base_url http://127.0.0.1:20128/v1
```

### 7. Mode Dokumen RAG (Terhubung ke Backend Knowly)
Jika backend Knowly AI aktif (`http://localhost:8000`), Anda bisa mengelola dan menanyakan dokumen langsung via CLI:
```bash
knowly status                             # Cek koneksi server backend & database
knowly login                              # Masuk ke akun Anda
knowly docs                               # Lihat daftar dokumen yang terunggah
knowly upload modul_kuliah.pdf             # Unggah berkas baru
knowly ask modul_kuliah.pdf "Ringkas bab 3" # Tanya dokumen + kutipan halaman
```

### Daftar Flag Utama
- `-m, --model` : Tentukan model AI (`q-jel`, `gp`, `knowly-2.5`, `minilm`, atau nomor 1-4)
- `--lang` : Tentukan bahasa respons AI (`id` untuk Bahasa Indonesia, `en` untuk English)
- `-f, --file` : Lampirkan berkas lokal sebagai konteks
- `--no-stream` : Nonaktifkan streaming teks (tunggu jawaban selesai utuh)
- `--json` : Keluarkan output dalam format JSON mentah untuk integrasi script
- `--doc` : Arahkan pertanyaan ke dokumen RAG tertentu
- `-v, --version` : Tampilkan versi Knowly CLI
- `-h, --help` : Tampilkan petunjuk lengkap

