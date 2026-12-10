"use client";

import {
  Activity,
  ArrowLeft,
  Check,
  Copy,
  ExternalLink,
  FileText,
  Key,
  Layers,
  MessageSquare,
  Search,
  Terminal,
  Trash2,
  Zap,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { LanguageSwitcher } from "@/components/language-switcher";
import { Footer } from "@/components/footer";
import { AsciiLogoShowcase } from "@/components/ascii-logo-showcase";

export default function ApiDocsPage() {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const copyCode = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const PROD_API_BASE =
    process.env.NEXT_PUBLIC_API_URL || "https://knowly-ai-backend-production-37023c2f.up.railway.app/api/v1";
  const SWAGGER_DOCS_URL = PROD_API_BASE.replace(/\/api\/v1\/?$/, "") + "/docs";

  return (
    <div className="min-h-screen bg-[#fafbfc] text-zinc-900 pb-20">
      {/* Top Header */}
      <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between border-b border-[#eaecf0] bg-white/95 px-6 backdrop-blur-md">
        <div className="flex items-center gap-4">
          <Link
            href="/"
            className="flex items-center gap-2.5 transition-opacity hover:opacity-85"
            title="Kembali ke Beranda"
          >
            <img
              src="/knowly-emblem-transparent.png"
              alt="Knowly AI"
              className="h-8 w-8 object-contain drop-shadow"
            />
            <span className="font-extrabold text-base tracking-tight text-zinc-950">
              Knowly AI{" "}
              <span className="text-xs font-semibold text-zinc-400 font-mono">
                API Docs v1
              </span>
            </span>
          </Link>
        </div>

        <div className="flex items-center gap-3">
          <LanguageSwitcher />
          <Link
            href="/"
            className="flex items-center gap-1.5 rounded-lg border border-[#eaecf0] bg-white px-3.5 py-1.5 text-xs font-semibold text-zinc-700 shadow-2xs hover:bg-zinc-50 hover:text-black transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Kembali</span>
          </Link>
        </div>
      </header>

      {/* Main Content Layout */}
      <main className="mx-auto max-w-5xl px-6 py-10 sm:px-10 space-y-10">
        {/* Intro Hero */}
        <section className="space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full border border-purple-200 bg-purple-50 px-3 py-1 text-xs font-bold text-purple-800">
            <Zap className="h-3.5 w-3.5 text-purple-600" />
            <span>Knowly AI REST API Reference v1.0</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-zinc-950">
            Dokumentasi Resmi API Knowly AI
          </h1>
          <p className="max-w-3xl text-sm sm:text-base text-zinc-600 leading-relaxed font-normal">
            API Knowly AI dirancang untuk mempermudah integrasi sistem dokumen cerdas berbasis RAG (Retrieval-Augmented Generation).
            Mendukung pengunggahan berkas PDF lokal maupun URL Google Drive, pemotongan teks (*chunking*), indexing vector pgvector, pencarian semantik berkecepatan tinggi, serta tanya jawab cerdas dengan sitasi nomor halaman yang dapat diverifikasi secara presisi.
          </p>

          {/* Base URL Box & Swagger Banner */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
            <div className="flex flex-col justify-between rounded-xl border border-[#eaecf0] bg-white p-4 shadow-xs">
              <span className="text-xs font-semibold text-zinc-500">Base API URL:</span>
              <div className="flex items-center justify-between gap-2 mt-2 rounded-lg bg-zinc-100 px-3 py-2 font-mono text-xs text-zinc-900">
                <code className="truncate">{PROD_API_BASE}</code>
                <button
                  onClick={() => copyCode("base-url", PROD_API_BASE)}
                  className="rounded p-1 hover:bg-zinc-200 text-zinc-600"
                  title="Salin Base URL"
                >
                  {copiedId === "base-url" ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
            </div>

            <div className="flex flex-col justify-between rounded-xl border border-purple-200 bg-gradient-to-br from-purple-50 to-indigo-50/50 p-4 shadow-xs">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-purple-700">OpenAPI 3.1 Interactive</span>
                <p className="text-xs text-zinc-600 mt-1">Uji coba seluruh endpoint secara langsung lewat antarmuka Swagger FastAPI.</p>
              </div>
              <a
                href={SWAGGER_DOCS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex items-center justify-center gap-1.5 rounded-lg bg-purple-600 px-3 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-purple-700 transition-colors w-fit"
              >
                <span>Buka Swagger UI Live</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </section>

        {/* Section 1: Authentication */}
        <section className="space-y-6 rounded-2xl border border-[#eaecf0] bg-white p-6 sm:p-8 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-700 border border-amber-200">
              <Key className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold tracking-tight text-zinc-950">1. Autentikasi, API Keys & Akun</h2>
              <p className="text-xs text-zinc-500">Mendukung API Key permanen (server-to-server) dan Bearer JWT Token.</p>
            </div>
          </div>

          <p className="text-xs sm:text-sm text-zinc-600 leading-relaxed">
            Untuk integrasi server-to-server (seperti backend aplikasi eksternal), sangat disarankan menggunakan{" "}
            <code className="bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded text-amber-900 font-mono font-semibold">X-API-Key: knw_live_...</code>{" "}
            (atau <code className="bg-zinc-100 px-1.5 py-0.5 rounded text-zinc-800 font-mono">Authorization: Bearer knw_live_...</code>).
            Untuk sesi browser interaktif, gunakan <code className="bg-zinc-100 px-1.5 py-0.5 rounded text-zinc-800 font-mono">Authorization: Bearer &lt;access_token&gt;</code>.
          </p>

          <div className="space-y-4">
            {/* API Keys Management Endpoints */}
            <div className="space-y-2 rounded-xl border border-amber-200/80 bg-amber-50/30 p-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800 font-mono">POST</span>
                <code className="text-xs font-bold text-zinc-900 font-mono">/api-keys</code>
                <span className="rounded bg-blue-100 px-2 py-0.5 text-[10px] font-bold text-blue-800 font-mono">GET</span>
                <code className="text-xs font-bold text-zinc-900 font-mono">/api-keys</code>
                <span className="rounded bg-red-100 px-2 py-0.5 text-[10px] font-bold text-red-800 font-mono">DELETE</span>
                <code className="text-xs font-bold text-zinc-900 font-mono">/api-keys/&#123;id&#125;</code>
                <span className="text-xs text-amber-800 font-semibold ml-auto">Direkomendasikan untuk Integrasi</span>
              </div>
              <p className="text-xs text-zinc-600 leading-relaxed">
                Buat, lihat, dan cabut API key (<code className="font-mono">knw_live_...</code>) dari menu <strong>Profil → Developer API Keys</strong> atau menggunakan JWT sesi login. API key disimpan sebagai hash SHA-256 dan hanya ditampilkan penuh satu kali saat dibuat.
              </p>
              <div className="relative rounded-lg bg-zinc-950 p-3 font-mono text-xs text-zinc-200">
                <button
                  onClick={() =>
                    copyCode(
                      "curl-apikey",
                      `curl -X GET "${PROD_API_BASE}/documents" \\\n  -H "X-API-Key: knw_live_YOUR_API_KEY"`
                    )
                  }
                  className="absolute right-3 top-3 rounded bg-zinc-800 p-1.5 text-zinc-300 hover:text-white"
                  title="Salin cURL"
                >
                  {copiedId === "curl-apikey" ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                </button>
                <pre className="overflow-x-auto">{`curl -X GET "${PROD_API_BASE}/documents" \\
  -H "X-API-Key: knw_live_YOUR_API_KEY"`}</pre>
              </div>
            </div>
            {/* Login Endpoint */}
            <div className="space-y-2 rounded-xl border border-zinc-100 bg-[#fbfcfd] p-4">
              <div className="flex items-center gap-2">
                <span className="rounded bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800 font-mono">POST</span>
                <code className="text-xs font-bold text-zinc-900 font-mono">/auth/login</code>
                <span className="text-xs text-zinc-500 ml-auto">Mendapatkan Access Token</span>
              </div>
              <div className="relative rounded-lg bg-zinc-950 p-3 font-mono text-xs text-zinc-200">
                <button
                  onClick={() =>
                    copyCode(
                      "curl-login",
                      `curl -X POST "${PROD_API_BASE}/auth/login" \\\n  -H "Content-Type: application/json" \\\n  -d '{"email": "user@example.com", "password": "securepassword123"}'`
                    )
                  }
                  className="absolute right-3 top-3 rounded bg-zinc-800 p-1.5 text-zinc-300 hover:text-white"
                  title="Salin cURL"
                >
                  {copiedId === "curl-login" ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                </button>
                <pre className="overflow-x-auto">{`curl -X POST "${PROD_API_BASE}/auth/login" \\
  -H "Content-Type: application/json" \\
  -d '{"email": "user@example.com", "password": "securepassword123"}'`}</pre>
              </div>
              <div className="rounded-lg bg-zinc-900 p-3 font-mono text-xs text-emerald-300">
                <pre className="overflow-x-auto">{`{
  "access_token": "eyJhbGciOiJIUzI1NiIsIn...",
  "token_type": "bearer"
}`}</pre>
              </div>
            </div>

            {/* Register Endpoint */}
            <div className="space-y-2 rounded-xl border border-zinc-100 bg-[#fbfcfd] p-4">
              <div className="flex items-center gap-2">
                <span className="rounded bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800 font-mono">POST</span>
                <code className="text-xs font-bold text-zinc-900 font-mono">/auth/register</code>
                <span className="text-xs text-zinc-500 ml-auto">Pendaftaran Pengguna Baru</span>
              </div>
              <p className="text-xs text-zinc-600">Mendaftarkan email baru dengan kata sandi minimal 8 karakter.</p>
            </div>

            {/* Me & Logout */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl border border-zinc-100 bg-[#fbfcfd] p-3">
                <div className="flex items-center gap-2">
                  <span className="rounded bg-blue-100 px-2 py-0.5 text-[10px] font-bold text-blue-800 font-mono">GET</span>
                  <code className="font-bold text-zinc-900 font-mono">/auth/me</code>
                </div>
                <p className="text-zinc-500 mt-1">Mengambil profil akun yang sedang login.</p>
              </div>
              <div className="rounded-xl border border-zinc-100 bg-[#fbfcfd] p-3">
                <div className="flex items-center gap-2">
                  <span className="rounded bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800 font-mono">POST</span>
                  <code className="font-bold text-zinc-900 font-mono">/auth/logout</code>
                </div>
                <p className="text-zinc-500 mt-1">Mencabut sesi token aktif (status 204 No Content).</p>
              </div>
            </div>
          </div>
        </section>

        {/* Section 2: PDF Document Management */}
        <section className="space-y-6 rounded-2xl border border-[#eaecf0] bg-white p-6 sm:p-8 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-red-50 text-red-600 border border-red-200">
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold tracking-tight text-zinc-950">2. Manajemen Dokumen PDF</h2>
              <p className="text-xs text-zinc-500">Upload berkas PDF, ingest URL Google Drive, dan kelola metadata berkas.</p>
            </div>
          </div>

          <div className="space-y-4">
            {/* Upload Multipart */}
            <div className="space-y-2 rounded-xl border border-zinc-100 bg-[#fbfcfd] p-4">
              <div className="flex items-center gap-2">
                <span className="rounded bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800 font-mono">POST</span>
                <code className="text-xs font-bold text-zinc-900 font-mono">/documents</code>
                <span className="rounded bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800 ml-auto">202 Accepted</span>
              </div>
              <p className="text-xs text-zinc-600 leading-relaxed">
                Mengunggah berkas PDF secara multipart form-data. Ekstraksi teks dan kalkulasi embedding diproses secara asynchronous di background.
              </p>

              <div className="relative rounded-lg bg-zinc-950 p-3 font-mono text-xs text-zinc-200">
                <button
                  onClick={() =>
                    copyCode(
                      "curl-upload",
                      `curl -X POST "${PROD_API_BASE}/documents" \\\n  -H "Authorization: Bearer <access_token>" \\\n  -F "file=@/path/to/laporan.pdf"`
                    )
                  }
                  className="absolute right-3 top-3 rounded bg-zinc-800 p-1.5 text-zinc-300 hover:text-white"
                  title="Salin cURL"
                >
                  {copiedId === "curl-upload" ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                </button>
                <pre className="overflow-x-auto">{`curl -X POST "${PROD_API_BASE}/documents" \\
  -H "Authorization: Bearer <access_token>" \\
  -F "file=@/path/to/laporan.pdf"`}</pre>
              </div>

              <div className="rounded-lg bg-zinc-900 p-3 font-mono text-xs text-emerald-300">
                <pre className="overflow-x-auto">{`{
  "id": "e30e9d5e-8515-4ba8-9e58-6901a1d1fa08",
  "filename": "laporan.pdf",
  "file_size": 245192,
  "status": "processing",
  "page_count": null,
  "chunk_count": 0,
  "created_at": "2026-10-19T10:00:00Z"
}`}</pre>
              </div>
            </div>

            {/* Ingest from URL */}
            <div className="space-y-2 rounded-xl border border-zinc-100 bg-[#fbfcfd] p-4">
              <div className="flex items-center gap-2">
                <span className="rounded bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800 font-mono">POST</span>
                <code className="text-xs font-bold text-zinc-900 font-mono">/documents/from-url</code>
                <span className="rounded bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800 ml-auto">202 Accepted</span>
              </div>
              <p className="text-xs text-zinc-600 leading-relaxed">
                Mengambil dokumen PDF langsung dari tautan publik atau tautan berbagi Google Drive.
              </p>
              <div className="rounded-lg bg-zinc-900 p-3 font-mono text-xs text-zinc-200">
                <pre className="overflow-x-auto">{`{
  "url": "https://drive.google.com/file/d/1aBcDeFgHiJkLmNoP/view?usp=sharing",
  "filename": "laporan-tahunan.pdf"
}`}</pre>
              </div>
            </div>

            {/* Document Listing & Details */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              <div className="rounded-xl border border-zinc-100 bg-[#fbfcfd] p-3">
                <div className="flex items-center gap-2">
                  <span className="rounded bg-blue-100 px-2 py-0.5 text-[10px] font-bold text-blue-800 font-mono">GET</span>
                  <code className="font-bold text-zinc-900 font-mono">/documents</code>
                </div>
                <p className="text-zinc-500 mt-1">Daftar dokumen dengan filter query <code className="font-mono">q</code>, <code className="font-mono">status</code>, <code className="font-mono">limit</code>, dan <code className="font-mono">offset</code>.</p>
              </div>

              <div className="rounded-xl border border-zinc-100 bg-[#fbfcfd] p-3">
                <div className="flex items-center gap-2">
                  <span className="rounded bg-blue-100 px-2 py-0.5 text-[10px] font-bold text-blue-800 font-mono">GET</span>
                  <code className="font-bold text-zinc-900 font-mono">/documents/{`{id}`}/status</code>
                </div>
                <p className="text-zinc-500 mt-1">Mengecek status pemrosesan berkas (<code className="font-mono">uploading</code>, <code className="font-mono">processing</code>, <code className="font-mono">ready</code>, <code className="font-mono">failed</code>).</p>
              </div>

              <div className="rounded-xl border border-zinc-100 bg-[#fbfcfd] p-3">
                <div className="flex items-center gap-2">
                  <span className="rounded bg-red-100 px-2 py-0.5 text-[10px] font-bold text-red-800 font-mono">DELETE</span>
                  <code className="font-bold text-zinc-900 font-mono">/documents/{`{id}`}</code>
                </div>
                <p className="text-zinc-500 mt-1">Menghapus dokumen, file fisik, dan seluruh vector embedding terkait.</p>
              </div>
            </div>
          </div>
        </section>

        {/* Section 3: RAG Q&A & Conversational Chat */}
        <section className="space-y-6 rounded-2xl border border-[#eaecf0] bg-white p-6 sm:p-8 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-purple-50 text-purple-700 border border-purple-200">
              <MessageSquare className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold tracking-tight text-zinc-950">3. Tanya Jawab RAG & Chat Interaktif</h2>
              <p className="text-xs text-zinc-500">Buat sesi chat, ajukan pertanyaan berbasis dokumen, dan terima sitasi halaman terverifikasi.</p>
            </div>
          </div>

          <div className="space-y-4">
            {/* Step 1: Create Session */}
            <div className="space-y-2 rounded-xl border border-zinc-100 bg-[#fbfcfd] p-4">
              <div className="flex items-center gap-2">
                <span className="rounded bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800 font-mono">POST</span>
                <code className="text-xs font-bold text-zinc-900 font-mono">/chat/sessions</code>
                <span className="text-xs text-zinc-500 ml-auto">Langkah 1: Inisiasi Sesi Chat</span>
              </div>
              <p className="text-xs text-zinc-600">Menghubungkan percakapan dengan dokumen tertentu menggunakan ID dokumen.</p>
              <div className="rounded-lg bg-zinc-900 p-3 font-mono text-xs text-zinc-200">
                <pre className="overflow-x-auto">{`{
  "document_id": "e30e9d5e-8515-4ba8-9e58-6901a1d1fa08",
  "title": "Analisis Pendapatan Q3"
}`}</pre>
              </div>
            </div>

            {/* Step 2: Send Message & Citations */}
            <div className="space-y-2 rounded-xl border border-zinc-100 bg-[#fbfcfd] p-4">
              <div className="flex items-center gap-2">
                <span className="rounded bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800 font-mono">POST</span>
                <code className="text-xs font-bold text-zinc-900 font-mono">/chat/sessions/{`{session_id}`}/messages</code>
                <span className="text-xs text-zinc-500 ml-auto">Langkah 2: Kirim Pertanyaan</span>
              </div>
              <p className="text-xs text-zinc-600 leading-relaxed">
                Mengirim pesan pertanyaan. Backend mencari potongan teks dokumen terdekat, mengkonstruksi prompt RAG yang aman, dan mengembalikan jawaban komprehensif beserta sitasi nomor halaman yang dapat diverifikasi.
              </p>

              <div className="relative rounded-lg bg-zinc-950 p-3 font-mono text-xs text-zinc-200">
                <button
                  onClick={() =>
                    copyCode(
                      "curl-chat",
                      `curl -X POST "${PROD_API_BASE}/chat/sessions/<session_id>/messages" \\\n  -H "Authorization: Bearer <access_token>" \\\n  -H "Content-Type: application/json" \\\n  -d '{"content": "Berapa total laba bersih yang tercatat di laporan ini?"}'`
                    )
                  }
                  className="absolute right-3 top-3 rounded bg-zinc-800 p-1.5 text-zinc-300 hover:text-white"
                  title="Salin cURL"
                >
                  {copiedId === "curl-chat" ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                </button>
                <pre className="overflow-x-auto">{`curl -X POST "${PROD_API_BASE}/chat/sessions/<session_id>/messages" \\
  -H "Authorization: Bearer <access_token>" \\
  -H "Content-Type: application/json" \\
  -d '{"content": "Berapa total laba bersih yang tercatat di laporan ini?"}'`}</pre>
              </div>

              <div className="space-y-1 pt-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">Response Payload (200 OK)</span>
                <div className="rounded-lg bg-zinc-900 p-3 font-mono text-xs text-emerald-300">
                  <pre className="overflow-x-auto">{`{
  "user_message": {
    "id": "18f8bf40-410a-429a-9e19-9c5957b1bc01",
    "role": "user",
    "content": "Berapa total laba bersih yang tercatat di laporan ini?",
    "citations": [],
    "created_at": "2026-10-19T10:05:00Z"
  },
  "assistant_message": {
    "id": "218ba8d7-628f-4ba6-8c44-b81628189c42",
    "role": "assistant",
    "content": "Berdasarkan laporan keuangan pada halaman 12 [S1], total laba bersih perseroan tercatat sebesar Rp 14,2 Miliar...",
    "citations": [
      {
        "document_id": "e30e9d5e-8515-4ba8-9e58-6901a1d1fa08",
        "page_number": 12,
        "snippet": "Laba bersih tahun berjalan yang dapat diatribusikan kepada entitas induk sebesar Rp 14.238.100.000...",
        "relevance_score": 0.914
      }
    ],
    "created_at": "2026-10-19T10:05:03Z"
  }
}`}</pre>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 4: Semantic Search */}
        <section className="space-y-4 rounded-2xl border border-[#eaecf0] bg-white p-6 sm:p-8 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600 border border-blue-200">
              <Search className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold tracking-tight text-zinc-950">4. Pencarian Semantik Vector</h2>
              <p className="text-xs text-zinc-500">Pencarian kemiripan vector pgvector langsung tanpa LLM prompt.</p>
            </div>
          </div>

          <div className="space-y-2 rounded-xl border border-zinc-100 bg-[#fbfcfd] p-4">
            <div className="flex items-center gap-2">
              <span className="rounded bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800 font-mono">POST</span>
              <code className="text-xs font-bold text-zinc-900 font-mono">/search</code>
            </div>
            <p className="text-xs text-zinc-600 leading-relaxed">
              Menerima query teks bebas, menghitung embedding secara instan, dan mengembalikan ranking potongan dokumen dengan skor cosine similarity.
            </p>

            <div className="rounded-lg bg-zinc-900 p-3 font-mono text-xs text-zinc-200">
              <pre className="overflow-x-auto">{`{
  "query": "kebijakan pembagian dividen tunai",
  "document_id": "e30e9d5e-8515-4ba8-9e58-6901a1d1fa08",
  "limit": 5
}`}</pre>
            </div>
          </div>
        </section>

        {/* Section 5: Health & Monitoring */}
        <section className="space-y-4 rounded-2xl border border-[#eaecf0] bg-white p-6 sm:p-8 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200">
              <Activity className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold tracking-tight text-zinc-950">5. Pemeriksaan Kesehatan Sistem</h2>
              <p className="text-xs text-zinc-500">Health checks untuk load balancer, Docker container, dan monitoring uptime.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl border border-zinc-100 bg-[#fbfcfd] p-4">
              <div className="flex items-center gap-2">
                <span className="rounded bg-blue-100 px-2 py-0.5 text-[10px] font-bold text-blue-800 font-mono">GET</span>
                <code className="font-bold text-zinc-900 font-mono">/health</code>
              </div>
              <p className="text-zinc-500 mt-2">Pemeriksaan liveness service (mengembalikan status HTTP 200 <code className="font-mono">{"{\"status\": \"ok\"}"}</code>).</p>
            </div>

            <div className="rounded-xl border border-zinc-100 bg-[#fbfcfd] p-4">
              <div className="flex items-center gap-2">
                <span className="rounded bg-blue-100 px-2 py-0.5 text-[10px] font-bold text-blue-800 font-mono">GET</span>
                <code className="font-bold text-zinc-900 font-mono">/health/ready</code>
              </div>
              <p className="text-zinc-500 mt-2">Pemeriksaan koneksi PostgreSQL & pgvector (mengembalikan status HTTP 200 <code className="font-mono">{"{\"status\": \"ready\"}"}</code>).</p>
            </div>
          </div>
        </section>

        {/* Support Section */}
        <section className="rounded-2xl border border-zinc-200 bg-white p-6 sm:p-8 text-center space-y-3">
          <h3 className="font-bold text-base text-zinc-900">Butuh Bantuan Integrasi atau Fitur Kustom?</h3>
          <p className="text-xs text-zinc-500 max-w-lg mx-auto leading-relaxed">
            API Knowly AI siap dihubungkan ke workflow automation, bot internal, maupun enterprise knowledge-base. Hubungi tim engineering kami untuk pertanyaan integrasi.
          </p>
          <div className="flex items-center justify-center gap-3 pt-2">
            <a
              href="mailto:business@knowlyai.my.id"
              className="inline-flex items-center gap-2 rounded-xl bg-black px-5 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-zinc-800 transition-colors"
            >
              Hubungi Email Dukungan (business@knowlyai.my.id)
            </a>
            <a
              href={SWAGGER_DOCS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl border border-zinc-300 bg-white px-5 py-2.5 text-xs font-semibold text-zinc-800 shadow-sm hover:bg-zinc-50 transition-colors"
            >
              <span>Swagger Interactive Docs</span>
              <ExternalLink className="h-3.5 w-3.5 text-zinc-500" />
            </a>
          </div>
        </section>
      </main>

      {/* ASCII Logo + Footer */}
      <AsciiLogoShowcase />
      <Footer />
    </div>
  );
}
