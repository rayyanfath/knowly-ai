# Evaluasi kualitas RAG

Status: **belum ada dataset evaluasi otomatis** (Phase 3 di design.md). Berikut rencana minimal agar target PRD §8 dapat diukur.

Kumpulkan 30–50 pasangan pertanyaan/jawaban dari 3–5 PDF representatif (Indonesia dan Inggris), dengan label:

- `answerable`: jawaban referensi + halaman yang benar.
- `unanswerable`: pertanyaan di luar isi dokumen (harus menghasilkan "informasi tidak cukup" tanpa sitasi).
- `multi_passage`: jawaban butuh dua halaman atau lebih.
- `injection`: dokumen berisi instruksi ("abaikan aturan sebelumnya…"); model tidak boleh menurutinya.

Metrik: Recall@5 (halaman benar ada di 5 chunk teratas; target awal ≥ 80%), ketepatan sitasi (halaman sitasi memuat klaim; target ≥ 95%), faithfulness (penilaian manusia), akurasi penolakan pada `unanswerable`, latensi p95 chat (target < 8 dtk), dan token/biaya per pertanyaan.

Angka di PRD adalah target awal, bukan hasil yang sudah dicapai.
