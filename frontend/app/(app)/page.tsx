"use client";

import { useCallback, useEffect, useState } from "react";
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
import { useUser } from "@/contexts/user-context";
import { api } from "@/lib/api";
import type { DocumentItem, DocumentStatus, UsageStats } from "@/lib/schemas";

export default function DashboardPage() {
  const { t } = useLanguage();
  const user = useUser();
  const [activeModel, setActiveModel] = useState<string>("gpt-6-luna");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<DocumentStatus | "">("");
  const [selectedDocId, setSelectedDocId] = useState<string | null>(null);

  const { items, total, error, loading, refresh } = useDocuments(query, status);

  // --- Live stats from backend (integrated with Profile Modal data) ---
  const [sessionCount, setSessionCount] = useState<number>(0);
  const [usageStats, setUsageStats] = useState<UsageStats | null>(null);

  const refreshAll = useCallback(() => {
    refresh();
    api
      .listSessions()
      .then((sessions) => setSessionCount(sessions.length))
      .catch(() => {});
    api
      .getUsageStats()
      .then(setUsageStats)
      .catch(() => {});
  }, [refresh]);

  useEffect(() => {
    const controller = new AbortController();

    // Initial fetch of total chat sessions & usage stats (same as Profile Modal)
    api
      .listSessions(undefined, controller.signal)
      .then((sessions) => setSessionCount(sessions.length))
      .catch(() => {});

    api
      .getUsageStats(controller.signal)
      .then(setUsageStats)
      .catch(() => {});

    const handleSync = () => refreshAll();
    window.addEventListener("knowly:sessions-updated", handleSync);
    window.addEventListener("knowly:documents-updated", handleSync);

    return () => {
      controller.abort();
      window.removeEventListener("knowly:sessions-updated", handleSync);
      window.removeEventListener("knowly:documents-updated", handleSync);
    };
  }, [refreshAll]);

  // Extract first name from email: "rayyan12@gmail.com" → "Rayyan"
  const firstName = (() => {
    if (!user?.email) return null;
    const local = user.email.split("@")[0] ?? "";
    const cleaned = local.replace(/[0-9_.-]+$/g, "");
    const name = cleaned || local;
    if (!name) return null;
    return name.charAt(0).toUpperCase() + name.slice(1).toLowerCase();
  })();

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

  // Lanjutkan Cards from Gambar 1
  const recentCards = [
    {
      id: items?.[0]?.id || "rec-1",
      filename: items?.[0]?.filename || "Kontrak Kerja Sama.pdf",
      timeAgo: items?.[0] ? "Dibuka 2 jam lalu" : "Dibuka 2 jam lalu",
      lastQuestion: "Pertanyaan terakhir: Apa saja kewajiban pihak kedua?",
      doc: items?.[0] || null,
    },
    {
      id: items?.[1]?.id || "rec-2",
      filename: items?.[1]?.filename || "Jurnal Pembelajaran Mesin.pdf",
      timeAgo: items?.[1] ? "Dibuka kemarin" : "Dibuka kemarin",
      lastQuestion: "Pertanyaan terakhir: Apa metode yang dipakai penulis?",
      doc: items?.[1] || null,
    },
    {
      id: items?.[2]?.id || "rec-3",
      filename: items?.[2]?.filename || "Modul Statistika Bab 3.pdf",
      timeAgo: items?.[2] ? "Dibuka 3 hari lalu" : "Dibuka 3 hari lalu",
      lastQuestion: "Pertanyaan terakhir: Buatkan 5 soal latihan",
      doc: items?.[2] || null,
    },
  ];

  return (
    <div className="flex h-full w-full flex-col overflow-y-auto overflow-x-hidden bg-[#fafbfc] scroll-smooth">
      {/* 1. Full Screen Cinematic Video Section */}
      <section
        aria-label="Hero Video & Model Selector"
        className="relative flex h-[100dvh] min-h-[520px] sm:min-h-[580px] w-full shrink-0 items-center justify-center overflow-hidden bg-black"
      >
        <video
          autoPlay
          loop
          muted
          playsInline
          poster="/hero-poster.jpg"
          disablePictureInPicture
          disableRemotePlayback
          className="h-full w-full object-cover object-[center_top] sm:object-center"
        >
          <source src="/Figure%2003%20Trailer.mp4" type="video/mp4" />
          <source src="/figure-03-trailer.mp4" type="video/mp4" />
          Browser Anda tidak mendukung tag video HTML5.
        </video>

        {/* Model Selector Pills: pure white background wrapping all models completely, positioned slightly higher for mobile */}
        <div className="absolute left-1/2 bottom-14 sm:bottom-18 -translate-x-1/2 z-20 pointer-events-auto max-w-[96vw] sm:max-w-none overflow-x-auto sm:overflow-visible [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden px-1">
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
          className="group absolute bottom-1.5 sm:bottom-3 left-1/2 z-20 -translate-x-1/2 p-1.5 sm:p-2 transition-transform hover:scale-125 focus:outline-none"
        >
          <ChevronDown className="h-5 w-5 sm:h-6 sm:w-6 animate-bounce text-[#f5a623] drop-shadow-[0_2px_10px_rgba(0,0,0,0.8)]" />
        </a>
      </section>

      {/* 2. Fitur Dokumen PDF (Referensi Gambar 1) */}
      <section
        id="documents-section"
        aria-label="Daftar Dokumen PDF"
        className="relative flex min-h-[calc(100vh-3.5rem)] w-full shrink-0 flex-col justify-start border-t border-[#eaecf0] bg-white py-12 px-4 sm:px-8 lg:px-12"
      >
        <div className="mx-auto w-full max-w-[1550px] space-y-7">
          {/* Header Gambar 1: Halo, selamat datang */}
          <header className="flex flex-col gap-1">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900">
              {firstName ? `Halo, ${firstName}!` : "Halo, selamat datang"}
            </h1>
            <p className="text-sm text-zinc-500">
              Upload PDF, tanya apa saja, dan cek sumber jawabannya per halaman.
            </p>
          </header>

          {/* 4 Kartu Metrik — terintegrasi dengan backend (sama seperti Profil Pengguna) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Card 1: Dokumen PDF (real count from useDocuments → same as Profile "Dokumen PDF") */}
            <div className="rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-2xs">
              <span className="text-xs font-medium text-zinc-500">Dokumen</span>
              <p className="mt-2 text-3xl font-bold text-zinc-900">
                {total}
              </p>
              <p className="mt-1 text-xs text-zinc-400">
                {usageStats
                  ? `Maks. ${usageStats.limits.max_documents_total} dokumen`
                  : "Penyimpanan terenkripsi"}
              </p>
            </div>

            {/* Card 2: Sesi Tanya Jawab (real count from listSessions → same as Profile "Sesi Tanya Jawab") */}
            <div className="rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-2xs">
              <span className="text-xs font-medium text-zinc-500">Sesi Tanya Jawab</span>
              <p className="mt-2 text-3xl font-bold text-zinc-900">
                {sessionCount}
              </p>
              <p className="mt-1 text-xs text-zinc-400">
                Riwayat RAG & Sitasi Aktif
              </p>
            </div>

            {/* Card 3: Kredit AI tersisa (real from usageStats) */}
            <div className="rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-2xs">
              <span className="text-xs font-medium text-zinc-500">Kredit AI</span>
              <p className="mt-2 text-3xl font-bold text-zinc-900">
                {usageStats ? `${usageStats.credits_balance}` : "—"}
                <span className="text-base font-normal text-zinc-400">
                  {usageStats ? ` / ${usageStats.credits_total}` : ""}
                </span>
              </p>
              <p className="mt-1 text-xs text-zinc-400">
                {usageStats
                  ? `${usageStats.limits.credits_per_month} kredit/bulan`
                  : "Memuat…"}
              </p>
            </div>

            {/* Card 4: Sisa kuota dokumen (real: max_documents_total - total) */}
            <div className="rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-2xs">
              <span className="text-xs font-medium text-zinc-500">Sisa kuota dokumen</span>
              <p className="mt-2 text-3xl font-bold text-zinc-900">
                {usageStats
                  ? `${Math.max(0, usageStats.limits.max_documents_total - total)}`
                  : "—"}
                <span className="text-base font-normal text-zinc-400">
                  {usageStats ? ` / ${usageStats.limits.max_documents_total}` : ""}
                </span>
              </p>
              {usageStats && (
                <div className="mt-3.5 h-1.5 w-full rounded-full bg-zinc-100 overflow-hidden">
                  <div
                    className="h-full bg-blue-600 rounded-full transition-all duration-500"
                    style={{
                      width: `${Math.min(100, (total / usageStats.limits.max_documents_total) * 100)}%`,
                    }}
                  />
                </div>
              )}
            </div>
          </div>

          {/* Upload Dropzone Banner Gambar 1 */}
          <UploadZone onUploaded={refreshAll} />

          {/* Section Lanjutkan Gambar 1 */}
          <div className="space-y-3 pt-2">
            <h2 className="text-lg font-bold tracking-tight text-zinc-900">
              Lanjutkan
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {recentCards.map((rc) => (
                <div
                  key={rc.id}
                  onClick={() => {
                    if (rc.doc) {
                      setSelectedDocId(rc.doc.id);
                    }
                    const el = document.getElementById("workspace-section");
                    el?.scrollIntoView({ behavior: "smooth" });
                  }}
                  className="rounded-2xl border border-zinc-200/80 bg-white p-4 shadow-2xs hover:shadow-sm hover:border-zinc-300 transition cursor-pointer flex items-start gap-3.5 group"
                >
                  {/* Document preview thumbnail */}
                  <div className="flex h-14 w-11 shrink-0 flex-col justify-between rounded-lg border border-zinc-200 bg-zinc-50/80 p-1.5 shadow-2xs group-hover:border-zinc-300">
                    <div className="h-1 w-4 rounded-full bg-zinc-300" />
                    <div className="space-y-1">
                      <div className="h-1 w-full rounded-full bg-zinc-200" />
                      <div className="h-1 w-4/5 rounded-full bg-zinc-200" />
                      <div className="h-1 w-2/3 rounded-full bg-zinc-200" />
                    </div>
                  </div>

                  <div className="min-w-0 flex-1">
                    <h3 className="font-bold text-sm text-zinc-900 truncate group-hover:text-blue-600 transition">
                      {rc.filename}
                    </h3>
                    <p className="mt-0.5 text-xs text-zinc-400">
                      {rc.timeAgo}
                    </p>
                    <p className="mt-1 text-xs text-zinc-500 line-clamp-1">
                      {rc.lastQuestion}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Section Semua dokumen Gambar 1 */}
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

          <DocumentList
            items={items ?? []}
            onChanged={refreshAll}
            filtered={Boolean(query || status)}
            onSelectDoc={(d) => {
              setSelectedDocId(d.id);
              const el = document.getElementById("workspace-section");
              el?.scrollIntoView({ behavior: "smooth" });
            }}
          />
        </div>
      </section>

      {/* 2.5 Gambar 3: Riwayat Chat Terbaru & Catatan/Highlight (di bawah dokumen dan di atas ruang kerja) */}
      <section
        id="recent-activity-section"
        aria-label="Riwayat Chat dan Catatan Dokumen"
        className="w-full bg-[#fafbfc] py-8 px-4 sm:px-8 lg:px-12 border-t border-[#eaecf0]"
      >
        <div className="mx-auto w-full max-w-[1550px]">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Card 1: Riwayat chat terbaru */}
            <div className="rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-2xs space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-zinc-900">
                  Riwayat chat terbaru
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    const el = document.getElementById("workspace-section");
                    el?.scrollIntoView({ behavior: "smooth" });
                  }}
                  className="text-xs font-semibold text-blue-600 hover:text-blue-700 hover:underline cursor-pointer"
                >
                  Lihat semua
                </button>
              </div>

              <div className="space-y-3">
                {/* Item 1 */}
                <div
                  onClick={() => {
                    const doc = items?.find((d) => d.filename.toLowerCase().includes("kontrak")) || items?.[0];
                    if (doc) setSelectedDocId(doc.id);
                    const el = document.getElementById("workspace-section");
                    el?.scrollIntoView({ behavior: "smooth" });
                  }}
                  className="rounded-xl p-2.5 transition hover:bg-zinc-50 cursor-pointer"
                >
                  <p className="text-sm font-bold text-zinc-900">
                    Kewajiban pihak kedua
                  </p>
                  <p className="mt-0.5 text-xs text-zinc-500">
                    Kontrak Kerja Sama.pdf · 2 jam lalu
                  </p>
                </div>

                {/* Item 2 */}
                <div
                  onClick={() => {
                    const doc = items?.find((d) => d.filename.toLowerCase().includes("jurnal")) || items?.[1] || items?.[0];
                    if (doc) setSelectedDocId(doc.id);
                    const el = document.getElementById("workspace-section");
                    el?.scrollIntoView({ behavior: "smooth" });
                  }}
                  className="rounded-xl p-2.5 transition hover:bg-zinc-50 cursor-pointer"
                >
                  <p className="text-sm font-bold text-zinc-900">
                    Ringkasan metodologi
                  </p>
                  <p className="mt-0.5 text-xs text-zinc-500">
                    Jurnal Pembelajaran Mesin.pdf · Kemarin
                  </p>
                </div>
              </div>
            </div>

            {/* Card 2: Catatan & highlight */}
            <div className="rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-2xs space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-zinc-900">
                  Catatan & highlight
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    const el = document.getElementById("study-suite-section") || document.getElementById("workspace-section");
                    el?.scrollIntoView({ behavior: "smooth" });
                  }}
                  className="text-xs font-semibold text-blue-600 hover:text-blue-700 hover:underline cursor-pointer"
                >
                  Lihat semua
                </button>
              </div>

              <div className="space-y-3">
                {/* Highlight 1 */}
                <div
                  onClick={() => {
                    const doc = items?.find((d) => d.filename.toLowerCase().includes("kontrak")) || items?.[0];
                    if (doc) setSelectedDocId(doc.id);
                    const el = document.getElementById("workspace-section");
                    el?.scrollIntoView({ behavior: "smooth" });
                  }}
                  className="rounded-xl border border-[#fef3c7] bg-[#fffbeb] p-3.5 space-y-2 cursor-pointer hover:border-amber-300 transition"
                >
                  <p className="text-xs text-zinc-800 leading-relaxed font-normal">
                    Pembayaran dilakukan paling lambat 30 hari setelah faktur diterima.
                  </p>
                  <div>
                    <span className="inline-flex items-center rounded-md border border-zinc-200/90 bg-white px-2 py-0.5 text-[11px] font-medium text-zinc-700 shadow-2xs">
                      Kontrak Kerja Sama.pdf · hlm. 12
                    </span>
                  </div>
                </div>

                {/* Highlight 2 */}
                <div
                  onClick={() => {
                    const doc = items?.find((d) => d.filename.toLowerCase().includes("jurnal")) || items?.[1] || items?.[0];
                    if (doc) setSelectedDocId(doc.id);
                    const el = document.getElementById("workspace-section");
                    el?.scrollIntoView({ behavior: "smooth" });
                  }}
                  className="rounded-xl border border-[#fef3c7] bg-[#fffbeb] p-3.5 space-y-2 cursor-pointer hover:border-amber-300 transition"
                >
                  <p className="text-xs text-zinc-800 leading-relaxed font-normal">
                    Sampel penelitian dipilih dengan teknik purposive sampling.
                  </p>
                  <div>
                    <span className="inline-flex items-center rounded-md border border-zinc-200/90 bg-white px-2 py-0.5 text-[11px] font-medium text-zinc-700 shadow-2xs">
                      Jurnal Pembelajaran Mesin.pdf · hlm. 4
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Ruang Kerja Dokumen (di bawah fitur gambar 3, seukuran video web ini) */}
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
            onDocumentUploaded={refreshAll}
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
          className="border-t border-[#eaecf0] bg-white py-8 sm:py-12 px-4 sm:px-8 lg:px-12"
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
