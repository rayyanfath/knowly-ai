"use client";

import {
  BookOpen,
  ChevronDown,
  FileText,
  HelpCircle,
  Keyboard,
  Mail,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useState } from "react";
import { ResponsiveSheet } from "@/components/ui/responsive-sheet";
import { RAG_CONFIG } from "@/lib/rag-config";

interface HelpModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function HelpModal({ isOpen, onClose }: HelpModalProps) {
  // State for interactive citation demo
  const [demoExpanded, setDemoExpanded] = useState(false);

  return (
    <ResponsiveSheet
      isOpen={isOpen}
      onClose={onClose}
      title="Bantuan"
      subtitle="Panduan singkat tanya jawab PDF"
      maxWidth="480px"
      headerIcon={
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#FFF1D6] text-[#B54708] shadow-2xs">
          <HelpCircle className="h-5 w-5" />
        </div>
      }
      footer={
        <div className="grid grid-cols-2 gap-3 w-full">
          {/* Secondary: Hubungi kami */}
          <a
            href="mailto:support@knowly.ai?subject=Bantuan%20Knowly%20AI"
            className="flex h-[52px] items-center justify-center gap-2 rounded-full border border-[#E4E4E7] bg-white text-sm font-semibold text-[#111113] hover:bg-[#FAFAFA] transition active:scale-98 shadow-xs"
          >
            <Mail className="h-4 w-4 text-[#6B6B73]" />
            <span>Hubungi kami</span>
          </a>

          {/* Primary: Mengerti */}
          <button
            type="button"
            onClick={onClose}
            className="flex h-[52px] items-center justify-center rounded-full bg-[#111113] text-sm font-semibold text-white hover:bg-zinc-800 transition active:scale-98 shadow-xs"
          >
            Mengerti
          </button>
        </div>
      }
    >
      <div className="space-y-4">
        {/* 1. Kartu Tip Sitasi Interaktif (#FFFBEB, border #FBE7A6) */}
        <div className="rounded-[20px] border border-[#FBE7A6] bg-[#FFFBEB] p-4 sm:p-5 space-y-3 shadow-2xs">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4.5 w-4.5 text-[#B54708]" />
            <h3 className="text-sm sm:text-base font-bold text-amber-950">
              Setiap jawaban ada sumbernya
            </h3>
          </div>

          <p className="text-xs sm:text-sm text-amber-900/90 leading-relaxed">
            Knowly AI selalu menyertakan rujukan nomor halaman untuk setiap jawaban.
            Ketuk badge untuk menguji fitur verifikasi:
          </p>

          {/* Demo Interaktif */}
          <div className="rounded-xl border border-amber-300/80 bg-white p-3.5 space-y-2.5">
            <div className="text-xs sm:text-sm text-[#111113] leading-relaxed">
              <span>
                Pembayaran faktur dilakukan paling lambat 30 hari kalender setelah verifikasi disetujui{" "}
              </span>
              <button
                type="button"
                onClick={() => setDemoExpanded(!demoExpanded)}
                aria-expanded={demoExpanded}
                aria-label="Tampilkan pratinjau sumber kutipan halaman 3"
                className="inline-flex items-center gap-1 rounded-full bg-[#FFF1C2] border border-[#F0D77A] text-[#7A4F00] font-bold text-xs px-2.5 py-0.5 hover:bg-[#ffeaa8] transition active:scale-95 shadow-2xs cursor-pointer align-baseline"
              >
                <span>hal. 3</span>
                <span className="text-[10px] text-[#7A4F00]/70 font-normal">
                  {demoExpanded ? "▲" : "▼"}
                </span>
              </button>
            </div>

            {/* Pratinjau PDF Mini saat demoExpanded */}
            {demoExpanded && (
              <div className="rounded-lg border border-amber-200/90 bg-[#FFFDF5] p-3 text-xs space-y-1.5 animate-in fade-in slide-in-from-top-1 duration-150">
                <div className="flex items-center justify-between text-[11px] font-semibold text-amber-900 border-b border-amber-200/60 pb-1.5">
                  <span className="flex items-center gap-1.5 truncate">
                    <FileText className="h-3.5 w-3.5 text-amber-700 shrink-0" />
                    Kontrak Kerja Sama.pdf (Halaman 3)
                  </span>
                  <span className="shrink-0 text-amber-700 font-mono">Kutipan Asli</span>
                </div>
                <p className="text-[#111113] leading-relaxed text-[11px] sm:text-xs">
                  &quot;...Pasal 4 ayat 2:{" "}
                  <mark className="bg-yellow-200 text-zinc-950 px-1 py-0.5 rounded font-medium">
                    Pembayaran faktur dilakukan paling lambat 30 hari kalender setelah verifikasi disetujui
                  </mark>{" "}
                  oleh pihak pertama melalui transfer rekening bank...&quot;
                </p>
              </div>
            )}
          </div>
        </div>

        {/* 2. Tips Cepat (3 baris bernomor untuk pengalaman sentuh) */}
        <div className="rounded-[20px] border border-[#E9E9EC] bg-white p-4 sm:p-5 space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#6B6B73]">
            Tips Cepat
          </h3>

          <div className="space-y-2.5 text-xs sm:text-sm text-[#111113]">
            <div className="flex items-start gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#FAFAFA] border border-[#E4E4E7] text-xs font-bold text-[#111113]">
                1
              </span>
              <p className="leading-relaxed pt-0.5">
                Ketuk <strong className="font-semibold text-amber-950">badge nomor halaman</strong> untuk langsung melompat ke kutipan asli pada dokumen PDF.
              </p>
            </div>

            <div className="flex items-start gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#FAFAFA] border border-[#E4E4E7] text-xs font-bold text-[#111113]">
                2
              </span>
              <p className="leading-relaxed pt-0.5">
                Ketuk <strong className="font-semibold text-[#111113]">ikon chat</strong> di area dokumen untuk meninjau seluruh riwayat percakapan Anda.
              </p>
            </div>

            <div className="flex items-start gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#FAFAFA] border border-[#E4E4E7] text-xs font-bold text-[#111113]">
                3
              </span>
              <p className="leading-relaxed pt-0.5">
                <strong className="font-semibold text-[#111113]">Geser panel ke bawah (swipe down)</strong> untuk menutup dialog dengan cepat di ponsel Anda.
              </p>
            </div>
          </div>
        </div>

        {/* 3. Pintasan Keyboard · Desktop (<details> tertutup, terbuka otomatis di desktop) */}
        <details className="group rounded-[18px] border border-[#E9E9EC] bg-[#FAFAFA] p-4 lg:open [&_summary::-webkit-details-marker]:none">
          <summary className="flex cursor-pointer items-center justify-between text-xs sm:text-sm font-semibold text-[#111113] select-none">
            <div className="flex items-center gap-2">
              <Keyboard className="h-4 w-4 text-[#6B6B73]" />
              <span>Pintasan keyboard · desktop</span>
            </div>
            <ChevronDown className="h-4 w-4 text-[#6B6B73] transition-transform duration-200 group-open:rotate-180" />
          </summary>

          <div className="mt-3.5 grid grid-cols-1 sm:grid-cols-3 gap-2 pt-3 border-t border-[#E9E9EC] text-xs">
            <div className="flex items-center justify-between rounded-xl border border-[#E9E9EC] bg-white p-2.5">
              <span className="text-[#6B6B73]">Kirim</span>
              <kbd className="rounded-md border border-[#E4E4E7] bg-[#FAFAFA] px-2 py-0.5 font-mono text-[11px] font-bold text-[#111113]">
                Enter
              </kbd>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-[#E9E9EC] bg-white p-2.5">
              <span className="text-[#6B6B73]">Baris baru</span>
              <kbd className="rounded-md border border-[#E4E4E7] bg-[#FAFAFA] px-2 py-0.5 font-mono text-[11px] font-bold text-[#111113]">
                Shift+Enter
              </kbd>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-[#E9E9EC] bg-white p-2.5">
              <span className="text-[#6B6B73]">Tutup modal</span>
              <kbd className="rounded-md border border-[#E4E4E7] bg-[#FAFAFA] px-2 py-0.5 font-mono text-[11px] font-bold text-[#111113]">
                Esc
              </kbd>
            </div>
          </div>
        </details>

        {/* 4. Pertanyaan Umum (FAQ) dengan data konfigurasi */}
        <div className="space-y-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#6B6B73] px-1">
            Pertanyaan Umum
          </h3>

          <div className="space-y-2">
            {/* FAQ 1: Batas ukuran PDF */}
            <details className="group rounded-[18px] border border-[#E9E9EC] bg-white p-3.5 sm:p-4 [&_summary::-webkit-details-marker]:none">
              <summary className="flex cursor-pointer items-center justify-between font-semibold text-xs sm:text-sm text-[#111113]">
                <span>Berapa batas ukuran PDF yang didukung?</span>
                <ChevronDown className="h-4 w-4 text-[#6B6B73] transition-transform duration-200 group-open:rotate-180 shrink-0 ml-2" />
              </summary>
              <p className="mt-2 text-xs sm:text-sm text-[#6B6B73] leading-relaxed pt-1 border-t border-[#F1F1F3]">
                Maksimal {RAG_CONFIG.maxFileSizeMb} MB per berkas hingga {RAG_CONFIG.maxPagesPerPdf} halaman per dokumen. Dokumen harus berupa PDF digital yang berisi teks asli agar dapat diindeks dengan akurat.
              </p>
            </details>

            {/* FAQ 2: Keamanan & Privasi */}
            <details className="group rounded-[18px] border border-[#E9E9EC] bg-white p-3.5 sm:p-4 [&_summary::-webkit-details-marker]:none">
              <summary className="flex cursor-pointer items-center justify-between font-semibold text-xs sm:text-sm text-[#111113]">
                <span>Apakah dokumen saya aman dan privat?</span>
                <ChevronDown className="h-4 w-4 text-[#6B6B73] transition-transform duration-200 group-open:rotate-180 shrink-0 ml-2" />
              </summary>
              <p className="mt-2 text-xs sm:text-sm text-[#6B6B73] leading-relaxed pt-1 border-t border-[#F1F1F3]">
                Ya, setiap berkas dan representasi vektor dienkripsi saat transit dan saat disimpan. Seluruh data terisolasi secara ketat per akun dan tidak pernah digunakan untuk melatih model AI publik.
              </p>
            </details>

            {/* FAQ 3: Jawaban tidak ada di dokumen */}
            <details className="group rounded-[18px] border border-[#E9E9EC] bg-white p-3.5 sm:p-4 [&_summary::-webkit-details-marker]:none">
              <summary className="flex cursor-pointer items-center justify-between font-semibold text-xs sm:text-sm text-[#111113]">
                <span>Apa yang terjadi jika jawaban tidak ada di dokumen?</span>
                <ChevronDown className="h-4 w-4 text-[#6B6B73] transition-transform duration-200 group-open:rotate-180 shrink-0 ml-2" />
              </summary>
              <p className="mt-2 text-xs sm:text-sm text-[#6B6B73] leading-relaxed pt-1 border-t border-[#F1F1F3]">
                Knowly AI menerapkan protokol anti-halusinasi: jika konteks dokumen tidak memuat informasi yang Anda tanyakan, sistem akan secara jujur menjawab <span className="font-semibold text-[#111113]">&quot;tidak ditemukan di dokumen&quot;</span> dan tidak akan menebak atau mengarang fakta.
              </p>
            </details>
          </div>
        </div>
      </div>
    </ResponsiveSheet>
  );
}
