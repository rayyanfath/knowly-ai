"use client";

import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FileText,
  Search,
  Sparkles,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { useEffect, useState } from "react";
import { api, ApiError } from "@/lib/api";
import type { DocumentItem } from "@/lib/schemas";

export function DocumentViewer({
  doc,
  activePage,
  onQuickPrompt,
  className = "",
}: {
  doc: DocumentItem;
  activePage: number | null;
  onQuickPrompt?: (prompt: string) => void;
  className?: string;
}) {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [fileText, setFileText] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState<number>(activePage ?? 1);
  const [zoom, setZoom] = useState<number>(100);
  const totalPages = doc.page_count ?? 1;
  const isPdf = /\.pdf$/i.test(doc.filename);
  const isImage = /\.(png|jpe?g|webp|gif|bmp|svg)$/i.test(doc.filename);

  useEffect(() => {
    if (activePage) {
      setCurrentPage(activePage);
    }
  }, [activePage]);

  useEffect(() => {
    const controller = new AbortController();
    let url: string | null = null;
    setError(null);
    setBlobUrl(null);
    setFileText(null);

    api
      .fetchDocumentFile(doc.id, controller.signal)
      .then(async (blob) => {
        url = URL.createObjectURL(blob);
        setBlobUrl(url);
        if (!isPdf) {
          try {
            const txt = await blob.text();
            setFileText(txt);
          } catch {
            /* ignore binary or unreadable text */
          }
        }
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setError(err instanceof ApiError ? err.message : "Tidak dapat memuat dokumen.");
      });

    return () => {
      controller.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, [doc.id, isPdf]);

  function handleZoom(delta: number) {
    setZoom((prev) => Math.max(50, Math.min(200, prev + delta)));
  }

  function handlePage(next: number) {
    const p = Math.max(1, Math.min(totalPages, next));
    setCurrentPage(p);
  }

  return (
    <section
      aria-label="Penampil Dokumen"
      className={`relative flex h-full min-h-0 flex-1 flex-col bg-[#eceff3] ${className}`}
    >
      {/* Top Banner with Gray Theme */}
      <div className="flex h-10 shrink-0 items-center justify-between border-b border-[#d8dce4] bg-[#eceff3] px-4 text-xs">
        <div className="flex items-center gap-1.5 truncate text-zinc-700">
          <FileText className="h-3.5 w-3.5 text-zinc-500" />
          <span>Ask me about</span>
          <span className="font-semibold text-zinc-950 truncate max-w-[200px] sm:max-w-[300px]">
            {doc.filename}
          </span>
        </div>
        {blobUrl && (
          <a
            href={blobUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1 font-semibold text-black underline underline-offset-2 hover:text-zinc-600"
          >
            <span>View Doc</span>
            <ExternalLink className="h-3 w-3" />
          </a>
        )}
      </div>

      {/* Floating Quick Action Selection Toolbar (matching reference: Explain, Summarise, Rewrite) */}
      <div className="pointer-events-none absolute left-1/2 top-14 z-20 -translate-x-1/2">
        <div className="pointer-events-auto flex items-center gap-1.5 rounded-2xl border border-zinc-200/90 bg-white/95 px-1.5 py-1.5 shadow-lg backdrop-blur-sm">
          <button
            type="button"
            onClick={() =>
              onQuickPrompt?.(
                `Jelaskan secara ringkas isi dan konsep utama pada halaman ${currentPage} dari dokumen ini.`
              )
            }
            className="flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold text-zinc-700 transition-all hover:bg-amber-50 hover:text-amber-800 active:scale-95 active:bg-amber-100"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#f5a623]" />
            <span>Explain</span>
          </button>
          <div className="h-5 w-[1px] bg-zinc-200" />
          <button
            type="button"
            onClick={() =>
              onQuickPrompt?.(
                `Buatkan ringkasan poin-poin penting dari dokumen ${doc.filename}.`
              )
            }
            className="rounded-xl px-3.5 py-2 text-xs font-bold text-zinc-700 transition-all hover:bg-amber-50 hover:text-amber-800 active:scale-95 active:bg-amber-100"
          >
            Summarise
          </button>
          <div className="h-5 w-[1px] bg-zinc-200" />
          <button
            type="button"
            onClick={() =>
              onQuickPrompt?.(
                `Tulis ulang dan sederhanakan penjelasan pada halaman ${currentPage} agar mudah dipahami.`
              )
            }
            className="rounded-xl px-3.5 py-2 text-xs font-bold text-zinc-700 transition-all hover:bg-amber-50 hover:text-amber-800 active:scale-95 active:bg-amber-100"
          >
            Rewrite
          </button>
        </div>
      </div>

      {/* PDF View Canvas */}
      <div className="relative min-h-0 flex-1 overflow-hidden p-2 sm:p-4 flex items-center justify-center">
        {error ? (
          <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center text-sm text-red-600">
            <p className="font-semibold">{error}</p>
            <p className="mt-1 text-xs text-red-500">
              Pastikan file dokumen tersedia di server.
            </p>
          </div>
        ) : blobUrl ? (
          <div
            style={{ transform: `scale(${zoom / 100})`, transformOrigin: "top center" }}
            className="h-full w-full max-w-2xl rounded-lg bg-white shadow-md transition-transform duration-150 overflow-hidden"
          >
            {isPdf ? (
              <iframe
                key={`${currentPage}-${blobUrl}`}
                src={`${blobUrl}#page=${currentPage}&toolbar=0&navpanes=0`}
                title={`${doc.filename}, halaman ${currentPage}`}
                className="h-full w-full border-0"
              />
            ) : isImage ? (
              <div className="h-full w-full flex items-center justify-center p-4 bg-zinc-950/5 overflow-auto select-none">
                <img
                  src={blobUrl}
                  alt={doc.filename}
                  className="max-h-full max-w-full object-contain rounded-xl shadow-md"
                />
              </div>
            ) : fileText ? (
              <div className="h-full w-full overflow-auto p-6 font-mono text-xs sm:text-sm text-zinc-800 leading-relaxed whitespace-pre-wrap select-text">
                {fileText}
              </div>
            ) : (
              <iframe
                key={`${currentPage}-${blobUrl}`}
                src={blobUrl}
                title={doc.filename}
                className="h-full w-full border-0"
              />
            )}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center gap-2 text-zinc-400">
            <div className="h-6 w-6 animate-spin rounded-full border-2 border-zinc-400 border-t-transparent" />
            <span className="text-xs">Memuat dokumen…</span>
          </div>
        )}
      </div>

      {/* Bottom Floating Toolbar with Gray Theme */}
      <div className="flex h-12 shrink-0 items-center justify-between border-t border-[#d8dce4] bg-[#eceff3] px-4 text-xs text-zinc-700 select-none">
        {/* Zoom & Search Controls */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            title="Perkecil (-)"
            onClick={() => handleZoom(-10)}
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-white border border-[#d8dce4] hover:bg-zinc-100 text-zinc-700 shadow-2xs"
          >
            <ZoomOut className="h-4 w-4" />
          </button>

          <button
            type="button"
            title="Perbesar (+)"
            onClick={() => handleZoom(10)}
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-white border border-[#d8dce4] hover:bg-zinc-100 text-zinc-700 shadow-2xs"
          >
            <ZoomIn className="h-4 w-4" />
          </button>

          <div className="mx-1 h-4 w-[1px] bg-zinc-300" />

          <button
            type="button"
            title="Cari teks di dokumen"
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-white border border-[#d8dce4] hover:bg-zinc-100 text-zinc-700 shadow-2xs"
          >
            <Search className="h-4 w-4" />
          </button>

          {/* Select a text badge */}
          <div className="hidden sm:flex items-center rounded-md bg-zinc-900 px-2.5 py-1 text-[10px] font-semibold text-white shadow-sm">
            Select a text
          </div>
        </div>

        {/* Page Selector & Indicator */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            title="Halaman Sebelumnya"
            disabled={currentPage <= 1}
            onClick={() => handlePage(currentPage - 1)}
            className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#d8dce4] bg-white hover:bg-zinc-100 disabled:opacity-40 shadow-2xs"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>

          <span className="font-bold text-zinc-900 text-xs">
            Page {currentPage} of {totalPages}
          </span>

          <button
            type="button"
            title="Halaman Selanjutnya"
            disabled={currentPage >= totalPages}
            onClick={() => handlePage(currentPage + 1)}
            className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#d8dce4] bg-white hover:bg-zinc-100 disabled:opacity-40 shadow-2xs"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </section>
  );
}
