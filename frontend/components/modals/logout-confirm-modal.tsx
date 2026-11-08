"use client";

import { AlertTriangle, LogOut, X } from "lucide-react";
import { useEffect } from "react";

interface LogoutConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  userEmail?: string;
}

export function LogoutConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  userEmail,
}: LogoutConfirmModalProps) {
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
        aria-label="Konfirmasi Keluar Akun"
        className="relative z-10 w-full max-w-sm rounded-2xl border border-[#e4e7ec] bg-white p-6 shadow-2xl animate-in zoom-in-95 duration-150 text-center"
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 flex h-7 w-7 items-center justify-center rounded-lg text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 transition"
          title="Tutup dialog"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Warning Icon */}
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-red-100 text-red-600 ring-8 ring-red-50">
          <LogOut className="h-6 w-6" />
        </div>

        {/* Title & Description */}
        <h3 className="mt-4 text-base font-bold text-zinc-900">
          Keluar dari Knowly AI?
        </h3>
        <p className="mt-2 text-xs leading-relaxed text-zinc-500">
          Sesi untuk <span className="font-semibold text-zinc-800">{userEmail || "akun Anda"}</span> akan diakhiri. Anda perlu memasukkan email dan password kembali untuk mengakses dokumen dan riwayat chat Anda.
        </p>

        {/* Action Buttons */}
        <div className="mt-6 flex items-center gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-xl border border-zinc-200 bg-white py-2.5 text-xs font-semibold text-zinc-700 shadow-2xs hover:bg-zinc-50 transition"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onConfirm();
            }}
            className="flex-1 rounded-xl bg-red-600 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-red-700 transition active:scale-98"
          >
            Ya, Keluar
          </button>
        </div>
      </div>
    </div>
  );
}
