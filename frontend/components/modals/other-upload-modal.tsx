"use client";

import { Check, FileText, Globe, Loader2, Play, UploadCloud, X } from "lucide-react";
import { useState } from "react";
import { api, ApiError } from "@/lib/api";

type ImportType = "web" | "youtube" | "file";

export function OtherUploadModal({
  isOpen,
  onClose,
  onUploaded,
}: {
  isOpen: boolean;
  onClose: () => void;
  onUploaded?: () => void;
}) {
  const [tab, setTab] = useState<ImportType>("web");
  const [url, setUrl] = useState("");
  const [customName, setCustomName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  if (!isOpen) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!url.trim()) {
      setError("Silakan masukkan tautan yang valid.");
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
      setError(err instanceof ApiError ? err.message : "Gagal mengimpor konten dari tautan.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 animate-in fade-in duration-150 select-none">
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-label="Impor Tautan Web & YouTube"
        className="relative z-10 w-full max-w-lg rounded-2xl border border-zinc-200 bg-white p-6 shadow-2xl animate-in zoom-in-95 duration-150"
      >
        <div className="flex items-start justify-between border-b border-zinc-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-700 border border-amber-200">
              <Globe className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-zinc-900">Impor Link Web & Media</h2>
              <p className="text-xs text-zinc-500">Tanya jawab dari artikel web, transkrip video YouTube, dan berkas online</p>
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

        {/* Import Source Mode Selector */}
        <div className="mt-4 flex rounded-xl bg-zinc-100 p-1 text-xs font-semibold">
          <button
            type="button"
            onClick={() => {
              setTab("web");
              setError(null);
            }}
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2 transition-all ${
              tab === "web" ? "bg-white text-zinc-950 shadow-xs font-bold" : "text-zinc-600 hover:text-zinc-900"
            }`}
          >
            <Globe className="h-3.5 w-3.5 text-blue-600" />
            <span>Link Web / Artikel</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setTab("youtube");
              setError(null);
            }}
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2 transition-all ${
              tab === "youtube" ? "bg-white text-zinc-950 shadow-xs font-bold" : "text-zinc-600 hover:text-zinc-900"
            }`}
          >
            <Play className="h-3.5 w-3.5 text-red-600 fill-red-600" />
            <span>Link YouTube</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setTab("file");
              setError(null);
            }}
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2 transition-all ${
              tab === "file" ? "bg-white text-zinc-950 shadow-xs font-bold" : "text-zinc-600 hover:text-zinc-900"
            }`}
          >
            <FileText className="h-3.5 w-3.5 text-amber-600" />
            <span>Direct PDF / Word</span>
          </button>
        </div>

        {success ? (
          <div className="py-8 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 mb-3 animate-in zoom-in-90">
              <Check className="h-6 w-6" />
            </div>
            <p className="font-bold text-sm text-zinc-900">Konten Berhasil Diimpor!</p>
            <p className="mt-1 text-xs text-zinc-500">File telah diindeks dan siap didiskusikan dengan AI.</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            {error && (
              <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-600 font-medium">
                {error}
              </div>
            )}

            <div>
              <label htmlFor="import-url" className="block text-xs font-semibold text-zinc-700 mb-1.5">
                {tab === "youtube"
                  ? "Tautan Video YouTube"
                  : tab === "web"
                  ? "Tautan Halaman Web / Artikel"
                  : "URL Berkas Dokumen (PDF, Word, PPTX)"}
              </label>
              <input
                id="import-url"
                type="url"
                required
                placeholder={
                  tab === "youtube"
                    ? "https://www.youtube.com/watch?v=dQw4w9WgXcQ atau youtu.be/..."
                    : tab === "web"
                    ? "https://id.wikipedia.org/wiki/Kecerdasan_buatan atau blog/berita"
                    : "https://example.com/laporan-tahunan.pdf"
                }
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                className="w-full rounded-xl border border-zinc-300 bg-zinc-50/50 px-3.5 py-2.5 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-black focus:bg-white focus:outline-none focus:ring-1 focus:ring-black"
              />
              <p className="mt-1 text-[11px] text-zinc-400">
                {tab === "youtube"
                  ? "Knowly AI akan otomatis mengekstrak transkrip dan inti pembahasan video agar bisa langsung ditanyakan."
                  : tab === "web"
                  ? "AI akan membaca struktur teks artikel dan membagi menjadi materi yang siap dianalisis."
                  : "Mendukung tautan langsung berkas PDF, DOCX, atau PPTX publik."}
              </p>
            </div>

            <div>
              <label htmlFor="other-filename" className="block text-xs font-semibold text-zinc-700 mb-1.5">
                Judul / Nama Ruang Kerja (Opsional)
              </label>
              <input
                id="other-filename"
                type="text"
                placeholder={tab === "youtube" ? "contoh: Kuliah Fisika Kuantum Part 1" : "contoh: Ringkasan AI 2026"}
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
                <span>{loading ? "Memproses…" : "Mulai Analisis"}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
