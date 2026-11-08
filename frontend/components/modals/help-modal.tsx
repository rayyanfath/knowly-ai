"use client";

import {
  BookOpen,
  CheckCircle2,
  HelpCircle,
  Keyboard,
  ShieldCheck,
  X,
} from "lucide-react";
import { useEffect } from "react";

interface HelpModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function HelpModal({ isOpen, onClose }: HelpModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 animate-in fade-in duration-150 select-none">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-xs transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Modal Dialog */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Bantuan & Panduan Penggunaan"
        className="relative z-10 w-full max-w-xl max-h-[85vh] flex flex-col rounded-2xl border border-[#e4e7ec] bg-white p-6 shadow-2xl animate-in zoom-in-95 duration-150"
      >
        {/* Header */}
        <div className="flex items-start justify-between border-b border-[#eaecf0] pb-4 shrink-0">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#f5a623]/20 text-[#f5a623]">
              <HelpCircle className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-zinc-900">Pusat Bantuan & Panduan</h2>
              <p className="text-xs text-zinc-500">
                Cara menggunakan fitur tanya jawab berbasis dokumen RAG Knowly AI
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 transition"
            title="Tutup dialog"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="min-h-0 flex-1 overflow-y-auto py-4 space-y-5 pr-1">
          {/* Section 1: Cara Kerja Sitasi */}
          <div className="rounded-xl border border-amber-200/60 bg-amber-50/40 p-4">
            <h3 className="flex items-center gap-2 text-xs font-bold text-amber-900">
              <ShieldCheck className="h-4 w-4 text-amber-600" />
              <span>Verifikasi Halaman & Anti-Halusinasi</span>
            </h3>
            <p className="mt-1 text-xs text-amber-800/90 leading-relaxed">
              Setiap klaim fakta yang dijawab oleh Knowly AI dilengkapi dengan badge sitasi pill kuning seperti{" "}
              <span className="inline-block rounded-md bg-amber-100 px-1.5 py-0.5 font-bold text-amber-900 border border-amber-300">
                hal. 3
              </span>
              . Klik badge tersebut untuk langsung memindahkan tampilan PDF Anda ke halaman dan kalimat sumber aslinya.
            </p>
          </div>

          {/* Section 2: Pintasan Keyboard */}
          <div>
            <h3 className="flex items-center gap-2 text-xs font-bold text-zinc-900 mb-2.5">
              <Keyboard className="h-4 w-4 text-zinc-500" />
              <span>Pintasan Keyboard (Shortcuts)</span>
            </h3>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="flex items-center justify-between rounded-xl border border-[#e4e7ec] bg-zinc-50/60 p-2.5">
                <span className="text-zinc-600">Kirim Pertanyaan</span>
                <kbd className="rounded-md border border-zinc-300 bg-white px-2 py-0.5 font-mono text-[11px] font-semibold text-zinc-800 shadow-2xs">
                  Enter
                </kbd>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-[#e4e7ec] bg-zinc-50/60 p-2.5">
                <span className="text-zinc-600">Baris Baru di Chat</span>
                <kbd className="rounded-md border border-zinc-300 bg-white px-2 py-0.5 font-mono text-[11px] font-semibold text-zinc-800 shadow-2xs">
                  Shift + Enter
                </kbd>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-[#e4e7ec] bg-zinc-50/60 p-2.5">
                <span className="text-zinc-600">Tutup Dialog / Drawer</span>
                <kbd className="rounded-md border border-zinc-300 bg-white px-2 py-0.5 font-mono text-[11px] font-semibold text-zinc-800 shadow-2xs">
                  Escape
                </kbd>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-[#e4e7ec] bg-zinc-50/60 p-2.5">
                <span className="text-zinc-600">Buka Riwayat Chat</span>
                <kbd className="rounded-md border border-zinc-300 bg-white px-2 py-0.5 font-mono text-[11px] font-semibold text-zinc-800 shadow-2xs">
                  Ikon Chat (AI)
                </kbd>
              </div>
            </div>
          </div>

          {/* Section 3: FAQ */}
          <div>
            <h3 className="flex items-center gap-2 text-xs font-bold text-zinc-900 mb-2.5">
              <BookOpen className="h-4 w-4 text-zinc-500" />
              <span>Pertanyaan yang Sering Diajukan (FAQ)</span>
            </h3>
            <div className="space-y-2 text-xs">
              <details className="group rounded-xl border border-[#e4e7ec] p-3 [&_summary::-webkit-details-marker]:none">
                <summary className="flex cursor-pointer items-center justify-between font-semibold text-zinc-800">
                  <span>Berapa batas ukuran PDF yang didukung?</span>
                  <span className="text-zinc-400 group-open:rotate-180 transition">▾</span>
                </summary>
                <p className="mt-2 text-zinc-600 leading-relaxed text-[11px]">
                  Maksimal 20 MB per berkas PDF. Dokumen harus berupa PDF digital yang berisi teks asli (bukan gambar hasil scan tanpa OCR).
                </p>
              </details>

              <details className="group rounded-xl border border-[#e4e7ec] p-3 [&_summary::-webkit-details-marker]:none">
                <summary className="flex cursor-pointer items-center justify-between font-semibold text-zinc-800">
                  <span>Apakah dokumen saya aman dan privat?</span>
                  <span className="text-zinc-400 group-open:rotate-180 transition">▾</span>
                </summary>
                <p className="mt-2 text-zinc-600 leading-relaxed text-[11px]">
                  Ya, setiap dokumen dan potongan teks terisolasi secara ketat berdasarkan User ID Anda menggunakan Row Level Isolation di basis data PostgreSQL Supabase.
                </p>
              </details>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-4 flex justify-end border-t border-[#eaecf0] pt-4 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-black px-5 py-2 text-xs font-semibold text-white hover:bg-zinc-800 transition"
          >
            Mengerti
          </button>
        </div>
      </div>
    </div>
  );
}
