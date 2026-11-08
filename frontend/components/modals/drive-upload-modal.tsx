"use client";

import { Check, Loader2, X } from "lucide-react";
import { useState } from "react";
import { api, ApiError } from "@/lib/api";

function GoogleDriveIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m14 3.5 6 10.4h-5.2L9.2 3.5H14z" />
      <path d="M4 19.5h16l-3-5.2H4l3 5.2z" />
      <path d="M1.5 14.3 7.5 3.9l3 5.2-6 10.4-3-5.2z" />
    </svg>
  );
}

export function DriveUploadModal({
  isOpen,
  onClose,
  onUploaded,
}: {
  isOpen: boolean;
  onClose: () => void;
  onUploaded?: () => void;
}) {
  const [url, setUrl] = useState("");
  const [customName, setCustomName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  if (!isOpen) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!url.trim()) {
      setError("Silakan masukkan tautan Google Drive.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await api.uploadFromUrl(url.trim(), customName.trim() || undefined);
      setSuccess(true);
      setTimeout(() => {
        setSuccess(false);
        setUrl("");
        setCustomName("");
        onClose();
        onUploaded?.();
      }, 1200);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Gagal mengimpor file dari Google Drive.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 animate-in fade-in duration-150 select-none">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Dialog */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Tambahkan dari Google Drive"
        className="relative z-10 w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-6 shadow-2xl animate-in zoom-in-95 duration-150"
      >
        <div className="flex items-start justify-between border-b border-zinc-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-700 border border-amber-200">
              <GoogleDriveIcon className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-zinc-900">Tambahkan dari Drive</h2>
              <p className="text-xs text-zinc-500">Impor dokumen PDF publik dari Google Drive</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {success ? (
          <div className="py-8 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 mb-3 animate-in zoom-in-90">
              <Check className="h-6 w-6" />
            </div>
            <p className="font-bold text-sm text-zinc-900">Dokumen Berhasil Ditambahkan!</p>
            <p className="mt-1 text-xs text-zinc-500">File sedang dianalisis dan siap digunakan.</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            {error && (
              <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-600 font-medium">
                {error}
              </div>
            )}

            <div>
              <label htmlFor="drive-url" className="block text-xs font-semibold text-zinc-700 mb-1.5">
                Tautan Berbagi Google Drive (PDF)
              </label>
              <input
                id="drive-url"
                type="url"
                required
                placeholder="https://drive.google.com/file/d/..."
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                className="w-full rounded-xl border border-zinc-300 bg-zinc-50/50 px-3.5 py-2.5 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-black focus:bg-white focus:outline-none focus:ring-1 focus:ring-black"
              />
              <p className="mt-1 text-[11px] text-zinc-400">
                Pastikan akses berkas Google Drive disetel ke &quot;Siapa saja yang memiliki link&quot;.
              </p>
            </div>

            <div>
              <label htmlFor="custom-filename" className="block text-xs font-semibold text-zinc-700 mb-1.5">
                Nama Dokumen (Opsional)
              </label>
              <input
                id="custom-filename"
                type="text"
                placeholder="contoh: Materi-Kuliah.pdf"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                className="w-full rounded-xl border border-zinc-300 bg-zinc-50/50 px-3.5 py-2.5 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-black focus:bg-white focus:outline-none focus:ring-1 focus:ring-black"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-zinc-100">
              <button
                type="button"
                onClick={onClose}
                disabled={loading}
                className="rounded-xl border border-zinc-200 px-4 py-2 text-xs font-semibold text-zinc-600 hover:bg-zinc-50"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={loading || !url.trim()}
                className="flex items-center gap-2 rounded-xl bg-black px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-zinc-800 disabled:opacity-50"
              >
                {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>{loading ? "Mengunduh…" : "Impor Dokumen"}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
