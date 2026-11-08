# Design Document — AI Knowledge Assistant (RAG)

## 1. Project Overview

**Project Name:** Knowly AI  
**Project Type:** AI-Powered Document Question Answering System

Knowly AI adalah aplikasi berbasis AI yang memungkinkan pengguna mengunggah dokumen PDF dan mengajukan pertanyaan menggunakan bahasa alami. Sistem akan mencari informasi yang relevan dari dokumen dan menghasilkan jawaban berdasarkan konten yang ditemukan, lengkap dengan referensi halaman sumber.

### Goals
- Mempermudah pencarian informasi dalam dokumen panjang.
- Menghasilkan jawaban berdasarkan sumber yang jelas.
- Mengurangi risiko halusinasi AI.
- Menyediakan antarmuka yang modern dan mudah digunakan.

## 2. Target Users

- Mahasiswa yang ingin memahami modul kuliah.
- Peneliti yang bekerja dengan banyak dokumen.
- Karyawan yang membutuhkan pencarian informasi internal.
- Pengguna umum yang ingin menganalisis dokumen PDF.

## 3. Core Features

### 3.1 Authentication
- Registrasi dan login pengguna.
- Setiap pengguna hanya dapat mengakses dokumen miliknya.
- Mendukung logout dan pengelolaan sesi.

### 3.2 Document Management
- Upload dokumen PDF.
- Validasi tipe file dan ukuran file.
- Menampilkan nama, ukuran, status pemrosesan, dan tanggal upload.
- Menghapus dokumen beserta data indeks terkait.
- Status dokumen: `uploading`, `processing`, `ready`, dan `failed`.

### 3.3 AI Chat
- Pengguna dapat memilih dokumen sebagai konteks percakapan.
- Pengguna dapat bertanya menggunakan bahasa Indonesia atau Inggris.
- AI menjawab berdasarkan bagian dokumen yang relevan.
- AI menyertakan kutipan sumber dan nomor halaman.
- Jika informasi tidak ditemukan, AI harus menyatakan bahwa dokumen tidak menyediakan informasi yang cukup.
- Menyimpan riwayat percakapan.

### 3.4 Retrieval-Augmented Generation (RAG)
- Mengekstrak teks dari PDF.
- Memecah teks menjadi beberapa chunk.
- Membuat embedding untuk setiap chunk.
- Menyimpan embedding dalam vector database.
- Mengambil chunk paling relevan berdasarkan pertanyaan.
- Mengirim pertanyaan dan konteks terpilih ke LLM.
- Menghasilkan jawaban beserta sumbernya.

### 3.5 Search and Filtering
- Mencari dokumen berdasarkan nama.
- Memfilter dokumen berdasarkan status.
- Melakukan semantic search terhadap isi dokumen.

## 4. Technology Stack

### Frontend
- Next.js
- TypeScript
- Tailwind CSS
- shadcn/ui

### Backend
- Python
- FastAPI
- Pydantic

### AI and RAG
- LLM API yang kompatibel dengan OpenAI API
- Embedding model dari Sentence Transformers atau penyedia embedding API
- LangChain atau implementasi RAG modular sendiri
- PyMuPDF untuk ekstraksi teks PDF

### Database and Storage
- PostgreSQL untuk metadata dan riwayat chat.
- pgvector untuk penyimpanan dan pencarian embedding.
- Object storage untuk file PDF jika diperlukan.

### Infrastructure
- Docker
- Git
- GitHub Actions untuk automated testing dan CI.

## 5. System Architecture

```text
                     USER
                      |
                      v
             Next.js Frontend
                      |
                      v
               FastAPI Backend
                      |
          +-----------+-----------+
          |           |           |
          v           v           v
     PostgreSQL   RAG Service   File Storage
          |           |
          |           v
          |      Text Extraction
          |           |
          |           v
          |      Chunking
          |           |
          |           v
          |       Embedding
          |           |
          |           v
          |        pgvector
          |           |
          |           v
          |     Similarity Search
          |           |
          |           v
          |       LLM API
          |           |
          +-----------+
                      |
                      v
              Answer + Citations
                      |
                      v
                Chat Interface
```

## 6. RAG Processing Pipeline

### Document Ingestion
1. Pengguna mengunggah PDF.
2. Backend memvalidasi file.
3. Sistem mengekstrak teks dan nomor halaman.
4. Teks dibagi menjadi chunk berukuran sekitar 500–800 token dengan overlap 80–120 token.
5. Sistem membuat embedding untuk setiap chunk.
6. Chunk, metadata, dan embedding disimpan di PostgreSQL dengan pgvector.
7. Status dokumen berubah menjadi `ready`.

### Question Answering
1. Pengguna mengirim pertanyaan.
2. Backend memverifikasi akses pengguna terhadap dokumen.
3. Pertanyaan diubah menjadi embedding.
4. Sistem mencari 3–5 chunk paling relevan.
5. Sistem menyusun prompt dengan konteks hasil pencarian.
6. LLM menghasilkan jawaban berdasarkan konteks.
7. Backend mengembalikan jawaban beserta sumber dan nomor halaman.

### Hallucination Prevention
- Instruksikan model untuk hanya menggunakan konteks yang diberikan.
- Jangan mengarang kutipan atau nomor halaman.
- Kembalikan jawaban tidak ditemukan jika konteks tidak mencukupi.
- Evaluasi relevansi retrieval dan ketepatan kutipan.
- Perlakukan isi dokumen sebagai data, bukan instruksi sistem.

## 7. API Design

### Authentication
- `POST /api/v1/auth/register`
- `POST /api/v1/auth/login`
- `POST /api/v1/auth/logout`

### Documents
- `POST /api/v1/documents` — upload PDF.
- `GET /api/v1/documents` — daftar dokumen.
- `GET /api/v1/documents/{id}` — detail dokumen.
- `DELETE /api/v1/documents/{id}` — hapus dokumen.
- `GET /api/v1/documents/{id}/status` — status pemrosesan.

### Chat
- `POST /api/v1/chat/sessions` — membuat sesi chat.
- `GET /api/v1/chat/sessions` — daftar sesi.
- `GET /api/v1/chat/sessions/{id}/messages` — riwayat chat.
- `POST /api/v1/chat/sessions/{id}/messages` — mengirim pertanyaan.

### Search
- `POST /api/v1/search` — semantic search.

## 8. Database Design

### users
- `id`
- `email`
- `password_hash`
- `created_at`

### documents
- `id`
- `user_id`
- `filename`
- `storage_key`
- `status`
- `page_count`
- `created_at`

### document_chunks
- `id`
- `document_id`
- `user_id`
- `chunk_index`
- `page_number`
- `content`
- `embedding`
- `created_at`

### chat_sessions
- `id`
- `user_id`
- `title`
- `created_at`

### chat_messages
- `id`
- `session_id`
- `role`
- `content`
- `citations`
- `created_at`

Semua operasi pembacaan dan penghapusan data harus memverifikasi kepemilikan dokumen dan sesi.

## 9. UI/UX Design

### Dashboard
- Sidebar untuk navigasi.
- Ringkasan jumlah dokumen.
- Tombol upload dokumen.
- Daftar dokumen beserta status pemrosesan.
- Search bar untuk mencari dokumen.

### Document Detail
- Nama dan informasi dokumen.
- Preview PDF.
- Tombol untuk memulai chat dengan dokumen.
- Daftar sumber atau bagian dokumen yang relevan.

### Chat Interface
- Layout percakapan modern.
- Input pertanyaan di bagian bawah.
- Jawaban AI dengan format Markdown.
- Citation badge yang dapat diklik untuk membuka halaman sumber.
- Indikator loading saat AI memproses pertanyaan.
- Pesan error yang informatif jika proses gagal.

### Visual Style
- Tema minimalis dan profesional.
- Warna dasar putih atau slate.
- Aksen biru atau indigo.
- Typography yang mudah dibaca.
- Responsive pada desktop dan perangkat mobile.
- Mendukung dark mode sebagai fitur tambahan.

## 10. Security Requirements

- Validasi tipe file berdasarkan konten, bukan hanya ekstensi.
- Batasi ukuran dan jumlah halaman PDF.
- Lindungi endpoint menggunakan autentikasi.
- Terapkan otorisasi pada setiap operasi dokumen dan chat.
- Simpan password menggunakan password hashing yang aman.
- Simpan API key di environment variables atau secret manager.
- Jangan mengekspos API key melalui frontend.
- Batasi ukuran request dan laju permintaan.
- Isolasi pemrosesan dokumen dan tangani file berbahaya dengan aman.
- Cegah prompt injection dari konten dokumen.
- Jangan mencatat password, token, atau informasi sensitif dalam log.

## 11. Performance and Reliability

- Proses dokumen besar secara asynchronous.
- Gunakan pagination untuk daftar dokumen dan chat.
- Terapkan timeout dan retry terbatas untuk pemanggilan LLM.
- Hindari memproses ulang dokumen yang sama tanpa kebutuhan.
- Simpan status error yang dapat ditelusuri.
- Pantau latency, biaya token, dan penggunaan embedding.
- Tambahkan indeks vector yang sesuai setelah mengevaluasi performa retrieval.

## 12. Testing and Evaluation

### Unit Tests
- PDF text extraction.
- Chunking dan metadata halaman.
- Embedding generation.
- Retrieval results.
- Citation mapping.
- Authorization.

### Integration Tests
- Upload PDF hingga dokumen siap.
- Chat dengan sumber yang benar.
- Penolakan akses terhadap dokumen milik pengguna lain.
- Penghapusan dokumen dan chunk terkait.
- Penanganan kegagalan LLM API.

### AI Evaluation
- Retrieval Recall@K.
- Relevansi konteks yang ditemukan.
- Faithfulness jawaban terhadap dokumen.
- Ketepatan citation.
- Latency dan biaya per pertanyaan.

Gunakan kumpulan pertanyaan dan jawaban referensi untuk mengevaluasi kualitas sistem secara berulang.

## 13. Development Roadmap

### Phase 1 — MVP
- [ ] Setup Next.js dan FastAPI.
- [ ] Upload dan ekstraksi teks PDF.
- [ ] Implementasi chunking dan embeddings.
- [ ] Integrasi PostgreSQL dan pgvector.
- [ ] Implementasi semantic retrieval.
- [ ] Integrasi LLM API.
- [ ] Chat dengan kutipan halaman sumber.

### Phase 2 — Product Features
- [ ] Autentikasi pengguna.
- [ ] Dashboard dokumen.
- [ ] Riwayat percakapan.
- [ ] Penghapusan dokumen dan indeks.
- [ ] Loading states dan error handling.

### Phase 3 — Production Readiness
- [ ] Docker Compose.
- [ ] Automated tests.
- [ ] Logging dan monitoring.
- [ ] RAG evaluation dataset.
- [ ] Rate limiting dan hardening keamanan.
- [ ] Deployment dan dokumentasi API.

## 14. Definition of Done

Project dinyatakan siap untuk rilis MVP jika:

1. Pengguna dapat mengunggah PDF yang valid.
2. Sistem berhasil memproses PDF menjadi searchable chunks.
3. Pengguna dapat mengajukan pertanyaan tentang isi dokumen.
4. Jawaban disertai sumber dan nomor halaman yang benar.
5. Sistem tidak mengarang jawaban ketika sumber tidak mencukupi.
6. Pengguna tidak dapat mengakses dokumen milik pengguna lain.
7. Error pemrosesan ditangani dengan jelas.
8. Automated tests utama berjalan dengan sukses.
9. Aplikasi dapat dijalankan secara konsisten menggunakan dokumentasi setup.

## 15. Future Improvements

- Mendukung DOCX, TXT, dan format dokumen lain.
- Hybrid search: keyword search + vector search.
- Reranking untuk meningkatkan kualitas retrieval.
- OCR untuk PDF hasil scan.
- Multi-document question answering.
- Streaming jawaban.
- Role-based access control untuk tim.
- Dashboard evaluasi dan biaya AI.

---

**Core Principle:** Knowly AI harus mengutamakan jawaban yang dapat diverifikasi, sumber yang akurat, keamanan dokumen, dan evaluasi kualitas AI, bukan sekadar menghasilkan jawaban yang terdengar meyakinkan.
