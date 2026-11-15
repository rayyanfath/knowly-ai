"use client";

import { ArrowUp, Globe, UploadCloud } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { api, ApiError } from "@/lib/api";
import { cn } from "@/lib/utils";
import { ACCEPT_FILE_TYPES, MAX_UPLOAD_MB, validateUploadFile } from "@/lib/upload-validation";
import { useLanguage } from "@/hooks/use-language";
import { OtherUploadModal } from "@/components/modals/other-upload-modal";

export function UploadZone({
  onUploaded,
  variant = "banner",
}: {
  onUploaded: () => void;
  variant?: "banner" | "card";
}) {
  const { t } = useLanguage();
  const inputRef = useRef<HTMLInputElement>(null);
  const [showUrlModal, setShowUrlModal] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  async function handleFiles(files: FileList | File[]) {
    const list = Array.from(files);
    if (list.length === 0) return;
    setUploading(true);
    const problems: string[] = [];
    for (const file of list) {
      const invalid = validateUploadFile(file);
      if (invalid) {
        problems.push(`${file.name}: ${invalid}`);
        continue;
      }
      try {
        await api.uploadDocument(file);
      } catch (err) {
        problems.push(`${file.name}: ${err instanceof ApiError ? err.message : "Gagal mengunggah."}`);
      }
    }
    setErrors(problems);
    setUploading(false);
    if (inputRef.current) inputRef.current.value = "";
    window.dispatchEvent(new CustomEvent("knowly:documents-updated"));
    onUploaded();
  }

  // 1. Gambar 1 Reference Layout: Sleek Horizontal Banner
  if (variant === "banner") {
    return (
      <section aria-label="Unggah dokumen" className="w-full">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            void handleFiles(e.dataTransfer.files);
          }}
          className={cn(
            "flex flex-col sm:flex-row items-center justify-between gap-4 rounded-2xl border border-dashed border-zinc-300 bg-white px-6 py-4 shadow-2xs transition-all duration-200",
            dragging
              ? "border-blue-500 bg-blue-50/40 scale-[1.002]"
              : "hover:border-zinc-400 hover:bg-zinc-50/40",
          )}
        >
          {/* Left info with Arrow Upload icon */}
          <div className="flex items-center gap-3.5 w-full sm:w-auto">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-blue-600 bg-blue-50 border border-blue-100">
              <ArrowUp className="h-4.5 w-4.5 stroke-[2.5]" aria-hidden />
            </div>
            <div className="text-left">
              <p className="text-sm font-bold text-zinc-900 leading-tight">
                Tarik & lepas PDF di sini
              </p>
              <p className="mt-0.5 text-xs text-zinc-500">
                PDF teks atau hasil scan (OCR) · maks. 50 MB · dihapus kapan saja
              </p>
            </div>
          </div>

          <input
            ref={inputRef}
            type="file"
            accept={ACCEPT_FILE_TYPES}
            multiple
            className="sr-only"
            aria-label={t("doc.choose_file")}
            onChange={(e) => e.target.files && void handleFiles(e.target.files)}
          />

          {/* Right Action Buttons */}
          <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowUrlModal(true)}
              className="rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-600 shadow-2xs hover:bg-zinc-50 hover:text-black flex items-center gap-1.5 transition"
              title="Import Link Web / YouTube"
            >
              <Globe className="h-3.5 w-3.5 text-blue-600" />
              <span className="hidden md:inline">Link / Video</span>
            </Button>

            <Button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={uploading}
              className="rounded-xl border border-zinc-200 bg-white px-4 py-2 text-xs font-semibold text-zinc-800 shadow-2xs hover:bg-zinc-50 hover:border-zinc-300 transition"
            >
              {uploading ? t("doc.uploading") : "Pilih file"}
            </Button>
          </div>
        </div>

        <OtherUploadModal
          isOpen={showUrlModal}
          onClose={() => setShowUrlModal(false)}
          onUploaded={onUploaded}
        />
        {errors.length > 0 && (
          <ul role="alert" className="mt-3 space-y-1 rounded-md bg-danger-soft px-3 py-2 text-sm text-danger">
            {errors.map((message) => (
              <li key={message}>{message}</li>
            ))}
          </ul>
        )}
      </section>
    );
  }

  // 2. Card View (for Modals)
  return (
    <section aria-label="Unggah dokumen">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          void handleFiles(e.dataTransfer.files);
        }}
        className={cn(
          "flex flex-col items-center justify-center gap-3.5 rounded-2xl border-2 border-dashed border-[#e4e7ec] bg-white px-8 py-10 text-center transition-all duration-200 shadow-xs",
          dragging ? "border-amber-400 bg-amber-50/50 scale-[1.005]" : "hover:border-zinc-300 hover:bg-zinc-50/50",
        )}
      >
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-600 ring-1 ring-amber-200/60 shadow-xs">
          <UploadCloud className="h-6 w-6" aria-hidden />
        </div>
        <div>
          <p className="text-sm font-semibold text-zinc-900">
            {t("doc.drag_drop")}
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            {t("doc.upload_limits", { mb: MAX_UPLOAD_MB })}
          </p>
        </div>
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPT_FILE_TYPES}
          multiple
          className="sr-only"
          aria-label={t("doc.choose_file")}
          onChange={(e) => e.target.files && void handleFiles(e.target.files)}
        />
        <div className="flex flex-wrap items-center justify-center gap-2 mt-1">
          <Button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={uploading}
            className="rounded-xl bg-black px-5 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-zinc-800 transition"
          >
            {uploading ? t("doc.uploading") : t("doc.choose_file")}
          </Button>

          <Button
            type="button"
            variant="outline"
            onClick={() => setShowUrlModal(true)}
            className="rounded-xl border-zinc-200 bg-white px-4 py-2.5 text-xs font-semibold text-zinc-700 shadow-2xs hover:bg-zinc-50 hover:text-black flex items-center gap-1.5 transition"
          >
            <Globe className="h-3.5 w-3.5 text-blue-600" />
            <span>Link Web & YouTube</span>
          </Button>
        </div>
      </div>

      <OtherUploadModal
        isOpen={showUrlModal}
        onClose={() => setShowUrlModal(false)}
        onUploaded={onUploaded}
      />
      {errors.length > 0 && (
        <ul role="alert" className="mt-3 space-y-1 rounded-md bg-danger-soft px-3 py-2 text-sm text-danger">
          {errors.map((message) => (
            <li key={message}>{message}</li>
          ))}
        </ul>
      )}
    </section>
  );
}
