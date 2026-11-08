"use client";

import { AlertCircle, ArrowLeft, CheckCircle2, FileCheck, HelpCircle, Lock, Mail, Scale, ShieldCheck } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { LanguageSwitcher } from "@/components/language-switcher";
import { Footer } from "@/components/footer";
import { AsciiLogoShowcase } from "@/components/ascii-logo-showcase";

export default function TermsOfUsePage() {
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
              Knowly AI <span className="text-xs font-semibold text-zinc-400 font-mono">Terms</span>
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
          <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-bold text-blue-800">
            <Scale className="h-3.5 w-3.5 text-blue-600" />
            <span>Ketentuan Penggunaan Layanan Resmi</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-zinc-950">
            Terms & Conditions (Syarat & Ketentuan)
          </h1>
          <p className="max-w-2xl text-sm sm:text-base text-zinc-600 leading-relaxed font-normal">
            Harap membaca syarat dan ketentuan ini secara saksama sebelum menggunakan platform Knowly AI. Dokumen ini mengatur hak, kewajiban, dan tanggung jawab hukum antara Anda dan PT. Knowly Intelligent Solutions saat berinteraksi dengan layanan kami.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2 text-xs text-zinc-500 font-medium">
            <span>Berlaku Efektif: 3 November 2026</span>
            <span>•</span>
            <span>Versi: 2.0</span>
            <span>•</span>
            <span>Dikelola oleh PT. Knowly Intelligent Solutions</span>
          </div>
        </section>

        {/* Section 1: Ketentuan Umum & Entitas */}
        <section className="space-y-4 rounded-2xl border border-[#eaecf0] bg-white p-6 sm:p-8 shadow-xs">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-100 text-zinc-800">
              <FileCheck className="h-4 w-4" />
            </div>
            <h2 className="text-xl font-bold tracking-tight text-zinc-950">1. Penerimaan Ketentuan & Entitas Hukum</h2>
          </div>
          <p className="text-xs sm:text-sm text-zinc-600 leading-relaxed">
            Platform Knowly AI dioperasikan secara resmi oleh <strong>PT. Knowly Intelligent Solutions</strong>, perseroan berbadan hukum yang berkedudukan di Jakarta Utara, Indonesia. Dengan mendaftar, mengakses, atau menggunakan platform Knowly AI (baik melalui antarmuka web, desktop, maupun REST API), Anda menyatakan bahwa Anda telah membaca, memahami, dan menyetujui untuk terikat secara hukum oleh seluruh Syarat & Ketentuan ini.
          </p>
        </section>

        {/* Section 2: Hak Kepemilikan Dokumen */}
        <section className="space-y-4 rounded-2xl border border-[#eaecf0] bg-white p-6 sm:p-8 shadow-xs">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
              <Lock className="h-4 w-4" />
            </div>
            <h2 className="text-xl font-bold tracking-tight text-zinc-950">2. Kepemilikan Dokumen & Hak Cipta (100% User Ownership)</h2>
          </div>
          <p className="text-xs sm:text-sm text-zinc-600 leading-relaxed">
            <strong className="text-zinc-950">Anda memegang kepemilikan penuh 100%</strong> atas setiap dokumen PDF, materi riset, atau data teks yang Anda unggah ke Knowly AI.
          </p>
          <ul className="space-y-2.5 pt-1 text-xs sm:text-sm text-zinc-700">
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>PT. Knowly Intelligent Solutions tidak mengklaim hak kepemilikan atas kekayaan intelektual dokumen Anda.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>Izin akses yang Anda berikan kepada sistem kami terbatas hanya untuk melakukan ekstraksi teks lokal, komputasi embedding vektor, dan retrieval guna menjawab pertanyaan Anda.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>Dokumen Anda tidak akan pernah dibagikan, dipublikasikan, atau digunakan sebagai bahan pelatihan model AI publik.</span>
            </li>
          </ul>
        </section>

        {/* Section 3: Batasan Penggunaan yang Wajar */}
        <section className="space-y-4 rounded-2xl border border-[#eaecf0] bg-white p-6 sm:p-8 shadow-xs">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
              <AlertCircle className="h-4 w-4" />
            </div>
            <h2 className="text-xl font-bold tracking-tight text-zinc-950">3. Batasan Penggunaan & Integritas Sistem</h2>
          </div>
          <p className="text-xs sm:text-sm text-zinc-600 leading-relaxed">
            Pengguna setuju untuk menggunakan layanan secara bertanggung jawab dan mematuhi batasan berikut:
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-xs sm:text-sm">
            <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4 space-y-1.5">
              <strong className="text-zinc-950 block">Format & Ukuran Berkas</strong>
              <p className="text-zinc-600">Hanya format PDF sah yang didukung dengan batas ukuran sesuai kuota paket aktif (hingga 100 MB per berkas pada tier Prometheus).</p>
            </div>
            <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4 space-y-1.5">
              <strong className="text-zinc-950 block">Larangan Eksploitasi</strong>
              <p className="text-zinc-600">Dilarang melakukan reverse engineering, bypass sandbox, serangan injeksi prompt berbahaya, atau flooding request API.</p>
            </div>
            <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4 space-y-1.5">
              <strong className="text-zinc-950 block">Privasi Pihak Lain</strong>
              <p className="text-zinc-600">Dilarang mengunggah data rahasia individu tanpa izin sah sesuai ketentuan Undang-Undang Pelindungan Data Pribadi (UU PDP).</p>
            </div>
            <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4 space-y-1.5">
              <strong className="text-zinc-950 block">Keamanan Kredensial</strong>
              <p className="text-zinc-600">Pengguna bertanggung jawab penuh atas kerahasiaan kata sandi dan token akses API akun masing-masing.</p>
            </div>
          </div>
        </section>

        {/* Section 4: Batasan Tanggung Jawab RAG & Sitasi */}
        <section className="space-y-4 rounded-2xl border border-[#eaecf0] bg-white p-6 sm:p-8 shadow-xs">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-100 text-zinc-800">
              <Scale className="h-4 w-4" />
            </div>
            <h2 className="text-xl font-bold tracking-tight text-zinc-950">4. Penafian Akurasi & Verifikasi Sitasi (Disclaimer)</h2>
          </div>
          <p className="text-xs sm:text-sm text-zinc-600 leading-relaxed">
            Knowly AI dirancang menggunakan arsitektur RAG canggih dengan penautan sitasi nomor halaman asli (<em>page-level verifiable citations</em>) untuk memaksimalkan keakuratan rujukan terhadap dokumen sumber.
          </p>
          <div className="rounded-xl bg-amber-50/60 border border-amber-200/80 p-4 text-xs sm:text-sm text-amber-900 leading-relaxed">
            <strong>Catatan Penting:</strong> Jawaban yang dihasilkan oleh model kecerdasan buatan bersifat membantu akselerasi riset dan sintesis dokumen. Knowly AI bukan pengganti nasihat profesional berlisensi (hukum, medis, atau keuangan). Pengguna disarankan untuk selalu mengklik kartu sitasi nomor halaman guna memverifikasi teks asli dokumen sebelum mengambil keputusan penting.
          </div>
        </section>

        {/* Section 5: Paket Langganan & Pembayaran */}
        <section className="space-y-4 rounded-2xl border border-[#eaecf0] bg-white p-6 sm:p-8 shadow-xs">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
              <Scale className="h-4 w-4" />
            </div>
            <h2 className="text-xl font-bold tracking-tight text-zinc-950">5. Ketentuan Paket Langganan & Pembayaran</h2>
          </div>
          <p className="text-xs sm:text-sm text-zinc-600 leading-relaxed">
            Knowly AI menyediakan struktur paket langganan yang fleksibel:
          </p>
          <div className="space-y-2.5 pt-1 text-xs sm:text-sm text-zinc-700">
            <div className="p-3 rounded-xl bg-zinc-50 border border-zinc-200">
              <strong>Rhea (Free Plan):</strong> Rp 0 / $0 — 50 Kredit AI/bulan, maksimal 5 dokumen PDF (10 MB/berkas), sitasi terverifikasi.
            </div>
            <div className="p-3 rounded-xl bg-zinc-50 border border-zinc-200">
              <strong>Athena:</strong> Rp 15.000/bulan ($4) atau Rp 135.000/tahun ($3/bln billed yearly) — 500 Kredit AI/bulan, berkas hingga 50 MB, akses model flagship (Knowly-4.3 Q-Jel & 3.1 GP), ekspor sesi chat, memori lintas dokumen.
            </div>
            <div className="p-3 rounded-xl bg-zinc-50 border border-zinc-200">
              <strong>Prometheus:</strong> Rp 25.000/bulan ($15) atau Rp 225.000/tahun ($11.25/bln billed yearly) — Kueri AI tanpa batas kuota (Unlimited), batas berkas hingga 100 MB, dedicated inference node, prioritas traffic tinggi, analisis multi-dokumen.
            </div>
          </div>
          <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm text-zinc-600 pt-2">
            <li>Siklus penagihan dapat dipilih antara bulanan atau tahunan (hemat 25% untuk penagihan tahunan).</li>
            <li>Anda dapat membatalkan langganan kapan pun tanpa penalti. Layanan tetap aktif hingga akhir periode penagihan berjalan.</li>
            <li>Pembaruan tarif akan selalu diberitahukan minimal 30 hari sebelumnya melalui email resmi yang terdaftar.</li>
          </ul>
        </section>

        {/* Section 6: Kontak & Layanan Bantuan */}
        <section className="space-y-4 rounded-2xl border border-[#eaecf0] bg-white p-6 sm:p-8 shadow-xs">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-100 text-zinc-800">
              <HelpCircle className="h-4 w-4" />
            </div>
            <h2 className="text-xl font-bold tracking-tight text-zinc-950">6. Kantor Resmi & Layanan Bantuan</h2>
          </div>
          <p className="text-xs sm:text-sm text-zinc-600 leading-relaxed">
            Untuk pertanyaan terkait ketentuan penggunaan, perjanjian korporasi (*enterprise agreements*), atau pelaporan isu layanan:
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
                <span>Lihat Data Privacy & Security</span>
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
