"use client";

import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  CheckCircle2,
  Chrome,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Globe,
  Layers,
  Lock,
  MousePointerClick,
  Play,
  Shield,
  ShieldCheck,
  Sparkles,
  Terminal,
  Zap,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { AsciiLogoShowcase } from "@/components/ascii-logo-showcase";
import { Footer } from "@/components/footer";
import { LanguageSwitcher } from "@/components/language-switcher";
import { useLanguage } from "@/hooks/use-language";

export default function ExtensionLandingPage() {
  const { lang } = useLanguage();
  const [copiedInstallCmd, setCopiedInstallCmd] = useState(false);

  return (
    <div className="min-h-screen bg-[#fafbfc] text-zinc-900 select-text selection:bg-zinc-900 selection:text-white">
      {/* Top Header */}
      <header className="sticky top-0 z-40 flex h-16 w-full items-center justify-between border-b border-[#eaecf0] bg-white/95 px-4 sm:px-6 backdrop-blur-md">
        <div className="flex items-center gap-2 sm:gap-3">
          <Link
            href="/"
            className="flex items-center gap-2 sm:gap-2.5 transition-opacity hover:opacity-85"
            title="Kembali ke Beranda"
          >
            <Image
              src="/knowly-emblem-transparent.png"
              alt="Knowly AI Emblem"
              width={32}
              height={32}
              className="h-7 w-7 sm:h-8 sm:w-8 object-contain drop-shadow"
            />
            <span className="font-extrabold text-sm sm:text-base tracking-tight text-zinc-950">
              Knowly AI <span className="text-xs font-semibold text-zinc-500 font-mono hidden xs:inline">Chrome Extension</span>
            </span>
          </Link>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <LanguageSwitcher />
          <Link
            href="/"
            className="flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-2.5 sm:px-3.5 py-1.5 text-xs font-bold text-zinc-700 shadow-2xs hover:bg-zinc-50 hover:text-black transition"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{lang === "en" ? "App" : "Web"}</span>
          </Link>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-[#eaecf0] bg-linear-to-b from-white via-[#fafbfc] to-white py-10 sm:py-20 px-4 sm:px-12">
        <div className="mx-auto max-w-5xl text-center space-y-5 sm:space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-white px-3.5 py-1.5 text-[11px] sm:text-xs font-medium text-zinc-800 shadow-2xs">
            <Chrome className="h-3.5 w-3.5 text-zinc-900 shrink-0" />
            <span className="truncate max-w-[260px] sm:max-w-none">Knowly AI Chrome Extension • Manifest V3</span>
          </div>

          <h1 className="text-3xl sm:text-5xl md:text-6xl font-black tracking-tight text-zinc-950 max-w-3xl mx-auto leading-[1.12]">
            {lang === "en"
              ? "Read, Summarize, and Research Anything on the Web"
              : "Baca, Ringkas, dan Riset Apapun di Web dengan Knowly AI"}
          </h1>

          <p className="text-sm sm:text-lg text-zinc-600 max-w-2xl mx-auto leading-relaxed">
            {lang === "en"
              ? "Bring the power of verified RAG citations, document understanding, and YouTube video copilot directly into your Chrome browser."
              : "Hadirkan kecerdasan analisis dokumen PDF, artikel web publik, dan transkrip video YouTube langsung di tab browser Anda dengan sitasi akurat."}
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2 sm:pt-4">
            <a
              href="/downloads/knowly-chrome-extension.zip"
              download
              className="flex items-center justify-center gap-2 w-full sm:w-auto rounded-2xl bg-zinc-950 px-6 sm:px-7 py-3 sm:py-3.5 text-xs sm:text-sm font-bold text-white shadow-md hover:bg-zinc-800 transition active:scale-95"
            >
              <Download className="h-4 w-4" />
              <span>{lang === "en" ? "Download ZIP Extension" : "Unduh Ekstensi ZIP (.zip)"}</span>
            </a>

            <a
              href="#install-guide"
              className="flex items-center justify-center gap-2 w-full sm:w-auto rounded-2xl border border-zinc-300 bg-white px-6 sm:px-7 py-3 sm:py-3.5 text-xs sm:text-sm font-bold text-zinc-800 shadow-2xs hover:bg-zinc-50 transition active:scale-95"
            >
              <Terminal className="h-4 w-4 text-zinc-500" />
              <span>{lang === "en" ? "Installation Guide" : "Panduan Pasang (3 Langkah)"}</span>
            </a>
          </div>

          {/* Interactive Extension Browser Mockup */}
          <div className="mt-8 sm:mt-12 rounded-2xl sm:rounded-3xl border border-zinc-200/90 bg-white p-3 sm:p-5 shadow-2xl max-w-4xl mx-auto text-left overflow-hidden">
            {/* Browser Header Bar */}
            <div className="flex items-center gap-2 border-b border-zinc-100 pb-3 mb-4">
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="h-2.5 w-2.5 sm:h-3 sm:w-3 rounded-full bg-zinc-300" />
                <span className="h-2.5 w-2.5 sm:h-3 sm:w-3 rounded-full bg-zinc-300" />
                <span className="h-2.5 w-2.5 sm:h-3 sm:w-3 rounded-full bg-zinc-300" />
              </div>
              <div className="flex-1 mx-2 sm:mx-4 rounded-xl bg-zinc-100 px-2.5 sm:px-3.5 py-1 text-[11px] sm:text-xs text-zinc-500 font-mono truncate flex items-center gap-2 min-w-0">
                <Lock className="h-3.5 w-3.5 text-zinc-700 shrink-0" />
                <span className="truncate">https://en.wikipedia.org/wiki/Retrieval-augmented_generation</span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <div className="flex h-6 w-6 sm:h-7 sm:w-7 items-center justify-center rounded-lg bg-zinc-900 text-white text-xs font-bold shadow-2xs">
                  <Image
                    src="/knowly-emblem-transparent.png"
                    alt="Knowly AI"
                    width={18}
                    height={18}
                    className="h-4 w-4 object-contain"
                  />
                </div>
              </div>
            </div>

            {/* Extension Floating Mockup Card */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Web Page View */}
              <div className="md:col-span-2 rounded-2xl bg-zinc-50 p-4 sm:p-5 border border-zinc-200/80 space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold text-zinc-400 uppercase tracking-wide">
                  <span>Halaman Aktif di Browser</span>
                </div>
                <h3 className="text-base sm:text-xl font-bold text-zinc-950 leading-snug">
                  Retrieval-Augmented Generation (RAG) Architecture
                </h3>
                <p className="text-xs text-zinc-600 leading-relaxed">
                  RAG is an AI framework for retrieving facts from an external knowledge base to ground large language models (LLMs) on trustworthy, up-to-date data with auditable source citations...
                </p>
                <div className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-100 border border-zinc-300 px-2.5 py-1 text-[11px] font-semibold text-zinc-900">
                  <MousePointerClick className="h-3 w-3 text-zinc-700 shrink-0" />
                  <span>Sorot teks: &ldquo;Tanya Knowly AI&rdquo;</span>
                </div>
              </div>

              {/* Redesigned Popup Window Mockup */}
              <div className="rounded-2xl border border-zinc-200 bg-white p-3.5 shadow-lg space-y-3">
                {/* Header */}
                <div className="flex items-center justify-between border-b border-zinc-100 pb-2">
                  <div className="flex items-center gap-2 font-bold text-xs text-zinc-950">
                    <Image
                      src="/knowly-emblem-transparent.png"
                      alt="Knowly AI"
                      width={18}
                      height={18}
                      className="h-4 w-4 object-contain"
                    />
                    <span>Knowly AI</span>
                    <span className="font-mono text-[9px] text-zinc-500 bg-zinc-100 px-1.5 py-0.5 rounded">
                      v1.0
                    </span>
                  </div>
                  <span className="text-[10px] text-zinc-500 font-medium">Buka Web &rarr;</span>
                </div>

                {/* Section title */}
                <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                  <span>Tanya Halaman Ini</span>
                  <span className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-zinc-600 truncate max-w-[100px]">
                    wikipedia.org
                  </span>
                </div>

                {/* Quick Prompts */}
                <div className="flex gap-1 overflow-hidden">
                  <span className="rounded-md border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-[10px] text-zinc-600 font-medium">
                    Ringkas Halaman
                  </span>
                  <span className="rounded-md border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-[10px] text-zinc-600 font-medium">
                    Poin Kunci
                  </span>
                </div>

                {/* Input box */}
                <div className="flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-zinc-50/50 px-2.5 py-1.5">
                  <span className="text-[11px] text-zinc-400 flex-1 truncate">
                    Apa keunggulan arsitektur RAG?
                  </span>
                  <div className="flex h-5 w-5 items-center justify-center rounded-md bg-zinc-950 text-white">
                    <ArrowUp className="h-3 w-3" />
                  </div>
                </div>

                {/* Response area */}
                <div className="rounded-xl border border-zinc-200 bg-zinc-50/80 p-2.5 space-y-1.5">
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="font-bold text-zinc-950">Jawaban Knowly AI:</span>
                    <span className="font-mono text-zinc-400 text-[9px]">Terverifikasi</span>
                  </div>
                  <p className="text-[11px] text-zinc-700 leading-relaxed">
                    Berdasarkan dokumen: RAG memadukan pencarian retrieval dengan LLM untuk menghasilkan jawaban faktual dengan rujukan sumber terverifikasi serta menekan risiko halusinasi.
                  </p>
                  <div className="rounded border border-zinc-200 bg-white px-2 py-1 text-[10px] text-zinc-500">
                    <strong>Rujukan:</strong> Retrieval-Augmented Generation (Wikipedia)
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Showcase Grid */}
      <section className="py-12 sm:py-20 px-4 sm:px-12 bg-white">
        <div className="mx-auto max-w-5xl space-y-8 sm:space-y-12">
          <div className="text-center space-y-2">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-zinc-950">
              {lang === "en" ? "Superpowers for Your Everyday Browsing" : "Fitur Unggulan Ekstensi Knowly AI"}
            </h2>
            <p className="text-xs sm:text-sm text-zinc-500 max-w-xl mx-auto">
              {lang === "en"
                ? "Everything you need to research, study, and synthesize knowledge without leaving your active tab."
                : "Semua kemampuan riset dokumen dan sintesis materi tanpa perlu berpindah tab."}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
            <div className="rounded-2xl sm:rounded-3xl border border-zinc-200 bg-[#fafbfc] p-5 sm:p-8 space-y-3 sm:space-y-4 hover:border-zinc-400 transition shadow-xs">
              <div className="flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-xl bg-zinc-950 text-white shadow-xs">
                <Zap className="h-5 w-5 sm:h-6 sm:w-6" />
              </div>
              <h3 className="text-lg sm:text-xl font-bold text-zinc-950">
                {lang === "en" ? "1-Click Page Summarizer" : "Ringkas Artikel Web Seketika"}
              </h3>
              <p className="text-xs sm:text-sm text-zinc-600 leading-relaxed">
                {lang === "en"
                  ? "Instantly extract the core arguments, executive takeaways, and crucial bullet points from long research articles, news, or wiki pages."
                  : "Dapatkan inti tesis, temuan utama, dan poin penting dari artikel panjang, berita, jurnal, atau wiki hanya dengan satu klik."}
              </p>
            </div>

            <div className="rounded-2xl sm:rounded-3xl border border-zinc-200 bg-[#fafbfc] p-5 sm:p-8 space-y-3 sm:space-y-4 hover:border-zinc-400 transition shadow-xs">
              <div className="flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-xl bg-zinc-950 text-white shadow-xs">
                <FileText className="h-5 w-5 sm:h-6 sm:w-6" />
              </div>
              <h3 className="text-lg sm:text-xl font-bold text-zinc-950">
                {lang === "en" ? "PDF Copilot in Browser" : "Tanya Jawab Dokumen PDF Langsung"}
              </h3>
              <p className="text-xs sm:text-sm text-zinc-600 leading-relaxed">
                {lang === "en"
                  ? "Open any online PDF or scientific journal in Chrome and ask specific questions with verified page citations instantly."
                  : "Buka file PDF online atau paper akademik di Chrome dan langsung tanyakan rumus, tabel, serta definisi dengan sitasi halaman."}
              </p>
            </div>

            <div className="rounded-2xl sm:rounded-3xl border border-zinc-200 bg-[#fafbfc] p-5 sm:p-8 space-y-3 sm:space-y-4 hover:border-zinc-400 transition shadow-xs">
              <div className="flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-xl bg-zinc-950 text-white shadow-xs">
                <Play className="h-5 w-5 sm:h-6 sm:w-6" />
              </div>
              <h3 className="text-lg sm:text-xl font-bold text-zinc-950">
                {lang === "en" ? "YouTube Video Transcript Copilot" : "Kuis & Ringkasan Video YouTube"}
              </h3>
              <p className="text-xs sm:text-sm text-zinc-600 leading-relaxed">
                {lang === "en"
                  ? "When watching tutorial or lecture videos on YouTube, extract the transcript and generate study notes or ask specific questions."
                  : "Saat menonton video kuliah atau tutorial di YouTube, ekstrak transkrip dan langsung buat ringkasan atau kuis pemahaman materi."}
              </p>
            </div>

            <div className="rounded-2xl sm:rounded-3xl border border-zinc-200 bg-[#fafbfc] p-5 sm:p-8 space-y-3 sm:space-y-4 hover:border-zinc-400 transition shadow-xs">
              <div className="flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-xl bg-zinc-950 text-white shadow-xs">
                <MousePointerClick className="h-5 w-5 sm:h-6 sm:w-6" />
              </div>
              <h3 className="text-lg sm:text-xl font-bold text-zinc-950">
                {lang === "en" ? "Floating Bubble & Context Menu" : "Bubble Seleksi &amp; Klik Kanan Instan"}
              </h3>
              <p className="text-xs sm:text-sm text-zinc-600 leading-relaxed">
                {lang === "en"
                  ? "Highlight any text on any website to reveal a sleek floating bubble, or right-click to send the selection directly to Knowly AI."
                  : "Cukup sorot kalimat mana saja di web untuk memunculkan tombol melayang 'Tanya Knowly AI', atau gunakan menu klik kanan."}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Installation Guide Section */}
      <section id="install-guide" className="py-12 sm:py-20 px-4 sm:px-12 border-t border-[#eaecf0] bg-[#fafbfc]">
        <div className="mx-auto max-w-4xl space-y-8 sm:space-y-10">
          <div className="text-center space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-zinc-300 bg-white px-3 py-1 text-xs font-bold text-zinc-700">
              <Terminal className="h-3.5 w-3.5 text-zinc-500" />
              <span>Panduan Pemasangan Developer Mode</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-zinc-950">
              {lang === "en" ? "How to Install in 3 Easy Steps" : "Cara Pasang dalam 3 Langkah Mudah"}
            </h2>
            <p className="text-xs sm:text-sm text-zinc-500 max-w-lg mx-auto">
              {lang === "en"
                ? "Install the extension locally in less than 60 seconds without waiting for store approval."
                : "Pasang ekstensi langsung di Google Chrome atau browser berbasis Chromium dalam waktu kurang dari 1 menit."}
            </p>
          </div>

          <div className="space-y-4">
            {/* Step 1 */}
            <div className="flex flex-col sm:flex-row items-start gap-4 rounded-xl sm:rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6 shadow-sm">
              <div className="flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-xl bg-zinc-950 text-white font-bold text-xs sm:text-sm">
                1
              </div>
              <div className="space-y-1 flex-1">
                <h4 className="text-sm font-bold text-zinc-900">
                  Unduh dan Ekstrak Berkas ZIP Ekstensi
                </h4>
                <p className="text-xs text-zinc-500 leading-relaxed">
                  Klik tombol unduh di bawah ini untuk mengunduh berkas ZIP resmi, kemudian ekstrak (unzip) ke dalam folder pilihan Anda (misalnya: <code className="bg-zinc-100 px-1 py-0.5 rounded font-mono">Downloads/knowly-chrome-extension</code>).
                </p>
                <div className="pt-2">
                  <a
                    href="/downloads/knowly-chrome-extension.zip"
                    download
                    className="inline-flex items-center justify-center gap-1.5 w-full sm:w-auto rounded-xl bg-zinc-100 hover:bg-zinc-200 text-zinc-800 px-4 py-2 text-xs font-bold transition shadow-2xs"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Unduh knowly-chrome-extension.zip</span>
                  </a>
                </div>
              </div>
            </div>

            {/* Step 2 */}
            <div className="flex flex-col sm:flex-row items-start gap-4 rounded-xl sm:rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6 shadow-sm">
              <div className="flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-xl bg-zinc-950 text-white font-bold text-xs sm:text-sm">
                2
              </div>
              <div className="space-y-1 flex-1 min-w-0 w-full">
                <h4 className="text-sm font-bold text-zinc-900">
                  Buka Pengaturan Ekstensi Chrome &amp; Aktifkan &ldquo;Developer Mode&rdquo;
                </h4>
                <p className="text-xs text-zinc-500 leading-relaxed">
                  Buka tab baru di browser Chrome Anda dan ketikkan alamat berikut pada address bar:
                </p>
                <div className="flex items-center justify-between rounded-xl bg-zinc-900 text-zinc-200 p-2.5 sm:p-3 font-mono text-xs mt-2 overflow-hidden border border-zinc-800">
                  <span className="truncate mr-2">chrome://extensions</span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText("chrome://extensions");
                      setCopiedInstallCmd(true);
                      setTimeout(() => setCopiedInstallCmd(false), 2000);
                    }}
                    className="text-xs text-zinc-400 hover:text-white shrink-0 font-bold"
                  >
                    {copiedInstallCmd ? "Tersalin!" : "Salin"}
                  </button>
                </div>
                <p className="text-[11px] text-zinc-400 pt-1">
                  Aktifkan toggle switch <strong>&ldquo;Developer mode&rdquo;</strong> di pojok kanan atas layar.
                </p>
              </div>
            </div>

            {/* Step 3 */}
            <div className="flex flex-col sm:flex-row items-start gap-4 rounded-xl sm:rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6 shadow-sm">
              <div className="flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-xl bg-zinc-950 text-white font-bold text-xs sm:text-sm">
                3
              </div>
              <div className="space-y-1 flex-1">
                <h4 className="text-sm font-bold text-zinc-900">
                  Klik &ldquo;Load Unpacked&rdquo; dan Pilih Folder Ekstrak
                </h4>
                <p className="text-xs text-zinc-500 leading-relaxed">
                  Klik tombol <strong>&ldquo;Load unpacked&rdquo;</strong> di pojok kiri atas, lalu arahkan ke folder ekstensi yang sudah diekstrak pada Langkah 1. Ikon Knowly AI akan seketika muncul di toolbar browser Anda!
                </p>
              </div>
            </div>

            {/* Trust Badges - Placed directly below Step 3 */}
            <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6 pt-3 text-[11px] sm:text-xs text-zinc-500">
              <span className="flex items-center gap-1.5 font-medium text-zinc-700">
                <CheckCircle2 className="h-4 w-4 text-zinc-900" /> 100% Free &amp; Open
              </span>
              <span className="flex items-center gap-1.5 font-medium text-zinc-700">
                <ShieldCheck className="h-4 w-4 text-zinc-900" /> Zero Document Retention
              </span>
              <span className="flex items-center gap-1.5 font-medium text-zinc-700">
                <Zap className="h-4 w-4 text-zinc-900" /> Real-Time RAG Intelligence
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ASCII Logo & Global Footer */}
      <AsciiLogoShowcase />
      <Footer />
    </div>
  );
}
