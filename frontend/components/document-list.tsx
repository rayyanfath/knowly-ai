"use client";

import { FileText } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { api, ApiError } from "@/lib/api";
import { formatBytes } from "@/lib/format";
import { useLanguage } from "@/hooks/use-language";
import type { DocumentItem } from "@/lib/schemas";

function Row({
  doc,
  onChanged,
  onSelectDoc,
}: {
  doc: DocumentItem;
  onChanged: () => void;
  onSelectDoc?: (doc: DocumentItem) => void;
}) {
  const { t, formatDate } = useLanguage();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function remove() {
    setBusy(true);
    setError(null);
    try {
      await api.deleteDocument(doc.id);
      onChanged();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Gagal menghapus dokumen.");
      setBusy(false);
      setConfirming(false);
    }
  }

  return (
    <li className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-3.5 sm:px-4 sm:py-3.5 transition-colors hover:bg-zinc-50/70 rounded-xl">
      <div className="flex items-start sm:items-center gap-3 min-w-0 w-full sm:w-auto sm:flex-1">
        {/* PDF / Document File Icon Badge */}
        <div className="flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600 border border-red-100 shadow-2xs mt-0.5 sm:mt-0">
          <FileText className="h-4.5 w-4.5 sm:h-5 sm:w-5" />
        </div>

        <div className="min-w-0 flex-1">
          <Link
            href={`/documents/${doc.id}`}
            className="block truncate font-semibold text-sm text-zinc-900 hover:text-black hover:underline"
          >
            {doc.filename}
          </Link>
          <div className="mt-0.5 flex items-center gap-1.5 text-xs text-zinc-500 overflow-hidden whitespace-nowrap">
            <span>{formatBytes(doc.size_bytes)}</span>
            <span>•</span>
            <span>{doc.page_count ? `${doc.page_count} ${t("doc.pages")}` : t("nav.documents")}</span>
            <span>•</span>
            <span className="truncate">{t("doc.uploaded_at", { date: formatDate(doc.created_at) })}</span>
          </div>
          {doc.status === "failed" && doc.error_message && (
            <p className="mt-1 text-xs text-red-600 font-medium">{doc.error_message}</p>
          )}
          {error && (
            <p role="alert" className="mt-1 text-xs text-red-600 font-medium">
              {error}
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between sm:justify-end gap-2 sm:gap-3 w-full sm:w-auto pt-2 sm:pt-0 border-t border-zinc-100 sm:border-0">
        <StatusBadge status={doc.status} />

        {confirming ? (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={remove}
              disabled={busy}
              className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white shadow-2xs hover:bg-red-700 disabled:opacity-50"
            >
              {busy ? t("doc.uploading") : t("doc.confirm_delete")}
            </button>
            <button
              type="button"
              onClick={() => setConfirming(false)}
              disabled={busy}
              className="rounded-lg border border-zinc-200 px-3 py-1.5 text-xs font-semibold text-zinc-600 hover:bg-zinc-100 disabled:opacity-50"
            >
              {t("doc.cancel")}
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-1.5 sm:gap-2">
            {onSelectDoc && doc.status === "ready" && (
              <button
                type="button"
                onClick={() => onSelectDoc(doc)}
                className="rounded-full border border-zinc-300 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-800 shadow-2xs hover:bg-zinc-50 active:scale-95 transition-all"
              >
                {t("doc.ask")}
              </button>
            )}
            <Link
              href={`/documents/${doc.id}`}
              className={`rounded-full px-3.5 sm:px-4 py-1.5 text-xs font-semibold shadow-xs transition-all active:scale-95 whitespace-nowrap ${
                doc.status === "ready"
                  ? "bg-black text-white hover:bg-zinc-800"
                  : "border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50"
              }`}
            >
              {doc.status === "ready" ? t("doc.open_full") : "Status"}
            </Link>
            <button
              type="button"
              onClick={() => setConfirming(true)}
              aria-label={`Hapus ${doc.filename}`}
              className="rounded-lg px-2 py-1.5 text-xs font-medium text-zinc-400 hover:bg-red-50 hover:text-red-600"
            >
              {t("common.delete")}
            </button>
          </div>
        )}
      </div>
    </li>
  );
}

export function DocumentList({
  items,
  onChanged,
  filtered,
  onSelectDoc,
}: {
  items: DocumentItem[];
  onChanged: () => void;
  filtered: boolean;
  onSelectDoc?: (doc: DocumentItem) => void;
}) {
  if (items.length === 0) {
    return (
      <div className="rounded-lg border border-border px-6 py-12 text-center">
        <p className="font-medium">{filtered ? "Tidak ada dokumen yang cocok" : "Belum ada dokumen"}</p>
        <p className="mt-1 text-sm text-muted">
          {filtered ? "Ubah kata kunci atau filter status." : "Unggah PDF pertama Anda untuk mulai bertanya."}
        </p>
      </div>
    );
  }
  return (
    <ul className="divide-y divide-border rounded-lg border border-border">
      {items.map((doc) => (
        <Row key={doc.id} doc={doc} onChanged={onChanged} onSelectDoc={onSelectDoc} />
      ))}
    </ul>
  );
}
