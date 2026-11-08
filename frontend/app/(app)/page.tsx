"use client";

import { useState } from "react";
import { Bot, ChevronDown, FileText, Search, Sparkles, Zap } from "lucide-react";
import Link from "next/link";
import { AsciiLogoShowcase } from "@/components/ascii-logo-showcase";
import { DocumentList } from "@/components/document-list";
import { DocumentWorkspace } from "@/components/document-workspace";
import { Footer } from "@/components/footer";
import { StudySuite } from "@/components/study-suite";
import { Input } from "@/components/ui/input";
import { UploadZone } from "@/components/upload-zone";
import { useDocuments } from "@/hooks/use-documents";
import { useLanguage } from "@/hooks/use-language";
import type { DocumentItem, DocumentStatus } from "@/lib/schemas";

export default function DashboardPage() {
  const { t } = useLanguage();
  const [activeModel, setActiveModel] = useState<string>("gpt-6-luna");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<DocumentStatus | "">("");
  const [selectedDocId, setSelectedDocId] = useState<string | null>(null);

  const { items, total, error, loading, refresh } = useDocuments(query, status);

  const filters: { value: DocumentStatus | ""; label: string }[] = [
    { value: "", label: t("doc.all_status") },
    { value: "ready", label: t("doc.status_ready") },
    { value: "processing", label: t("doc.status_processing") },
    { value: "failed", label: t("doc.status_failed") },
  ];

  const models = [
    { id: "gpt-6-luna", name: "Knowly-4.3 Q-Jel", icon: Zap },
    { id: "gpt-5.6", name: "Knowly-3.1 GP", icon: Sparkles },
    { id: "claude-3.5", name: "Knowly 2.5", icon: Bot },
    { id: "local-minilm", name: "Knowly MiniLM", icon: Zap },
  ];

  // Active document for the embedded workspace
  const activeDoc =
    items?.find((d) => d.id === selectedDocId) ??
    items?.find((d) => d.status === "ready") ??
    items?.[0] ??
    null;

  return (
    <div className="flex h-full w-full flex-col overflow-y-auto overflow-x-hidden bg-[#fafbfc] select-none scroll-smooth">
      {/* 1. Full Screen Cinematic Video Section */}
      <section
        aria-label="Hero Video & Model Selector"
        className="relative flex h-[calc(100vh-3.5rem)] min-h-[580px] w-full shrink-0 items-center justify-center overflow-hidden bg-black"
      >
        <video
          autoPlay
          loop
          muted
          playsInline
          disablePictureInPicture
          disableRemotePlayback
          className="h-full w-full object-cover object-center"
        >
          <source src="/Figure%2003%20Trailer.mp4" type="video/mp4" />
          <source src="/figure-03-trailer.mp4" type="video/mp4" />
          Browser Anda tidak mendukung tag video HTML5.
        </video>

        {/* Model Selector Pills: pure white background wrapping all models completely, no cut-off */}
        <div className="absolute left-1/2 top-[84%] -translate-x-1/2 -translate-y-1/2 z-20 pointer-events-auto max-w-[96vw] sm:max-w-none overflow-x-auto sm:overflow-visible [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden px-1">
          <div className="flex items-center min-w-max w-max rounded-full bg-white p-1 sm:p-2 border border-[#e4e7ec] shadow-[0_20px_60px_rgba(0,0,0,0.65)] backdrop-blur-md transition-all hover:scale-[1.01] shrink-0">
            {models.map((m) => {
              const Icon = m.icon;
              const isActive = activeModel === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setActiveModel(m.id)}
                  className={`flex items-center gap-1 sm:gap-2 rounded-full px-2.5 py-1.5 sm:px-4 sm:py-2 text-[10.5px] sm:text-xs md:text-sm font-bold transition-all shrink-0 ${
                    isActive
                      ? "bg-zinc-100 text-zinc-950 shadow-xs ring-1 ring-zinc-300"
                      : "text-zinc-600 hover:text-zinc-950 hover:bg-zinc-50"
                  }`}
                >
                  <Icon
                    className={`h-3 w-3 sm:h-3.5 sm:w-3.5 ${
                      isActive ? "text-[#f5a623]" : "text-zinc-400"
                    }`}
                  />
                  <span className="whitespace-nowrap">{m.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Scroll Indicator button (only orange arrow, no black circle) */}
        <a
          href="#documents-section"
          aria-label="Scroll ke fitur dokumen"
          className="group absolute bottom-4 left-1/2 z-20 -translate-x-1/2 p-2 transition-transform hover:scale-125 focus:outline-none"
        >
          <ChevronDown className="h-6 w-6 animate-bounce text-[#f5a623] drop-shadow-[0_2px_10px_rgba(0,0,0,0.8)]" />
        </a>
      </section>

      {/* 2. Fitur Gambar 3: Pengelola & Daftar Dokumen PDF (seukuran video web ini) */}
      <section
        id="documents-section"
        aria-label="Daftar Dokumen PDF"
        className="relative flex min-h-[calc(100vh-3.5rem)] w-full shrink-0 flex-col justify-center border-t border-[#eaecf0] bg-white py-12 px-4 sm:px-8 lg:px-12"
      >
        <div className="mx-auto w-full max-w-[1550px] space-y-6">
          <header className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-100 pb-5">
            <div>
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-red-50 text-red-600 border border-red-100">
                  <FileText className="h-4 w-4" />
                </div>
                <h2 className="text-2xl font-bold tracking-tight text-zinc-900">
                  {t("doc.pdf_documents")}
                </h2>
              </div>
              <p className="mt-1 text-sm text-zinc-500">
                {t("doc.manage_desc")}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span
                className="rounded-full bg-zinc-100 px-3 py-1 text-xs font-semibold text-zinc-700"
                aria-live="polite"
              >
                {items ? t("doc.doc_count", { count: total }) : t("doc.loading_docs")}
              </span>
            </div>
          </header>

          <UploadZone onUploaded={refresh} />

          <div className="flex flex-wrap gap-3">
            <div className="relative min-w-[14rem] flex-1">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400"
                aria-hidden
              />
              <Input
                type="search"
                aria-label={t("doc.search_placeholder")}
                placeholder={t("doc.search_placeholder")}
                className="pl-9"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
            <select
              aria-label={t("doc.all_status")}
              className="h-10 rounded-md border border-border bg-background px-3 text-sm text-zinc-800"
              value={status}
              onChange={(e) => setStatus(e.target.value as DocumentStatus | "")}
            >
              {filters.map((f) => (
                <option key={f.value} value={f.value}>
                  {f.label}
                </option>
              ))}
            </select>
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-center justify-between gap-3 rounded-xl bg-red-50 p-4 text-sm text-red-600 border border-red-200"
            >
              <span>{error}</span>
              <button
                type="button"
                onClick={refresh}
                className="font-semibold underline underline-offset-2 hover:text-red-800"
              >
                {t("doc.try_again")}
              </button>
            </div>
          )}

          {loading && (
            <p role="status" className="text-sm text-zinc-500 py-4 text-center">
              {t("doc.loading_docs")}
            </p>
          )}

          {items && (
            <DocumentList
              items={items}
              onChanged={refresh}
              filtered={Boolean(query || status)}
              onSelectDoc={(d) => setSelectedDocId(d.id)}
            />
          )}
        </div>
      </section>

      {/* 3. Gambar 1: Ruang Kerja Dokumen (di bawah fitur gambar 3, seukuran video web ini) */}
      <section
        id="workspace-section"
        aria-label="Ruang Kerja Dokumen"
        className="relative flex min-h-[calc(100vh-3.5rem)] w-full shrink-0 flex-col border-t border-[#eaecf0] bg-white"
      >
        {activeDoc && activeDoc.status === "ready" ? (
          <DocumentWorkspace
            doc={activeDoc}
            allDocs={items?.filter((d) => d.status === "ready") ?? []}
            onSelectDoc={(d) => setSelectedDocId(d.id)}
            onDocumentUploaded={refresh}
            className="h-[calc(100vh-3.5rem)] min-h-[650px] w-full"
          />
        ) : (
          <div className="flex flex-col items-center justify-center py-20 px-4 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-zinc-100 text-zinc-400 mb-3">
              <FileText className="h-7 w-7" />
            </div>
            <h3 className="font-bold text-base text-zinc-800">
              {activeDoc && activeDoc.status !== "ready"
                ? `Dokumen "${activeDoc.filename}" sedang diproses…`
                : t("doc.no_ready_docs")}
            </h3>
            <p className="mt-1 max-w-md text-xs text-zinc-500">
              {t("doc.no_ready_desc")}
            </p>
            <a
              href="#documents-section"
              className="mt-4 rounded-lg bg-black px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-zinc-800"
            >
              {t("doc.upload_cta")}
            </a>
          </div>
        )}
      </section>

      {/* Fitur Belajar Mahasiswa (Student Study Suite) - Tepat di bawah Ruang Kerja dan di atas tulisan ASCII Knowly AI */}
      {activeDoc && activeDoc.status === "ready" && (
        <section
          id="study-suite-section"
          aria-label="Fitur Belajar Mahasiswa"
          className="border-t border-[#eaecf0] bg-white py-8 sm:py-12 px-4 sm:px-8 lg:px-12 select-none"
        >
          <div className="mx-auto w-full max-w-[1550px]">
            <StudySuite
              doc={activeDoc}
              onSendPrompt={(prompt) => {
                const workspaceEl = document.getElementById("workspace-section");
                if (workspaceEl) {
                  workspaceEl.scrollIntoView({ behavior: "smooth" });
                }
              }}
            />
          </div>
        </section>
      )}

      {/* 4. ASCII Art Logo Showcase with Matrix Animation Effect */}
      <AsciiLogoShowcase />

      {/* 5. Footer Section (Gambar 2 adapted for Knowly AI) */}
      <Footer />
    </div>
  );
}
