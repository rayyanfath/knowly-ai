"use client";

import {
  ArrowLeft,
  Calendar,
  Check,
  Clock,
  Eye,
  Heart,
  MessageSquare,
  Share2,
  Sparkles,
  Zap,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { AsciiLogoShowcase } from "@/components/ascii-logo-showcase";
import { Footer } from "@/components/footer";
import { LanguageSwitcher } from "@/components/language-switcher";
import { useLanguage } from "@/hooks/use-language";
import { BLOG_POSTS } from "@/lib/blog-data";

export default function BlogDetailPage() {
  const params = useParams();
  const slug = params?.slug as string;
  const { lang } = useLanguage();
  const [likes, setLikes] = useState(42);
  const [hasLiked, setHasLiked] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const post = BLOG_POSTS.find((p) => p.slug === slug) ?? BLOG_POSTS[0]!;

  const handleLike = () => {
    if (!hasLiked) {
      setLikes((prev) => prev + 1);
      setHasLiked(true);
    } else {
      setLikes((prev) => prev - 1);
      setHasLiked(false);
    }
  };

  const handleShare = () => {
    if (typeof window !== "undefined") {
      navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    }
  };

  return (
    <div className="min-h-screen bg-[#fafbfc] text-zinc-900 select-text selection:bg-amber-500 selection:text-white">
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
              Knowly AI <span className="text-xs font-semibold text-amber-600 font-mono hidden xs:inline">Article</span>
            </span>
          </Link>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <LanguageSwitcher />
          <Link
            href="/blog"
            className="flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-2.5 sm:px-3.5 py-1.5 text-xs font-bold text-zinc-700 shadow-2xs hover:bg-zinc-50 hover:text-black transition"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{lang === "en" ? "Articles" : "Blog"}</span>
          </Link>
        </div>
      </header>

      {/* Article Hero */}
      <article className="mx-auto max-w-3xl py-8 sm:py-12 px-4 sm:px-8 space-y-6 sm:space-y-8">
        <div className="space-y-3 sm:space-y-4">
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-amber-50 text-amber-800 text-xs font-bold px-3 py-1 border border-amber-200">
              {lang === "en" ? post.categoryLabelEn : post.categoryLabelId}
            </span>
            <span className="text-xs font-bold text-zinc-400">•</span>
            <span className="text-xs text-zinc-500 font-semibold">{post.badge}</span>
          </div>

          <h1 className="text-2xl sm:text-4xl md:text-5xl font-black tracking-tight text-zinc-950 leading-[1.2]">
            {lang === "en" ? post.titleEn : post.titleId}
          </h1>

          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4 pt-3 sm:pt-4 border-b border-zinc-200 pb-4 sm:pb-6 text-xs text-zinc-500">
            <div className="flex items-center gap-2.5 sm:gap-3">
              <div className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full bg-zinc-900 text-white font-bold text-xs sm:text-sm">
                {post.author[0]}
              </div>
              <div>
                <p className="font-bold text-zinc-900 text-xs sm:text-sm">{post.author}</p>
                <p className="text-[10px] sm:text-[11px] text-zinc-400">{post.role}</p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 sm:gap-3 text-[11px] sm:text-xs">
              <span className="flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5 text-zinc-400" />
                {post.date}
              </span>
              <span>•</span>
              <span className="flex items-center gap-1">
                <Clock className="h-3.5 w-3.5 text-zinc-400" />
                {post.readTime}
              </span>
            </div>
          </div>
        </div>

        {/* Lead Excerpt */}
        <p className="text-base sm:text-lg font-medium text-zinc-700 leading-relaxed border-l-4 border-amber-400 pl-3.5 sm:pl-4 py-1 italic bg-amber-50/30 rounded-r-xl">
          &ldquo;{lang === "en" ? post.excerptEn : post.excerptId}&rdquo;
        </p>

        {/* Article Body Content */}
        <div className="prose prose-zinc max-w-none text-xs sm:text-base leading-relaxed space-y-4 sm:space-y-6 text-zinc-800">
          <h2 className="text-lg sm:text-2xl font-black text-zinc-950 pt-2 sm:pt-4">
            1. Pergeseran Paradigma: Mengapa AI Butuh Bukti Empiris
          </h2>
          <p>
            Dalam beberapa tahun terakhir, ketergantungan terhadap Large Language Models (LLM) murni tanpa konteks retrieval terbukti berisiko tinggi bagi sektor pendidikan, riset akademik, dan pengambilan keputusan hukum. Halusinasi—fenomena di mana AI mengarang fakta dengan nada sangat meyakinkan—menjadi penghalang terbesar adopsi enterprise.
          </p>
          <p>
            Di sinilah arsitektur <strong>Retrieval-Augmented Generation (RAG)</strong> hadir sebagai penyelamat. Dengan mengaitkan setiap token jawaban pada embedding vektor potongan dokumen nyata, sistem dapat memberikan jaminan bahwa apa yang dikatakan model bersumber dari teks yang dapat diverifikasi secara fisik hingga nomor halaman aslinya.
          </p>

          <h2 className="text-lg sm:text-2xl font-black text-zinc-950 pt-2 sm:pt-4">
            2. Dari Pencarian Pasif ke Penalaran Multi-Hop (Agentic RAG)
          </h2>
          <p>
            Generasi pertama RAG hanya mencari 3 hingga 5 potongan teks paling mirip menggunakan cosine similarity. Namun, pertanyaan penelitian tingkat lanjut sering kali menuntut korelasi antar-bab yang terpisah jauh:
          </p>
          <ul className="list-disc pl-5 space-y-1.5 text-zinc-700">
            <li>Menghubungkan metodologi di Bab 3 dengan analisis varians statistik di Bab 4.</li>
            <li>Membandingkan klausul wanprestasi pada Kontrak Bagian A dengan rincian ganti rugi di Lampiran C.</li>
            <li>Menyusun tabel komparasi biaya multi-tahun dari laporan keuangan tahunan 100+ halaman.</li>
          </ul>
          <p>
            Knowly AI menerapkan arsitektur <strong>Multi-Agent Router</strong> yang secara otomatis memecah pertanyaan rumit menjadi sub-pertanyaan terarah, melakukan perankingan ulang (re-ranking), dan menyatukan sitasi halaman ke dalam satu narasi yang kohesif.
          </p>

          <h2 className="text-lg sm:text-2xl font-black text-zinc-950 pt-2 sm:pt-4">
            3. Dampak Terhadap Produktivitas Akademik & Mahasiswa
          </h2>
          <p>
            Bagi mahasiswa dan peneliti independen, waktu terbesar sering kali habis bukan saat menulis, melainkan saat membaca literatur awal (literature review). Dengan fitur seperti kuis otomatis, pembuatan kartu ingat (flashcard), dan pengekstrakan peta konsep (mind mapping), waktu sintesis dapat dipangkas hingga 70% tanpa mengorbankan kedalaman pemahaman materi.
          </p>

          <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-4 sm:p-6 my-4 sm:my-6 text-center space-y-3">
            <h3 className="font-extrabold text-sm sm:text-base text-zinc-950">
              Ingin Menguji Teori Ini Langsung pada Dokumen Anda?
            </h3>
            <p className="text-xs text-zinc-600 max-w-md mx-auto">
              Unggah jurnal ilmiah, laporan, atau slide kuliah Anda ke Knowly AI dan rasakan pengalaman tanya jawab dokumen dengan sitasi halaman instan.
            </p>
            <Link
              href="/"
              className="inline-flex items-center justify-center gap-2 w-full sm:w-auto rounded-xl bg-black px-6 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-zinc-800 transition"
            >
              <Zap className="h-3.5 w-3.5 text-amber-400" />
              <span>Buka Ruang Kerja Knowly AI</span>
            </Link>
          </div>
        </div>

        {/* Floating Social & Reaction Bar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between border-t border-b border-zinc-200 py-3 sm:py-4 my-6 sm:my-8 gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleLike}
              className={`flex-1 sm:flex-none flex items-center justify-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition ${
                hasLiked
                  ? "bg-rose-50 text-rose-600 border border-rose-200"
                  : "bg-white text-zinc-700 border border-zinc-200 hover:bg-zinc-50"
              }`}
            >
              <Heart className={`h-4 w-4 ${hasLiked ? "fill-rose-500" : ""}`} />
              <span>{likes} Suka</span>
            </button>

            <button
              type="button"
              onClick={handleShare}
              className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 rounded-full bg-white text-zinc-700 border border-zinc-200 px-4 py-2 text-xs font-bold hover:bg-zinc-50 transition"
            >
              {copiedLink ? <Check className="h-4 w-4 text-emerald-600" /> : <Share2 className="h-4 w-4" />}
              <span>{copiedLink ? "Link Tersalin!" : "Bagikan"}</span>
            </button>
          </div>

          <Link
            href="/blog"
            className="text-xs font-bold text-zinc-500 hover:text-black transition text-center sm:text-right"
          >
            ← Kembali ke Semua Artikel
          </Link>
        </div>
      </article>

      {/* ASCII Logo Showcase & Global Footer */}
      <AsciiLogoShowcase />
      <Footer />
    </div>
  );
}
