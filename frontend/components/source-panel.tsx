"use client";

import { X } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { api, ApiError } from "@/lib/api";
import type { ChatMessage, Citation } from "@/lib/schemas";
import { cn } from "@/lib/utils";

export interface SelectedSource {
  message: ChatMessage;
  citation: Citation;
}

export function SourcePanel({
  documentId,
  selected,
  onSelect,
  onClose,
}: {
  documentId: string;
  selected: SelectedSource;
  onSelect: (citation: Citation) => void;
  onClose: () => void;
}) {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  // The PDF endpoint needs the bearer token, so fetch it as a blob and show that.
  useEffect(() => {
    const controller = new AbortController();
    let url: string | null = null;
    setError(null);
    setBlobUrl(null);
    api
      .fetchDocumentFile(documentId, controller.signal)
      .then((blob) => {
        url = URL.createObjectURL(blob);
        setBlobUrl(url);
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setError(err instanceof ApiError ? err.message : "Tidak dapat memuat PDF.");
      });
    return () => {
      controller.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, [documentId, attempt]);

  const { citation, message } = selected;

  return (
    <section aria-label="Sumber jawaban" className="flex h-full min-h-0 flex-col bg-background">
      <header className="flex items-start justify-between gap-3 border-b border-border px-4 py-3">
        <div className="min-w-0">
          <h2 className="truncate text-sm font-semibold">{citation.document_name}</h2>
          <div className="mt-2 flex flex-wrap gap-1.5" role="tablist" aria-label="Halaman yang dikutip">
            {message.citations.map((c) => (
              <button
                key={c.source_id}
                role="tab"
                aria-selected={c.source_id === citation.source_id}
                onClick={() => onSelect(c)}
                className={cn(
                  "rounded-t-md border border-b-2 px-2 py-0.5 text-xs font-medium",
                  c.source_id === citation.source_id
                    ? "border-accent bg-accent text-accent-foreground"
                    : "border-border border-b-accent bg-accent-soft text-accent hover:border-accent",
                )}
              >
                hal. {c.page_number}
              </button>
            ))}
          </div>
        </div>
        <Button variant="ghost" size="icon" onClick={onClose} aria-label="Tutup panel sumber">
          <X className="h-4 w-4" aria-hidden />
        </Button>
      </header>

      <blockquote className="border-b border-border bg-surface px-4 py-3 text-sm">
        <p className="mb-1 text-xs text-muted">Kutipan dari halaman {citation.page_number}</p>
        <p className="font-serif leading-relaxed">{citation.snippet}</p>
      </blockquote>

      <div className="min-h-0 flex-1">
        {error ? (
          <div role="alert" className="m-4 rounded-md bg-danger-soft px-3 py-2 text-sm text-danger">
            {error}{" "}
            <button className="font-medium underline underline-offset-2" onClick={() => setAttempt((n) => n + 1)}>
              Coba lagi
            </button>
          </div>
        ) : blobUrl ? (
          // key forces a reload so the viewer jumps to the new page.
          <iframe
            key={citation.page_number}
            src={`${blobUrl}#page=${citation.page_number}`}
            title={`${citation.document_name}, halaman ${citation.page_number}`}
            className="h-full w-full border-0"
          />
        ) : (
          <p role="status" className="p-4 text-sm text-muted">Memuat PDF…</p>
        )}
      </div>
    </section>
  );
}
