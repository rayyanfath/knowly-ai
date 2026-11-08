"use client";

import Image from "next/image";
import Link from "next/link";
import { AsciiLogoShowcase } from "@/components/ascii-logo-showcase";
import { Footer } from "@/components/footer";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#fafbfc] text-zinc-900 select-text selection:bg-blue-600 selection:text-white flex flex-col justify-between">
      {/* Top Header */}
      <header className="sticky top-0 z-30 flex h-16 w-full items-center border-b border-[#eaecf0] bg-white/95 px-6 backdrop-blur-md">
        <div className="flex items-center gap-4">
          <Link
            href="/"
            className="flex items-center gap-2.5 transition-opacity hover:opacity-85"
            title="Kembali ke Beranda Knowly AI"
          >
            <Image
              src="/knowly-emblem-transparent.png"
              alt="Knowly AI Emblem"
              width={32}
              height={32}
              className="h-8 w-8 object-contain drop-shadow"
            />
            <span className="font-extrabold text-base tracking-tight text-zinc-950">
              Knowly AI
            </span>
          </Link>
        </div>
      </header>

      {/* Main Content (Area 404 Diperbesar Maksimal) */}
      <main className="flex-1 flex flex-col items-center justify-center px-6 py-20 sm:py-28 md:py-36 lg:py-44 text-center">
        <div className="mx-auto w-full max-w-4xl space-y-6 sm:space-y-8">
          {/* Angka 404 Ukuran Ekstra Besar */}
          <h1 className="text-9xl sm:text-[12rem] md:text-[15rem] lg:text-[18rem] font-black tracking-tighter leading-none text-zinc-950 select-none">
            404
          </h1>

          {/* Judul Halaman Diperbesar */}
          <div className="space-y-4">
            <h2 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-black tracking-tight text-zinc-950">
              Halaman atau Dokumen Tidak Ditemukan
            </h2>
            <p className="mx-auto max-w-3xl text-base sm:text-lg md:text-xl text-zinc-600 leading-relaxed font-normal">
              Tautan yang Anda tuju mungkin sudah kedaluwarsa, telah dihapus, atau terjadi kesalahan pada penulisan alamat URL. Seluruh dokumen dan data analisis RAG Anda tetap aman.
            </p>
          </div>
        </div>
      </main>

      {/* ASCII Logo Showcase + Footer */}
      <div className="w-full">
        <AsciiLogoShowcase />
        <Footer />
      </div>
    </div>
  );
}
