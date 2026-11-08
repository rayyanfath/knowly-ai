# Arsitektur Knowly AI (implementasi MVP)

Mengikuti `design.md`. Bagian ini mencatat keputusan implementasi dan **penyimpangan** dari dokumen desain.

## Alur

```
Next.js ──HTTP/JSON (Bearer)──▶ FastAPI (api/) ──▶ services/ ──▶ Repository (Postgres + pgvector)
                                                      │
                                                      ├─ rag/extraction  (PyMuPDF, per halaman)
                                                      ├─ rag/chunking    (per halaman, overlap)
                                                      ├─ rag/embeddings  (sentence-transformers | OpenAI-compatible | hashing)
                                                      └─ rag/answering   (prompt → LLM → sitasi dari metadata)
```

`rag/` dan `services/` tidak mengimpor FastAPI atau driver database; seluruh pipeline dapat diuji dengan test double in-memory (`backend/tests/fakes.py`).

## Keputusan penting

- **Sitasi dibuat dari metadata retrieval, bukan teks model.** Model diberi chunk bertanda `[S1]…[Sn]` dan diminta menandai klaim dengan id tersebut. Backend hanya menerima id yang benar-benar ada, lalu membangun sitasi (dokumen, halaman, kutipan) dari baris chunk. Id karangan dibuang.
- **Jawaban tanpa sitasi valid tidak ditampilkan sebagai fakta dokumen.** Hasilnya sama dengan "informasi tidak cukup". Ini konservatif: jawaban benar yang lupa diberi penanda ikut tertolak.
- **Tanpa jawaban:** (a) tidak ada chunk/di bawah `MIN_RELEVANCE` → LLM tidak dipanggil; (b) model membalas `INSUFFICIENT_EVIDENCE` → pesan tetap dalam bahasa pertanyaan, tanpa sitasi.
- **Chunk tidak melewati batas halaman**, sehingga setiap chunk punya tepat satu nomor halaman yang benar. Konsekuensi: halaman sangat pendek menghasilkan chunk pendek.
- **"Token" chunking = kata (dipisah spasi)** sebagai pendekatan; ukuran dan overlap dapat dikonfigurasi.
- **Isi dokumen diperlakukan sebagai data tidak tepercaya:** dibungkus `<source>`, karakter `<`/`>` di-escape agar tidak bisa menutup blok, nama file di-escape, aturan sistem menyatakan isi dokumen bukan instruksi. Di frontend, markdown dari model tidak boleh memuat gambar atau tautan aktif (mencegah eksfiltrasi lewat URL gambar).
- **Isolasi data:** setiap method repository menerima `user_id` dan memfilternya di SQL (termasuk `document_chunks.user_id` dan join ke `documents`). Resource milik orang lain mengembalikan 404, bukan 403.
- **Logout** menaikkan `users.token_version`; semua token lama langsung tidak valid.
- **Model embedding dicatat per dokumen** (`documents.embedding_model/dim`). Pencarian hanya membandingkan vektor dari model yang sama; chat ditolak jika model aktif berbeda dengan model saat indeks dibuat.
- **Ingestion atomik:** chunk + status `ready` ditulis dalam satu transaksi. Dokumen hanya `ready` jika seluruh proses sukses; kegagalan menjadi `failed` dengan pesan yang aman ditampilkan.

## Penyimpangan dari design.md

| Desain | Implementasi | Alasan |
|---|---|---|
| `chat_sessions` tanpa `document_id` | Ada `document_id` (FK, `ON DELETE CASCADE`) | Sesi dibatasi ke satu dokumen; menghapus dokumen ikut menghapus percakapannya |
| `chat_messages` tanpa urutan eksplisit | Kolom `seq` (identity) | Urutan pesan pasti, tidak bergantung pada timestamp |
| `documents`: field dasar | Tambahan `size_bytes`, `chunk_count`, `error_message`, `embedding_model`, `embedding_dim`, `updated_at` | Dashboard, diagnosis kegagalan, aturan AGENTS.md (catat model embedding) |
| Alembic (implisit) | Runner SQL maju-saja `app.db.migrate` + `migrations/*.sql` | Lebih sederhana; dimensi vektor diisi dari konfigurasi |
| Multi-dokumen Q&A | Tidak ada (satu sesi = satu dokumen) | Di luar MVP (design §15) |
| Streaming jawaban | Tidak ada | Rilis 1.1 |
| Dark mode "tambahan" | Mengikuti preferensi sistem, tanpa toggle | Biaya kecil lewat variabel CSS |
| Object storage | Disk lokal di balik interface `FileStorage` | "jika diperlukan"; dapat diganti tanpa mengubah service |
| shadcn/ui via CLI | Komponen `Button`/`Input` ditulis tangan bergaya shadcn | CLI tidak dapat dijalankan saat penyusunan |

## Alur status dokumen

`uploading` (baris dibuat) → `processing` (file tersimpan, job terjadwal) → `ready` | `failed`.
Dokumen `uploading`/`processing` yang tidak berubah lebih dari `STUCK_DOCUMENT_MINUTES` ditandai `failed` saat start.
