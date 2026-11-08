# PRD — Knowly AI
## Product Requirements Document

**Product Name:** Knowly AI  
**Version:** 1.0.0  
**Status:** Draft  
**Product Type:** AI-Powered Document Question Answering Platform

---

## 1. Product Overview

Knowly AI adalah aplikasi AI yang memungkinkan pengguna mengunggah dokumen PDF dan berinteraksi dengan isinya melalui percakapan berbasis bahasa alami.

Dengan memanfaatkan Retrieval-Augmented Generation (RAG), aplikasi mengambil informasi yang relevan dari dokumen sebelum menghasilkan jawaban menggunakan Large Language Model (LLM).

Setiap jawaban harus dilengkapi referensi sumber yang dapat diverifikasi agar pengguna dapat memahami asal informasi yang diberikan.

### 1.1 Problem Statement

Pengguna sering menghadapi kesulitan ketika harus:
- Membaca dokumen panjang untuk menemukan informasi tertentu.
- Mencari informasi spesifik dari banyak dokumen.
- Memahami materi akademik yang kompleks.
- Memverifikasi kebenaran jawaban AI.
- Mengingat lokasi informasi dalam dokumen.

Solusi yang dibutuhkan adalah asisten dokumen yang cepat, akurat, transparan, dan mudah digunakan.

### 1.2 Product Vision

Menjadi asisten pengetahuan berbasis AI yang membantu pengguna memahami dan menemukan informasi dari dokumen secara efisien, dengan jawaban yang memiliki sumber jelas.

### 1.3 Product Goals

1. Mempercepat pencarian informasi dari dokumen.
2. Menghasilkan jawaban berdasarkan konten dokumen yang dipilih.
3. Menampilkan sumber dan nomor halaman yang akurat.
4. Mengurangi jawaban yang tidak didukung bukti.
5. Menyediakan pengalaman pengguna yang sederhana dan responsif.

---

## 2. Target Audience

### Primary Users

**Mahasiswa**
- Membaca modul kuliah, jurnal, dan materi pembelajaran.
- Membuat ringkasan dan mencari penjelasan konsep.
- Mempersiapkan ujian berdasarkan materi yang diunggah.

### Secondary Users

**Peneliti dan akademisi**
- Menemukan informasi dari jurnal dan makalah.
- Membandingkan informasi dari dokumen yang tersedia.

**Profesional dan pekerja**
- Mencari informasi dari laporan, dokumentasi, dan panduan kerja.

### User Personas

**Persona A — Student**
- Membutuhkan jawaban cepat dari modul PDF.
- Mengutamakan kemudahan penggunaan.
- Menginginkan referensi halaman agar bisa memeriksa jawaban.

**Persona B — Researcher**
- Menggunakan banyak dokumen.
- Membutuhkan hasil pencarian yang relevan.
- Mengutamakan akurasi dan keterlacakan sumber.

---

## 3. Product Scope

### 3.1 MVP Scope

Versi pertama wajib mencakup:

- Upload dokumen PDF.
- Validasi dan pemrosesan dokumen.
- Ekstraksi teks dan nomor halaman.
- Chunking dan embedding.
- Semantic retrieval menggunakan vector database.
- Chat berbasis RAG.
- Jawaban dengan citation.
- Penanganan pertanyaan yang tidak memiliki jawaban di dokumen.
- Dashboard daftar dokumen.
- Penghapusan dokumen.
- Loading, error states, dan status pemrosesan.
- Pengujian fungsional dasar.

### 3.2 Out of Scope for MVP

Fitur berikut tidak wajib pada rilis pertama:

- OCR untuk PDF hasil scan.
- Kolaborasi real-time.
- Integrasi WhatsApp atau Telegram.
- Voice assistant.
- Fine-tuning model.
- Sistem pembayaran dan subscription.
- Mobile application native.
- Enterprise SSO.
- Multi-agent orchestration.

---

## 4. Functional Requirements

### FR-01: Document Upload

**Description:** Pengguna dapat mengunggah dokumen PDF ke dalam sistem.

Requirements:
- Sistem menerima PDF yang valid.
- Sistem menolak format yang tidak didukung.
- Sistem memvalidasi ukuran file dan batas pemrosesan.
- Sistem menampilkan progres atau status pemrosesan.
- Sistem mencegah file yang gagal diproses dianggap siap digunakan.

Acceptance Criteria:
- PDF valid dapat diunggah.
- File invalid menghasilkan pesan error yang jelas.
- Dokumen baru hanya dapat digunakan untuk chat setelah status `ready`.
- Kegagalan pemrosesan dapat diketahui pengguna.

Priority: P0 — Must Have.

### FR-02: Document Processing

**Description:** Sistem mengubah isi PDF menjadi data yang dapat dicari.

Requirements:
- Ekstraksi teks mempertahankan informasi halaman.
- Teks dibagi menjadi chunk.
- Setiap chunk memiliki metadata dokumen dan nomor halaman.
- Sistem menghasilkan embedding.
- Chunk dan embedding disimpan dalam database.
- Sistem mencatat status dan kesalahan pemrosesan.

Acceptance Criteria:
- Dokumen yang berhasil diproses memiliki chunk yang dapat dicari.
- Nomor halaman tersedia untuk mendukung citation.
- Dokumen kosong atau tidak dapat dibaca ditangani dengan benar.

Priority: P0 — Must Have.

### FR-03: Document Dashboard

**Description:** Pengguna dapat mengelola dokumen yang diunggah.

Requirements:
- Menampilkan daftar dokumen.
- Menampilkan nama, tanggal upload, dan status.
- Mendukung pencarian berdasarkan nama dokumen.
- Menyediakan tindakan untuk membuka atau menghapus dokumen.

Acceptance Criteria:
- Daftar dokumen menampilkan status terkini.
- Dokumen yang dihapus tidak lagi muncul di dashboard.
- Dokumen pengguna lain tidak dapat dilihat.

Priority: P0 — Must Have.

### FR-04: AI Chat

**Description:** Pengguna dapat bertanya tentang isi dokumen.

Requirements:
- Input pertanyaan menggunakan bahasa alami.
- Pertanyaan dikirim ke backend untuk diproses.
- Sistem mengambil konteks relevan dari dokumen.
- LLM menghasilkan jawaban berdasarkan konteks tersebut.
- Percakapan menampilkan loading dan error states.
- Riwayat pesan tersedia dalam sesi chat.

Acceptance Criteria:
- Pertanyaan yang jawabannya terdapat di dokumen memperoleh jawaban yang relevan.
- Jawaban tidak disajikan sebagai fakta dokumen jika konteks tidak mendukungnya.
- Kegagalan API tidak menyebabkan aplikasi crash.

Priority: P0 — Must Have.

### FR-05: Source Citations

**Description:** Jawaban AI menyertakan sumber dari dokumen.

Requirements:
- Citation menyertakan nama dokumen dan nomor halaman.
- Setiap citation terhubung dengan chunk sumber yang benar.
- Pengguna dapat membuka atau melihat sumber yang dikutip.
- Citation harus berasal dari konteks retrieval yang benar-benar digunakan.

Acceptance Criteria:
- Nomor halaman sesuai dengan halaman PDF asli.
- Citation tidak dibuat berdasarkan tebakan model.
- Jawaban tanpa sumber yang valid tidak menampilkan citation palsu.

Priority: P0 — Must Have.

### FR-06: No-Answer Handling

**Description:** Sistem menangani pertanyaan yang tidak bisa dijawab berdasarkan dokumen.

Requirements:
- Sistem mengidentifikasi konteks yang tidak relevan atau tidak mencukupi.
- AI menjelaskan keterbatasan informasi.
- Sistem tidak mengarang sumber atau fakta.
- Pengguna dapat memperbaiki atau mengajukan pertanyaan lain.

Acceptance Criteria:
- Pertanyaan di luar cakupan dokumen dapat menghasilkan respons bahwa informasi tidak ditemukan.
- Sistem tidak dipaksa menjawab jika bukti tidak memadai.

Priority: P0 — Must Have.

### FR-07: Authentication and Authorization

**Description:** Sistem melindungi data setiap pengguna.

Requirements:
- Pengguna dapat membuat akun dan login.
- Endpoint privat memerlukan autentikasi.
- Akses dokumen, chat, dan chunk harus diverifikasi berdasarkan kepemilikan.
- Password disimpan menggunakan hashing yang aman.
- Secret dan API key tidak boleh dikirim ke frontend.

Acceptance Criteria:
- Pengguna yang belum terautentikasi tidak dapat mengakses resource privat.
- Pengguna A tidak dapat membaca dokumen pengguna B dengan mengganti ID resource.
- Penghapusan dan akses chat mengikuti aturan kepemilikan yang sama.

Priority: P0 untuk deployment multi-user. Untuk prototipe lokal, autentikasi dapat ditunda dengan tetap menjaga isolasi data.

### FR-08: Chat History

**Description:** Pengguna dapat melihat percakapan sebelumnya.

Requirements:
- Setiap sesi memiliki identitas unik.
- Pesan memiliki role, konten, dan waktu pembuatan.
- Citation disimpan bersama jawaban yang relevan.
- Pengguna hanya dapat mengakses sesi miliknya.

Acceptance Criteria:
- Pesan ditampilkan dalam urutan yang benar.
- Riwayat tetap tersedia setelah halaman dimuat ulang.
- Sesi milik pengguna lain tidak dapat diakses.

Priority: P1 — Should Have.

---

## 5. Non-Functional Requirements

### Performance
- Target respons chat: p95 di bawah 8 detik untuk dokumen yang sudah diproses, pada kondisi pengujian yang ditetapkan.
- Pencarian retrieval menargetkan waktu di bawah 1 detik pada dataset MVP yang telah ditentukan.
- Target performa harus diukur terpisah dari waktu pemrosesan upload dan pembuatan embedding.

### Reliability
- Kesalahan LLM API ditangani secara terkontrol.
- Retry dilakukan secara terbatas untuk error sementara.
- Status dokumen tetap konsisten setelah kegagalan.
- Operasi upload dan penghapusan tidak meninggalkan data yatim yang tidak terkendali.

### Security
- Validasi file upload.
- Autentikasi dan otorisasi endpoint privat.
- Isolasi data antar pengguna.
- Secret disimpan melalui environment variables atau secret manager.
- Rate limiting pada endpoint yang berpotensi mahal.
- Proteksi terhadap prompt injection dari konten dokumen.

### Usability
- UI dapat digunakan tanpa pengetahuan teknis.
- Pesan error menggunakan bahasa yang mudah dipahami.
- Status pemrosesan terlihat jelas.
- Citation mudah dibaca dan diverifikasi.
- Layout mendukung desktop dan mobile.

### Maintainability
- Backend menggunakan struktur modular.
- API memiliki dokumentasi.
- Fungsi utama dilengkapi automated tests.
- Log tidak memuat kredensial atau data sensitif yang tidak diperlukan.

---

## 6. User Stories

### Epic A — Document Management

**US-01:** Sebagai pengguna, saya ingin mengunggah PDF agar AI dapat memahami isi dokumen saya.

**US-02:** Sebagai pengguna, saya ingin melihat status pemrosesan agar mengetahui kapan dokumen siap digunakan.

**US-03:** Sebagai pengguna, saya ingin menghapus dokumen agar dapat mengelola data saya.

### Epic B — AI Question Answering

**US-04:** Sebagai pengguna, saya ingin bertanya tentang dokumen agar tidak perlu membaca seluruh isinya secara manual.

**US-05:** Sebagai pengguna, saya ingin memperoleh sumber dan nomor halaman agar dapat memverifikasi jawaban.

**US-06:** Sebagai pengguna, saya ingin diberi tahu ketika informasi tidak ditemukan agar tidak menerima jawaban yang menyesatkan.

### Epic C — Conversation

**US-07:** Sebagai pengguna, saya ingin melihat riwayat chat agar dapat melanjutkan pekerjaan sebelumnya.

**US-08:** Sebagai pengguna, saya ingin mengajukan pertanyaan lanjutan agar dapat memahami suatu topik secara mendalam.

---

## 7. User Journey

### Primary Journey

1. Pengguna membuka aplikasi.
2. Pengguna masuk ke dashboard.
3. Pengguna mengunggah file PDF.
4. Sistem memvalidasi dan memproses dokumen.
5. Sistem menampilkan status `ready`.
6. Pengguna membuka dokumen dan memulai percakapan.
7. Pengguna memasukkan pertanyaan.
8. Sistem melakukan retrieval terhadap chunk yang relevan.
9. LLM menghasilkan jawaban berdasarkan konteks.
10. Pengguna membaca jawaban dan membuka citation.
11. Pengguna mengajukan pertanyaan lanjutan atau mengakhiri sesi.

### Error Journey

Jika pemrosesan dokumen gagal:
1. Sistem menetapkan status `failed`.
2. Sistem menampilkan pesan yang informatif.
3. Pengguna dapat menghapus dokumen atau mencoba mengunggah ulang.

Jika konteks tidak mencukupi:
1. Sistem mendeteksi tidak adanya bukti yang memadai.
2. Sistem menyampaikan bahwa informasi tidak ditemukan.
3. Pengguna dapat mengubah pertanyaan atau memilih dokumen lain.

---

## 8. Success Metrics

### Product Metrics
- Document processing success rate minimal 95% untuk PDF valid dalam dataset pengujian.
- Persentase pertanyaan yang menerima citation valid minimal 95% pada dataset evaluasi yang membutuhkan citation.
- Tingkat keberhasilan tugas utama pengguna minimal 90% pada pengujian usability awal.

### AI Quality Metrics
- Retrieval Recall@5 minimal 80% pada dataset pertanyaan berlabel.
- Faithfulness jawaban dievaluasi menggunakan penilaian manusia dan metrik otomatis yang sesuai.
- Citation correctness diukur berdasarkan kecocokan klaim dengan sumber halaman.
- Pertanyaan tanpa jawaban dievaluasi untuk memastikan sistem tidak menghasilkan klaim tanpa dukungan.

### Engineering Metrics
- Tidak ada akses lintas pengguna pada pengujian otorisasi.
- Automated tests utama lulus sebelum release.
- Latency dan biaya per pertanyaan dicatat.
- Tingkat error backend dan kegagalan pemrosesan dapat dipantau.

**Catatan:** Angka di atas merupakan target awal, bukan hasil yang sudah dicapai. Target harus divalidasi dan disesuaikan berdasarkan dataset, model, serta lingkungan deployment.

---

## 9. Dependencies

- LLM API atau model lokal.
- Embedding model.
- PostgreSQL dan pgvector.
- PDF text extraction library.
- Object storage jika file disimpan di layanan terpisah.
- Frontend dan backend hosting untuk deployment publik.

### Environment Variables

Contoh variabel konfigurasi:

- `DATABASE_URL`
- `LLM_API_KEY`
- `LLM_MODEL`
- `EMBEDDING_MODEL`
- `STORAGE_ENDPOINT` jika menggunakan object storage.

Jangan menyimpan nilai secret asli dalam repository atau dokumentasi.

---

## 10. Risks and Mitigations

| Risk | Mitigation |
|---|---|
| Jawaban AI tidak akurat | Retrieval berkualitas, citation, dan evaluasi |
| Halusinasi sumber | Citation dibuat dari metadata retrieval, bukan teks bebas model |
| Prompt injection dari PDF | Perlakukan isi dokumen sebagai data tidak tepercaya |
| PDF gagal diekstrak | Validasi hasil ekstraksi dan tampilkan error |
| Biaya API tinggi | Batas token, caching selektif, dan monitoring biaya |
| Respons lambat | Optimasi retrieval dan pembatasan konteks |
| Kebocoran dokumen | Authorization pada setiap akses dan pengujian isolasi |
| Data yatim setelah penghapusan | Transaksi, cleanup, dan proses rekonsiliasi |

---

## 11. Release Plan

### Release 1.0 — MVP
- PDF upload dan processing.
- RAG pipeline.
- Chat dengan citation.
- Penanganan no-answer.
- Dashboard dokumen.
- Testing dan dokumentasi setup.

### Release 1.1 — User Experience
- Riwayat chat yang lebih lengkap.
- Pencarian dan filter dokumen.
- Streaming jawaban.
- Tampilan sumber yang lebih baik.

### Release 1.2 — Retrieval Improvements
- Hybrid search.
- Reranking.
- Dataset evaluasi yang lebih luas.
- OCR untuk dokumen hasil scan.

### Release 2.0 — Advanced Features
- Tanya jawab lintas dokumen.
- Workspace dan kolaborasi.
- Analitik penggunaan.
- Kontrol akses berbasis peran.

---

## 12. Definition of Done

MVP dianggap selesai jika:

- [ ] Pengguna dapat mengunggah PDF valid.
- [ ] Sistem memproses teks, chunk, embedding, dan metadata halaman.
- [ ] Pengguna dapat mengajukan pertanyaan tentang dokumen.
- [ ] Jawaban didasarkan pada hasil retrieval yang relevan.
- [ ] Citation mengarah ke sumber dan halaman yang benar.
- [ ] Sistem menangani pertanyaan yang tidak memiliki bukti memadai.
- [ ] Akses antar pengguna telah diuji jika autentikasi multi-user diaktifkan.
- [ ] Error handling dan logging berfungsi.
- [ ] Automated tests utama lulus.
- [ ] Aplikasi dapat dijalankan mengikuti README.

---

## 13. Final Product Principle

Knowly AI harus mengutamakan **akurasi, keterlacakan sumber, keamanan data, dan pengalaman pengguna**.

Keberhasilan produk tidak hanya ditentukan oleh kemampuan AI menghasilkan jawaban, tetapi juga oleh kemampuannya menunjukkan bukti yang mendukung jawaban tersebut dan mengakui ketika informasi yang tersedia tidak mencukupi.
