"use client";

import { UploadCloud, X } from "lucide-react";
import { useEffect } from "react";
import { UploadZone } from "@/components/upload-zone";

interface UploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUploaded?: () => void;
}

export function UploadModal({ isOpen, onClose, onUploaded }: UploadModalProps) {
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
        aria-label="Unggah Dokumen PDF"
        className="relative z-10 w-full max-w-lg rounded-2xl border border-[#e4e7ec] bg-white p-6 shadow-2xl animate-in zoom-in-95 duration-150"
      >
        {/* Header */}
        <div className="flex items-start justify-between border-b border-[#eaecf0] pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#f5a623]/20 text-[#f5a623]">
              <UploadCloud className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-zinc-900">Unggah Dokumen</h2>
              <p className="text-xs text-zinc-500">
                Pilih atau seret berkas (Gambar PNG/JPG, PDF, Word, TXT, MD, CSV, JSON) untuk diproses RAG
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

        {/* Upload Zone Area */}
        <div className="mt-5">
          <UploadZone
            onUploaded={() => {
              onUploaded?.();
              onClose();
            }}
          />
        </div>

        {/* Footer info */}
        <div className="mt-5 border-t border-[#eaecf0] pt-3 text-center">
          <p className="text-[11px] text-zinc-400">
            Teks dokumen akan dipotong menjadi potongan semantik dan diindeks secara otomatis.
          </p>
        </div>
      </div>
    </div>
  );
}
