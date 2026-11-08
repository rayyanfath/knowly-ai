"use client";

import {
  ArrowLeft,
  CheckCircle2,
  Database,
  FileCheck,
  Lock,
  Mail,
  Server,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Terminal,
  UserCheck,
  Zap,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { LanguageSwitcher } from "@/components/language-switcher";
import { Footer } from "@/components/footer";
import { AsciiLogoShowcase } from "@/components/ascii-logo-showcase";

export default function SecurityPage() {
  return (
    <div className="min-h-screen bg-[#fafbfc] text-zinc-900 select-text selection:bg-blue-600 selection:text-white">
      {/* Top Header */}
      <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between border-b border-[#eaecf0] bg-white/95 px-6 backdrop-blur-md">
        <div className="flex items-center gap-4">
          <Link
            href="/"
            className="flex items-center gap-2.5 transition-opacity hover:opacity-85"
            title="Kembali ke Beranda"
          >
            <Image
              src="/knowly-emblem-transparent.png"
              alt="Knowly AI Emblem"
              width={32}
              height={32}
              className="h-8 w-8 object-contain drop-shadow"
            />
            <span className="font-extrabold text-base tracking-tight text-zinc-950">
              Knowly AI <span className="text-xs font-semibold text-zinc-400 font-mono">Security</span>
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
            <span>Kembali ke Beranda</span>
          </Link>
        </div>
      </header>

      {/* Main Content Layout */}
      <main className="mx-auto max-w-4xl px-6 py-12 sm:px-10 space-y-12">
        {/* Intro Hero */}
        <section className="space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
            <span>Keamanan & Perlindungan Data Terpadu</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-zinc-950">
            Data Privacy & Security Architecture
          </h1>
          <p className="max-w-2xl text-sm sm:text-base text-zinc-600 leading-relaxed font-normal">
            Di Knowly AI, privasi dan integritas dokumen Anda adalah fondasi utama kami. Kami menerapkan arsitektur *zero data leakage*, enkripsi berlapis, serta jaminan mutlak bahwa dokumen PDF Anda tidak pernah digunakan untuk melatih model kecerdasan buatan pihak ketiga.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2 text-xs text-zinc-500 font-medium">
            <span>Berlaku Efektif: 3 November 2026</span>
            <span>•</span>
            <span>Versi: 2.0</span>
            <span>•</span>
            <span>Dikelola oleh PT. Knowly Intelligent Solutions</span>
          </div>
        </section>

        {/* 4 Pilar Keamanan Utama */}
        <section className="space-y-4">
          <h2 className="text-xl font-bold tracking-tight text-zinc-950">
            4 Pilar Keamanan Data Knowly AI
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs space-y-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                <Lock className="h-5 w-5" />
              </div>
              <h3 className="font-bold text-base text-zinc-950">Zero Model Training</h3>
              <p className="text-xs sm:text-sm text-zinc-600 leading-relaxed">
                Dokumen Anda 100% milik Anda. Teks, ekstraksi paragraf, dan prompt tidak pernah disimpan atau dimanfaatkan untuk melatih model LLM publik atau model pihak mana pun.
              </p>
            </div>

            <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs space-y-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <Shield className="h-5 w-5" />
              </div>
              <h3 className="font-bold text-base text-zinc-950">Enkripsi End-to-End</h3>
              <p className="text-xs sm:text-sm text-zinc-600 leading-relaxed">
                Seluruh lalu lintas transmisi dienkripsi dengan protokol TLS 1.3 berstandar perbankan. Data persisten pada database diamankan menggunakan enkripsi AES-256 (*at rest*).
              </p>
            </div>

            <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs space-y-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-purple-50 text-purple-600">
                <Database className="h-5 w-5" />
              </div>
              <h3 className="font-bold text-base text-zinc-950">Isolasi Multi-Tenant Mutlak</h3>
              <p className="text-xs sm:text-sm text-zinc-600 leading-relaxed">
                Setiap potongan teks (*chunks*) dan vektor embeddings pgvector terikat secara ketat pada ID pemilik akun. Tidak ada jalur bagi pengguna lain untuk mengakses atau mengindeks data Anda.
              </p>
            </div>

            <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs space-y-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
                <Zap className="h-5 w-5" />
              </div>
              <h3 className="font-bold text-base text-zinc-950">Instant Hard Deletion</h3>
              <p className="text-xs sm:text-sm text-zinc-600 leading-relaxed">
                Saat Anda menghapus dokumen dari dashboard atau API, sistem langsung mengeksekusi *cascade deletion* seketika—menghapus berkas fisik, tabel teks, dan vektor pgvector tanpa residu.
              </p>
            </div>
          </div>
        </section>

        {/* Section 1: Alur Pemrosesan Dokumen & Sandboxing */}
        <section className="space-y-4 rounded-2xl border border-[#eaecf0] bg-white p-6 sm:p-8 shadow-xs">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-100 text-zinc-800">
              <FileCheck className="h-4 w-4" />
            </div>
            <h2 className="text-xl font-bold tracking-tight text-zinc-950">
              1. Sanitasi Berkas & Pemrosesan Terisolasi (Sandboxing)
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-zinc-600 leading-relaxed">
            Sebelum dokumen PDF diproses ke alur Retrieval-Augmented Generation (RAG), sistem menjalankan inspeksi mendalam:
          </p>
          <ul className="space-y-3 pt-1 text-xs sm:text-sm text-zinc-700">
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <strong className="text-zinc-950">Pemeriksaan Header & Magic Bytes:</strong> Memvalidasi berkas secara biner untuk memastikan integritas format PDF dan menolak ekstensi yang dimanipulasi atau berkas berbahaya (*malicious payloads*).
              </div>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <strong className="text-zinc-950">Ekstraksi Teks Lokal Tanpa API Pihak Ketiga:</strong> Ekstraksi dilakukan langsung oleh modul internal (PyMuPDF) di backend server kami, sehingga teks mentah tidak pernah dikirim ke pihak luar selama proses ekstraksi.
              </div>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <strong className="text-zinc-950">Mitigasi Prompt Injection:</strong> Konten dokumen diperlakukan sebagai data teks terikat yang tidak tepercaya (*untrusted context*), bukan sebagai instruksi sistem, guna mencegah manipulasi instruksi LLM dari teks di dalam PDF.
              </div>
            </li>
          </ul>
        </section>

        {/* Section 2: Vektorisasi & Keamanan PostgreSQL pgvector */}
        <section className="space-y-4 rounded-2xl border border-[#eaecf0] bg-white p-6 sm:p-8 shadow-xs">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-purple-50 text-purple-600">
              <Database className="h-4 w-4" />
            </div>
            <h2 className="text-xl font-bold tracking-tight text-zinc-950">
              2. Keamanan Vektor Embeddings & Penyimpanan Database
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-zinc-600 leading-relaxed">
            Teks yang telah dibagi menjadi potongan konteks (*chunks*) dikonversi menjadi vektor representasi berdimensi tinggi:
          </p>
          <div className="space-y-3 rounded-xl bg-zinc-50 p-4 text-xs sm:text-sm text-zinc-700 border border-zinc-100">
            <div className="flex gap-2">
              <span className="font-bold text-zinc-900 min-w-5">a.</span>
              <span><strong>Pencarian Semantik Berbatas Otorisasi:</strong> Setiap kueri pencarian vektor difilter secara eksplisit berdasarkan <code className="bg-zinc-200 px-1 py-0.5 rounded text-zinc-900 font-mono">user_id</code> dan <code className="bg-zinc-200 px-1 py-0.5 rounded text-zinc-900 font-mono">document_id</code> milik pengguna yang terautentikasi.</span>
            </div>
            <div className="flex gap-2">
              <span className="font-bold text-zinc-900 min-w-5">b.</span>
              <span><strong>Sitasi Terverifikasi Halaman Asli:</strong> Setiap hasil retrieval memuat metadata nomor halaman dokumen asli secara matematis, mengeliminasi halusinasi model dan memastikan rujukan yang dapat dipertanggungjawabkan.</span>
            </div>
            <div className="flex gap-2">
              <span className="font-bold text-zinc-900 min-w-5">c.</span>
              <span><strong>Backup & Redundansi Terenkripsi:</strong> Backup basis data dilakukan secara berkala dalam kondisi terenkripsi dengan kunci asimetris berstandar industri.</span>
            </div>
          </div>
        </section>

        {/* Section 3: Autentikasi, JWT, dan Keamanan Sesi */}
        <section className="space-y-4 rounded-2xl border border-[#eaecf0] bg-white p-6 sm:p-8 shadow-xs">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
              <Server className="h-4 w-4" />
            </div>
            <h2 className="text-xl font-bold tracking-tight text-zinc-950">
              3. Autentikasi, Kredensial, & Kontrol Sesi
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm">
            <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4 space-y-1.5">
              <strong className="text-zinc-950 block">Hashing Kata Sandi Kuat</strong>
              <p className="text-zinc-600">Kata sandi diproteksi menggunakan algoritma hashing bcrypt dengan *salt rounds* standar industri. Kami tidak pernah menyimpan kata sandi dalam bentuk plaintext.</p>
            </div>
            <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4 space-y-1.5">
              <strong className="text-zinc-950 block">JSON Web Token (JWT)</strong>
              <p className="text-zinc-600">Sesi pengguna divalidasi melalui token kriptografis berumur pendek dengan signature rahasia yang diisolasi di lingkungan server aman.</p>
            </div>
            <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4 space-y-1.5">
              <strong className="text-zinc-950 block">Proteksi Bot & Brute Force</strong>
              <p className="text-zinc-600">Dilengkapi dengan verifikasi Cloudflare Turnstile pada endpoint sensitif (login, register, forgot-password) dan mitigasi serangan otomatis.</p>
            </div>
            <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4 space-y-1.5">
              <strong className="text-zinc-950 block">Rate Limiting API</strong>
              <p className="text-zinc-600">Setiap endpoint API dilindungi pembatas laju kueri guna mencegah eksploitasi beban server (DoS) dan menjaga keandalan sistem.</p>
            </div>
          </div>
        </section>

        {/* Section 4: Kepatuhan Regulasi & UU PDP */}
        <section className="space-y-4 rounded-2xl border border-[#eaecf0] bg-white p-6 sm:p-8 shadow-xs">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
              <UserCheck className="h-4 w-4" />
            </div>
            <h2 className="text-xl font-bold tracking-tight text-zinc-950">
              4. Kepatuhan Regulasi (UU PDP & Standar Global)
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-zinc-600 leading-relaxed">
            PT. Knowly Intelligent Solutions beroperasi dengan mematuhi penuh ketentuan peraturan perundang-undangan Republik Indonesia, khususnya <strong>Undang-Undang No. 27 Tahun 2022 tentang Pelindungan Data Pribadi (UU PDP)</strong> serta prinsip tata kelola ISO/IEC 27001:
          </p>
          <ul className="list-disc pl-5 space-y-2 text-xs sm:text-sm text-zinc-600">
            <li><strong>Hak Akses & Portabilitas:</strong> Pengguna berhak mengekspor sesi tanya jawab dan hasil analisis kapan saja dalam format Markdown, PDF, atau JSON.</li>
            <li><strong>Hak Penarikan Persetujuan:</strong> Pengguna dapat membatalkan izin pemrosesan data dengan menghapus dokumen secara instan dari dashboard.</li>
            <li><strong>Pemberitahuan Insiden:</strong> Dalam skenario darurat kebocoran data, kami berkomitmen menyampaikan pemberitahuan tertulis kepada pengguna dan otoritas pelindungan data terkait dalam kurun waktu 3 x 24 jam.</li>
          </ul>
        </section>

        {/* Section 5: Pelaporan Kerentanan (Security Reporting) */}
        <section className="space-y-4 rounded-2xl border border-[#eaecf0] bg-white p-6 sm:p-8 shadow-xs">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-100 text-zinc-800">
              <ShieldAlert className="h-4 w-4" />
            </div>
            <h2 className="text-xl font-bold tracking-tight text-zinc-950">
              5. Pelaporan Kerentanan Keamanan (Vulnerability Disclosure)
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-zinc-600 leading-relaxed">
            Kami menyambut baik laporan dari peneliti keamanan siber independen dan pengguna setia. Jika Anda menemukan potensi kerentanan keamanan pada platform Knowly AI, mohon laporkan secara bertanggung jawab (*responsible disclosure*) ke:
          </p>
          <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-5 space-y-3">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-zinc-950 text-white font-mono text-xs">
                SEC
              </div>
              <div>
                <strong className="text-zinc-950 block text-sm font-semibold">Tim Keamanan & Privasi PT. Knowly Intelligent Solutions</strong>
                <p className="text-xs text-zinc-500">Jl. Boulevard Raya, Kelapa Gading Subdistrict, North Jakarta, Indonesia</p>
              </div>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 pt-1">
              <a
                href="mailto:business@knowlyai.my.id"
                className="inline-flex items-center gap-2 rounded-xl bg-zinc-950 px-4 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-zinc-800 transition-colors"
              >
                <Mail className="h-4 w-4" />
                <span>business@knowlyai.my.id</span>
              </a>
              <Link
                href="/privacy"
                className="inline-flex items-center gap-2 rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-xs font-semibold text-zinc-800 shadow-2xs hover:bg-zinc-50 transition-colors"
              >
                <span>Baca Privacy Policy Lengkap</span>
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* ASCII Logo + Footer */}
      <AsciiLogoShowcase />
      <Footer />
    </div>
  );
}
