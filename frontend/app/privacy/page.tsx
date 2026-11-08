"use client";

import { ArrowLeft, CheckCircle2, Database, EyeOff, Lock, Mail, Shield, ShieldCheck, UserCheck } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { LanguageSwitcher } from "@/components/language-switcher";
import { Footer } from "@/components/footer";
import { AsciiLogoShowcase } from "@/components/ascii-logo-showcase";

export default function PrivacyPolicyPage() {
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
              Knowly AI <span className="text-xs font-semibold text-zinc-400 font-mono">Privacy</span>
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
            <Shield className="h-3.5 w-3.5 text-emerald-600" />
            <span>Perlindungan Data Pribadi Berstandar UU PDP</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-zinc-950">
            Kebijakan Privasi (Privacy Policy)
          </h1>
          <p className="max-w-2xl text-sm sm:text-base text-zinc-600 leading-relaxed font-normal">
            Di Knowly AI, privasi dan kedaulatan dokumen Anda adalah prioritas mutlak kami. Kebijakan ini menjelaskan bagaimana PT. Knowly Intelligent Solutions mengelola, melindungi, dan menjamin hak-hak privasi Anda sesuai Undang-Undang No. 27 Tahun 2022 tentang Pelindungan Data Pribadi (UU PDP).
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2 text-xs text-zinc-500 font-medium">
            <span>Terakhir Diperbarui: 3 November 2026</span>
            <span>•</span>
            <span>Versi: 2.0</span>
            <span>•</span>
            <span>Dikelola oleh PT. Knowly Intelligent Solutions</span>
          </div>
        </section>

        {/* Section 1: Komitmen Utama */}
        <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="rounded-2xl border border-[#eaecf0] bg-white p-6 shadow-xs space-y-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 mb-3">
              <EyeOff className="h-5 w-5" />
            </div>
            <h2 className="text-base font-bold text-zinc-950">Tanpa Pelatihan Model AI Publik</h2>
            <p className="text-xs sm:text-sm text-zinc-600 leading-relaxed">
              Dokumen PDF dan riwayat percakapan Anda tidak pernah digunakan untuk melatih atau menyempurnakan (*fine-tuning*) model LLM fondasi publik mana pun.
            </p>
          </div>

          <div className="rounded-2xl border border-[#eaecf0] bg-white p-6 shadow-xs space-y-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-600 mb-3">
              <Lock className="h-5 w-5" />
            </div>
            <h2 className="text-base font-bold text-zinc-950">Isolasi Multi-Tenant Penuh</h2>
            <p className="text-xs sm:text-sm text-zinc-600 leading-relaxed">
              Setiap dokumen, teks ekstraksi, dan vektor embeddings di pgvector dipartisi secara ketat berdasarkan identitas pengguna unik (<code className="bg-zinc-100 px-1 py-0.5 rounded text-zinc-800 font-mono text-[11px]">user_id</code>).
            </p>
          </div>
        </section>

        {/* Section 2: Data yang Dikumpulkan */}
        <section className="space-y-4 rounded-2xl border border-[#eaecf0] bg-white p-6 sm:p-8 shadow-xs">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-100 text-zinc-800">
              <Database className="h-4 w-4" />
            </div>
            <h2 className="text-xl font-bold tracking-tight text-zinc-950">1. Data yang Kami Kumpulkan</h2>
          </div>
          <p className="text-xs sm:text-sm text-zinc-600 leading-relaxed">
            Kami hanya mengumpulkan data yang benar-benar esensial untuk mengoperasikan platform tanya-jawab dokumen cerdas:
          </p>
          <ul className="space-y-3 pt-1 text-xs sm:text-sm text-zinc-700">
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <strong className="text-zinc-950">Berkas Dokumen PDF:</strong> File PDF yang Anda unggah untuk keperluan analisis, ekstraksi teks, dan pembentukan indeks vektor semantik.
              </div>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <strong className="text-zinc-950">Teks Hasil Ekstraksi & Vektor Embeddings:</strong> Potongan teks per halaman (*chunks*) yang diindeks ke dalam PostgreSQL pgvector guna memfasilitasi pencarian semantik berkecepatan tinggi.
              </div>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <strong className="text-zinc-950">Pertanyaan & Riwayat Percakapan:</strong> Pertanyaan Anda dan jawaban yang dihasilkan sistem beserta metadata nomor halaman sitasi asli untuk referensi verifikasi Anda.
              </div>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <strong className="text-zinc-950">Kredensial Akun Pengguna:</strong> Alamat email, nama pengguna, dan kata sandi yang di-hash dengan algoritma kriptografi bcrypt (kami tidak pernah menyimpan kata sandi dalam teks biasa).
              </div>
            </li>
          </ul>
        </section>

        {/* Section 3: Cara Kerja RAG Pipeline */}
        <section className="space-y-4 rounded-2xl border border-[#eaecf0] bg-white p-6 sm:p-8 shadow-xs">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-100 text-zinc-800">
              <UserCheck className="h-4 w-4" />
            </div>
            <h2 className="text-xl font-bold tracking-tight text-zinc-950">2. Pemrosesan Data Dokumen & RAG</h2>
          </div>
          <p className="text-xs sm:text-sm text-zinc-600 leading-relaxed">
            Pemrosesan dokumen dilakukan melalui alur kerja otomatis yang aman dan teruji:
          </p>
          <div className="space-y-3 rounded-xl bg-zinc-50 p-4 text-xs sm:text-sm text-zinc-700 border border-zinc-100">
            <div className="flex gap-2">
              <span className="font-bold text-zinc-900 min-w-5">a.</span>
              <span><strong>Ekstraksi Lokal:</strong> Teks diekstrak per nomor halaman menggunakan PyMuPDF secara internal pada backend tanpa bergantung pada layanan ekstraksi pihak ketiga.</span>
            </div>
            <div className="flex gap-2">
              <span className="font-bold text-zinc-900 min-w-5">b.</span>
              <span><strong>Chunking & Embedding:</strong> Dokumen dipecah menjadi unit konteks dan dikonversi menjadi representasi vektor numerik berdimensi tinggi.</span>
            </div>
            <div className="flex gap-2">
              <span className="font-bold text-zinc-900 min-w-5">c.</span>
              <span><strong>Pencarian Semantik Berbatas:</strong> Hanya potongan teks yang relevan dengan pertanyaan Anda yang dikirim ke LLM sebagai konteks terikat (*bounded context*).</span>
            </div>
            <div className="flex gap-2">
              <span className="font-bold text-zinc-900 min-w-5">d.</span>
              <span><strong>Sitasi Terverifikasi:</strong> Setiap kutipan dipetakan kembali ke nomor halaman dokumen asli untuk menjamin keaslian referensi.</span>
            </div>
          </div>
        </section>

        {/* Section 4: Hak Pengguna Sesuai UU PDP */}
        <section className="space-y-4 rounded-2xl border border-[#eaecf0] bg-white p-6 sm:p-8 shadow-xs">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <h2 className="text-xl font-bold tracking-tight text-zinc-950">3. Hak Subjek Data Pribadi (UU PDP)</h2>
          </div>
          <p className="text-xs sm:text-sm text-zinc-600 leading-relaxed">
            Berdasarkan Undang-Undang No. 27 Tahun 2022 tentang Pelindungan Data Pribadi, Anda memiliki hak-hak utama berikut:
          </p>
          <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm text-zinc-600">
            <li><strong>Hak Akses:</strong> Mendapatkan salinan data pribadi yang kami proses.</li>
            <li><strong>Hak Perbaikan:</strong> Memperbarui informasi profil atau kredensial akun jika terdapat ketidakakuratan.</li>
            <li><strong>Hak Penghapusan (Right to Erasure):</strong> Menghapus dokumen atau akun kapan saja. Penghapusan memicu penghapusan seketika dari tabel data relasional dan vektor pgvector.</li>
            <li><strong>Hak Penarikan Persetujuan:</strong> Menarik kembali persetujuan pemrosesan data dengan menghentikan penggunaan layanan.</li>
          </ul>
        </section>

        {/* Section 5: Paket Langganan & Kuota Kredit */}
        <section className="space-y-4 rounded-2xl border border-[#eaecf0] bg-white p-6 sm:p-8 shadow-xs">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-100 text-zinc-800">
              <Shield className="h-4 w-4" />
            </div>
            <h2 className="text-xl font-bold tracking-tight text-zinc-950">4. Paket Langganan & Kuota Kredit</h2>
          </div>
          <p className="text-xs sm:text-sm text-zinc-600 leading-relaxed">
            Knowly AI menyediakan tiga tingkatan paket langganan individual:
          </p>
          <ul className="space-y-2.5 pt-1 text-xs sm:text-sm text-zinc-700">
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-zinc-500 shrink-0 mt-0.5" />
              <span><strong className="text-zinc-950">Rhea (Free Plan):</strong> 50 kredit AI per bulan, maksimal 5 dokumen PDF (10 MB/berkas), model AI standar.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-zinc-500 shrink-0 mt-0.5" />
              <span><strong className="text-zinc-950">Athena:</strong> 500 kredit AI per bulan, dokumen tanpa batas (50 MB/berkas), akses model flagship, ekspor chat, Rp 15.000/bulan ($4) atau Rp 135.000/tahun ($3/bln).</span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
              <span><strong className="text-zinc-950">Prometheus:</strong> Kueri AI tanpa batas kuota, kapasitas 100 MB/berkas, dedicated inference node, akses prioritas 24/7, Rp 25.000/bulan ($15) atau Rp 225.000/tahun ($11.25/bln).</span>
            </li>
          </ul>
          <p className="text-xs sm:text-sm text-zinc-600 leading-relaxed">
            Data langganan, siklus penagihan, dan sisa kredit disimpan di database yang sama dengan akun Anda dan terlindungi oleh kebijakan isolasi multi-tenant yang berlaku.
          </p>
        </section>

        {/* Section 6: Kontak & Dukungan */}
        <section className="space-y-4 rounded-2xl border border-[#eaecf0] bg-white p-6 sm:p-8 shadow-xs">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-100 text-zinc-800">
              <Mail className="h-4 w-4" />
            </div>
            <h2 className="text-xl font-bold tracking-tight text-zinc-950">5. Hubungi Kami Mengenai Privasi & Keamanan</h2>
          </div>
          <p className="text-xs sm:text-sm text-zinc-600 leading-relaxed">
            Jika Anda memiliki pertanyaan tentang kebijakan privasi ini atau ingin mengajukan permohonan terkait data pribadi Anda, silakan hubungi tim Pelindungan Data Pribadi kami:
          </p>
          <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-5 space-y-3 text-xs sm:text-sm text-zinc-700">
            <p className="font-semibold text-zinc-950">PT. Knowly Intelligent Solutions</p>
            <p>Jl. Boulevard Raya, Kelapa Gading Subdistrict, North Jakarta, Indonesia.</p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href="mailto:business@knowlyai.my.id"
                className="inline-flex items-center gap-2 rounded-xl bg-zinc-950 px-4 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-zinc-800 transition-colors"
              >
                <Mail className="h-4 w-4" />
                <span>business@knowlyai.my.id</span>
              </a>
              <Link
                href="/security"
                className="inline-flex items-center gap-2 rounded-xl border border-zinc-300 bg-white px-4 py-2.5 text-xs font-semibold text-zinc-800 shadow-2xs hover:bg-zinc-50 transition-colors"
              >
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                <span>Lihat Data Privacy & Security Architecture</span>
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
