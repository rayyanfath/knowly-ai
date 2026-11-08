"use client";

import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import type { DocumentStatus } from "@/lib/schemas";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/hooks/use-language";

const CONFIG: Record<DocumentStatus, { key: string; fallback: string; className: string; dot: string }> = {
  uploading: { key: "doc.status_uploading", fallback: "Mengunggah", className: "bg-amber-50 text-amber-800 border-amber-200/80", dot: "bg-amber-500" },
  processing: { key: "doc.status_processing", fallback: "Memproses", className: "bg-amber-50 text-amber-800 border-amber-200/80", dot: "bg-amber-500" },
  ready: { key: "doc.status_ready", fallback: "Siap", className: "bg-emerald-50 text-emerald-800 border-emerald-200/80", dot: "bg-emerald-500" },
  failed: { key: "doc.status_failed", fallback: "Gagal", className: "bg-red-50 text-red-800 border-red-200/80", dot: "bg-red-500" },
};

export function statusLabel(status: DocumentStatus): string {
  return CONFIG[status].fallback;
}

export function StatusBadge({ status }: { status: DocumentStatus }) {
  const { t } = useLanguage();
  const cfg = CONFIG[status];
  const label = t ? t(cfg.key) : cfg.fallback;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold shadow-2xs select-none",
        cfg.className,
      )}
    >
      <span
        className={cn(
          "h-1.5 w-1.5 rounded-full",
          cfg.dot,
          (status === "processing" || status === "uploading") && "animate-ping",
        )}
      />
      {label}
    </span>
  );
}
