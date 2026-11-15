"use client";

import {
  Check,
  CheckCircle2,
  Download,
  FileCode,
  FileText,
  Sliders,
  Sparkles,
  Wrench,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { ResponsiveSheet } from "@/components/ui/responsive-sheet";
import { api } from "@/lib/api";
import { RAG_CONFIG } from "@/lib/rag-config";

interface ToolsModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialPages?: number;
}

type TabType = "export" | "inspector" | "token";
type ExportFormat = "md" | "json" | "txt";

export function ToolsModal({ isOpen, onClose, initialPages = 50 }: ToolsModalProps) {
  // 1. Persistent active tab selection
  const [activeTab, setActiveTab] = useState<TabType>("export");

  useEffect(() => {
    try {
      const saved = localStorage.getItem("knowly_tools_tab") as TabType | null;
      if (saved && ["export", "inspector", "token"].includes(saved)) {
        setActiveTab(saved);
      }
    } catch {}
  }, []);

  const handleTabChange = (tab: TabType) => {
    setActiveTab(tab);
    try {
      localStorage.setItem("knowly_tools_tab", tab);
    } catch {}
  };

  // 2. Export Tab State
  const [selectedFormat, setSelectedFormat] = useState<ExportFormat>("md");
  const [includePageNumbers, setIncludePageNumbers] = useState(true);
  const [includeSnippets, setIncludeSnippets] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const [exportToast, setExportToast] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // 3. Token Calculator Tab State
  const [pageCount, setPageCount] = useState<number>(initialPages);

  useEffect(() => {
    if (initialPages && initialPages >= 5) {
      setPageCount(initialPages);
    }
  }, [initialPages]);

  // Tab Keyboard Navigation (Left/Right/Home/End)
  const tabsList: { id: TabType; label: string }[] = [
    { id: "export", label: "Ekspor" },
    { id: "inspector", label: "Inspektor" },
    { id: "token", label: "Token" },
  ];

  const handleKeyDownTab = (e: React.KeyboardEvent, index: number) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      const next = (index + 1) % tabsList.length;
      const target = tabsList[next];
      if (target) handleTabChange(target.id);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      const prev = (index - 1 + tabsList.length) % tabsList.length;
      const target = tabsList[prev];
      if (target) handleTabChange(target.id);
    } else if (e.key === "Home") {
      e.preventDefault();
      const target = tabsList[0];
      if (target) handleTabChange(target.id);
    } else if (e.key === "End") {
      e.preventDefault();
      const target = tabsList[tabsList.length - 1];
      if (target) handleTabChange(target.id);
    }
  };

  // Perform export with switches applied
  const handleExport = async () => {
    setIsExporting(true);
    setExportToast(null);

    try {
      const sessions = await api.listSessions();
      if (!sessions || sessions.length === 0) {
        setExportToast({
          type: "error",
          text: "Belum ada sesi percakapan untuk diekspor.",
        });
        setIsExporting(false);
        return;
      }

      // Fetch messages for the first 5 sessions
      const sessionsToExport = sessions.slice(0, 5);
      const fullData = [];

      for (const s of sessionsToExport) {
        const msgs = await api.listMessages(s.id).catch(() => []);
        fullData.push({
          session_id: s.id,
          title: s.title,
          document_id: s.document_id,
          created_at: s.created_at,
          messages: msgs.map((m) => {
            const citations = (m.citations || []).map((c) => {
              const item: Record<string, unknown> = {
                source_id: c.source_id,
                document_name: c.document_name,
              };
              if (includePageNumbers) {
                item.page_number = c.page_number;
              }
              if (includeSnippets) {
                item.snippet = c.snippet;
              }
              return item;
            });
            return {
              role: m.role,
              content: m.content,
              citations: citations.length > 0 ? citations : undefined,
            };
          }),
        });
      }

      let content = "";
      const dateStr = new Date().toISOString().slice(0, 10);
      let filename = `knowly-transkrip-${dateStr}`;

      if (selectedFormat === "json") {
        content = JSON.stringify(fullData, null, 2);
        filename += ".json";
      } else if (selectedFormat === "md") {
        content = `# Transkrip Percakapan Knowly AI\nTanggal: ${new Date().toLocaleString("id-ID")}\n\n`;
        for (const s of fullData) {
          content += `## Sesi: ${s.title}\nID Dokumen: ${s.document_id}\n\n`;
          for (const m of s.messages) {
            content += `### ${m.role === "user" ? "Pengguna" : "Knowly AI"}\n${m.content}\n\n`;
            if (m.citations && m.citations.length > 0) {
              content += `*Kutipan Sumber:*\n`;
              for (const c of m.citations as Array<{ source_id: string; document_name: string; page_number?: number; snippet?: string }>) {
                const parts: string[] = [`- [${c.source_id}] ${c.document_name}`];
                if (includePageNumbers && c.page_number !== undefined) {
                  parts.push(`(Halaman ${c.page_number})`);
                }
                if (includeSnippets && c.snippet) {
                  parts.push(`: "${c.snippet}"`);
                }
                content += `${parts.join(" ")}\n`;
              }
              content += "\n";
            }
          }
          content += "---\n\n";
        }
        filename += ".md";
      } else {
        // Plain text
        content = `TRANSKRIP PERCAKAPAN KNOWLY AI\nTanggal: ${new Date().toLocaleString("id-ID")}\n\n`;
        for (const s of fullData) {
          content += `=== Sesi: ${s.title} ===\n`;
          for (const m of s.messages) {
            content += `[${m.role.toUpperCase()}]: ${m.content}\n\n`;
            if (m.citations && m.citations.length > 0) {
              for (const c of m.citations as Array<{ source_id: string; document_name: string; page_number?: number; snippet?: string }>) {
                const parts: string[] = [`Sumber: ${c.document_name}`];
                if (includePageNumbers && c.page_number !== undefined) {
                  parts.push(`hlm. ${c.page_number}`);
                }
                if (includeSnippets && c.snippet) {
                  parts.push(`("${c.snippet}")`);
                }
                content += `  * ${parts.join(" - ")}\n`;
              }
              content += "\n";
            }
          }
        }
        filename += ".txt";
      }

      // Trigger download
      const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      setExportToast({
        type: "success",
        text: `Berhasil mengunduh berkas ${filename}!`,
      });
    } catch {
      setExportToast({
        type: "error",
        text: "Terjadi kesalahan saat memproses ekspor transkrip.",
      });
    } finally {
      setIsExporting(false);
    }
  };

  // Calculations for Token Calculator
  const tokenPenuh = pageCount * RAG_CONFIG.tokensPerPageEstimate;
  const tokenRag = Math.min(tokenPenuh, RAG_CONFIG.maxRagContextTokens);
  const persentasePenghematan = Math.max(
    0,
    Math.round((1 - tokenRag / tokenPenuh) * 100)
  );
  const ragBarWidthPercent = Math.max(2, Math.min(100, (tokenRag / tokenPenuh) * 100));

  return (
    <ResponsiveSheet
      isOpen={isOpen}
      onClose={onClose}
      title="Alat dokumen"
      subtitle="Ekspor, inspeksi, dan hitung token"
      maxWidth="560px"
      headerIcon={
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#FFF1D6] text-[#B54708] shadow-2xs">
          <Wrench className="h-5 w-5" />
        </div>
      }
      footer={
        activeTab === "export" ? (
          <div className="grid grid-cols-2 gap-3 w-full">
            <button
              type="button"
              onClick={onClose}
              className="flex h-[52px] items-center justify-center rounded-full border border-[#E4E4E7] bg-white text-sm font-semibold text-[#111113] hover:bg-[#FAFAFA] transition active:scale-98 shadow-xs"
            >
              Tutup
            </button>
            <button
              type="button"
              disabled={isExporting}
              onClick={handleExport}
              className="flex h-[52px] items-center justify-center gap-2 rounded-full bg-[#111113] text-sm font-semibold text-white hover:bg-zinc-800 disabled:opacity-50 transition active:scale-98 shadow-xs"
            >
              <Download className="h-4 w-4" />
              <span>
                {isExporting
                  ? "Mengekspor…"
                  : `Unduh .${selectedFormat}`}
              </span>
            </button>
          </div>
        ) : activeTab === "token" ? (
          <div className="grid grid-cols-2 gap-3 w-full">
            <button
              type="button"
              onClick={onClose}
              className="flex h-[52px] items-center justify-center rounded-full border border-[#E4E4E7] bg-white text-sm font-semibold text-[#111113] hover:bg-[#FAFAFA] transition active:scale-98 shadow-xs"
            >
              Tutup
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex h-[52px] items-center justify-center rounded-full bg-[#111113] text-sm font-semibold text-white hover:bg-zinc-800 transition active:scale-98 shadow-xs"
            >
              Selesai
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={onClose}
            className="flex h-[52px] w-full items-center justify-center rounded-full bg-[#111113] text-sm font-semibold text-white hover:bg-zinc-800 transition active:scale-98 shadow-xs"
          >
            Tutup
          </button>
        )
      }
    >
      <div className="space-y-4">
        {/* Segmented Control 3 Tab (role="tablist", 44px tinggi tiap tab) */}
        <div
          role="tablist"
          aria-label="Pilihan Alat Dokumen"
          className="flex h-11 w-full rounded-full bg-[#F1F1F3] p-1 border border-[#E9E9EC]"
        >
          {tabsList.map((tab, idx) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                id={`tools-tab-${tab.id}`}
                aria-selected={isActive}
                aria-controls={`tools-panel-${tab.id}`}
                tabIndex={isActive ? 0 : -1}
                type="button"
                onClick={() => handleTabChange(tab.id)}
                onKeyDown={(e) => handleKeyDownTab(e, idx)}
                className={`flex-1 flex items-center justify-center rounded-full text-xs sm:text-sm font-semibold transition active:scale-98 ${
                  isActive
                    ? "bg-white text-[#111113] shadow-xs"
                    : "text-[#6B6B73] hover:text-[#111113]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* ============================================================ */}
        {/* TAB 1: EKSPOR TRANSKRIP */}
        {/* ============================================================ */}
        {activeTab === "export" && (
          <div
            id="tools-panel-export"
            role="tabpanel"
            aria-labelledby="tools-tab-export"
            className="space-y-4"
          >
            <p className="text-xs sm:text-sm text-[#6B6B73] leading-relaxed">
              Unduh riwayat percakapan beserta seluruh rujukan nomor halaman dan potongan teks asli untuk arsip atau analisis lebih lanjut.
            </p>

            {/* Radio Group Format Berbentuk Baris */}
            <div
              role="radiogroup"
              aria-label="Format berkas ekspor"
              className="space-y-2.5"
            >
              {/* Option 1: Markdown (.md) */}
              <button
                type="button"
                role="radio"
                aria-checked={selectedFormat === "md"}
                onClick={() => setSelectedFormat("md")}
                className={`flex w-full items-center justify-between rounded-[18px] p-3.5 sm:p-4 text-left transition active:scale-98 ${
                  selectedFormat === "md"
                    ? "border-2 border-[#111113] bg-white shadow-xs"
                    : "border border-[#E9E9EC] bg-[#FAFAFA] hover:bg-white"
                }`}
              >
                <div className="flex items-center gap-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FFF1D6] text-[#B54708]">
                    <FileText className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-[#111113]">
                      Markdown (.md)
                    </p>
                    <p className="text-xs text-[#6B6B73] mt-0.5">
                      Cocok untuk Notion dan Obsidian
                    </p>
                  </div>
                </div>

                <div className="shrink-0 pl-2">
                  {selectedFormat === "md" ? (
                    <CheckCircle2 className="h-5 w-5 text-[#111113]" />
                  ) : (
                    <div className="h-5 w-5 rounded-full border-2 border-[#D4D4D8]" />
                  )}
                </div>
              </button>

              {/* Option 2: JSON (.json) */}
              <button
                type="button"
                role="radio"
                aria-checked={selectedFormat === "json"}
                onClick={() => setSelectedFormat("json")}
                className={`flex w-full items-center justify-between rounded-[18px] p-3.5 sm:p-4 text-left transition active:scale-98 ${
                  selectedFormat === "json"
                    ? "border-2 border-[#111113] bg-white shadow-xs"
                    : "border border-[#E9E9EC] bg-[#FAFAFA] hover:bg-white"
                }`}
              >
                <div className="flex items-center gap-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E0F2FE] text-[#0369A1]">
                    <FileCode className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-[#111113]">
                      JSON (.json)
                    </p>
                    <p className="text-xs text-[#6B6B73] mt-0.5">
                      Data terstruktur untuk API
                    </p>
                  </div>
                </div>

                <div className="shrink-0 pl-2">
                  {selectedFormat === "json" ? (
                    <CheckCircle2 className="h-5 w-5 text-[#111113]" />
                  ) : (
                    <div className="h-5 w-5 rounded-full border-2 border-[#D4D4D8]" />
                  )}
                </div>
              </button>

              {/* Option 3: Teks biasa (.txt) */}
              <button
                type="button"
                role="radio"
                aria-checked={selectedFormat === "txt"}
                onClick={() => setSelectedFormat("txt")}
                className={`flex w-full items-center justify-between rounded-[18px] p-3.5 sm:p-4 text-left transition active:scale-98 ${
                  selectedFormat === "txt"
                    ? "border-2 border-[#111113] bg-white shadow-xs"
                    : "border border-[#E9E9EC] bg-[#FAFAFA] hover:bg-white"
                }`}
              >
                <div className="flex items-center gap-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E7F8EF] text-[#067647]">
                    <Download className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-[#111113]">
                      Teks biasa (.txt)
                    </p>
                    <p className="text-xs text-[#6B6B73] mt-0.5">
                      Teks murni tanpa format
                    </p>
                  </div>
                </div>

                <div className="shrink-0 pl-2">
                  {selectedFormat === "txt" ? (
                    <CheckCircle2 className="h-5 w-5 text-[#111113]" />
                  ) : (
                    <div className="h-5 w-5 rounded-full border-2 border-[#D4D4D8]" />
                  )}
                </div>
              </button>
            </div>

            {/* Dua Saklar Opsi Ekspor (role="switch") */}
            <div className="rounded-[18px] border border-[#E9E9EC] bg-white p-4 space-y-3">
              <label className="flex items-center justify-between cursor-pointer select-none">
                <span className="text-xs sm:text-sm font-semibold text-[#111113]">
                  Sertakan nomor halaman
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={includePageNumbers}
                  onClick={() => setIncludePageNumbers(!includePageNumbers)}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                    includePageNumbers ? "bg-[#111113]" : "bg-[#D4D4D8]"
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                      includePageNumbers ? "translate-x-5" : "translate-x-0"
                    }`}
                  />
                </button>
              </label>

              <div className="h-px bg-[#E9E9EC]" />

              <label className="flex items-center justify-between cursor-pointer select-none">
                <span className="text-xs sm:text-sm font-semibold text-[#111113]">
                  Sertakan potongan teks asli
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={includeSnippets}
                  onClick={() => setIncludeSnippets(!includeSnippets)}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                    includeSnippets ? "bg-[#111113]" : "bg-[#D4D4D8]"
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                      includeSnippets ? "translate-x-5" : "translate-x-0"
                    }`}
                  />
                </button>
              </label>
            </div>

            {/* Inline Toast Notification */}
            {exportToast && (
              <div
                role="status"
                className={`rounded-[14px] p-3 text-xs sm:text-sm font-medium flex items-center gap-2 animate-in fade-in duration-200 ${
                  exportToast.type === "success"
                    ? "bg-[#E7F8EF] border border-[#D1F2DE] text-[#067647]"
                    : "bg-[#FEF1F1] border border-[#FECDCA] text-[#C4262B]"
                }`}
              >
                {exportToast.type === "success" ? (
                  <Check className="h-4 w-4 shrink-0" />
                ) : (
                  <Wrench className="h-4 w-4 shrink-0" />
                )}
                <span>{exportToast.text}</span>
              </div>
            )}
          </div>
        )}

        {/* ============================================================ */}
        {/* TAB 2: INSPEKTOR RAG & VECTOR */}
        {/* ============================================================ */}
        {activeTab === "inspector" && (
          <div
            id="tools-panel-inspector"
            role="tabpanel"
            aria-labelledby="tools-tab-inspector"
            className="space-y-4"
          >
            {/* Daftar Baris (Satu Kartu dengan Pembatas) */}
            <div className="rounded-[20px] border border-[#E9E9EC] bg-white divide-y divide-[#E9E9EC] overflow-hidden shadow-2xs">
              {/* Row 1: Model Embedding */}
              <div className="p-3.5 sm:p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs sm:text-sm font-semibold text-[#111113]">
                    Model embedding
                  </span>
                  <span className="font-mono text-xs font-bold text-[#111113] bg-[#FAFAFA] border border-[#E4E4E7] rounded-md px-2 py-0.5">
                    {RAG_CONFIG.embeddingModel}
                  </span>
                </div>
                <p className="text-xs text-[#6B6B73] mt-1 leading-relaxed">
                  Model transformer pemroses representasi semantik kalimat
                </p>
              </div>

              {/* Row 2: Dimensi Vektor */}
              <div className="p-3.5 sm:p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs sm:text-sm font-semibold text-[#111113]">
                    Dimensi vektor
                  </span>
                  <span className="font-mono text-xs font-bold text-[#111113] bg-[#FAFAFA] border border-[#E4E4E7] rounded-md px-2 py-0.5">
                    {RAG_CONFIG.vectorDimension}
                  </span>
                </div>
                <p className="text-xs text-[#6B6B73] mt-1 leading-relaxed">
                  Jumlah dimensi ruang vektor representasi matematis teks
                </p>
              </div>

              {/* Row 3: Ukuran Potongan */}
              <div className="p-3.5 sm:p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs sm:text-sm font-semibold text-[#111113]">
                    Ukuran potongan
                  </span>
                  <span className="font-mono text-xs font-bold text-[#111113] bg-[#FAFAFA] border border-[#E4E4E7] rounded-md px-2 py-0.5">
                    {RAG_CONFIG.chunkSizeLabel}
                  </span>
                </div>
                <p className="text-xs text-[#6B6B73] mt-1 leading-relaxed">
                  Ukuran segmentasi teks dan tumpang-tindih batas antar chunk
                </p>
              </div>

              {/* Row 4: Metrik Kemiripan */}
              <div className="p-3.5 sm:p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs sm:text-sm font-semibold text-[#111113]">
                    Metrik kemiripan
                  </span>
                  <span className="font-mono text-xs font-bold text-[#111113] bg-[#FAFAFA] border border-[#E4E4E7] rounded-md px-2 py-0.5">
                    {RAG_CONFIG.similarityMetric}
                  </span>
                </div>
                <p className="text-xs text-[#6B6B73] mt-1 leading-relaxed">
                  Metode perhitungan jarak sudut semantik antar vektor
                </p>
              </div>

              {/* Row 5: Hasil per Pertanyaan */}
              <div className="p-3.5 sm:p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs sm:text-sm font-semibold text-[#111113]">
                    Hasil per pertanyaan
                  </span>
                  <span className="font-mono text-xs font-bold text-[#111113] bg-[#FAFAFA] border border-[#E4E4E7] rounded-md px-2 py-0.5">
                    {RAG_CONFIG.retrievalTopK}
                  </span>
                </div>
                <p className="text-xs text-[#6B6B73] mt-1 leading-relaxed">
                  Jumlah potongan dokumen paling relevan yang dikirim ke LLM
                </p>
              </div>
            </div>

            {/* Banner Hijau Sistem */}
            <div className="rounded-[16px] border border-[#D1F2DE] bg-[#E7F8EF] p-3.5 text-xs sm:text-sm text-[#067647] flex items-center gap-2.5 shadow-2xs font-medium">
              <CheckCircle2 className="h-4.5 w-4.5 shrink-0 text-[#067647]" />
              <span>Indeks dokumen aktif dan tersinkronisasi.</span>
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* TAB 3: KALKULATOR TOKEN */}
        {/* ============================================================ */}
        {activeTab === "token" && (
          <div
            id="tools-panel-token"
            role="tabpanel"
            aria-labelledby="tools-tab-token"
            className="space-y-4"
          >
            {/* Slider Kontrol Jumlah Halaman PDF */}
            <div className="rounded-[20px] border border-[#E9E9EC] bg-white p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs sm:text-sm font-semibold text-[#6B6B73]">
                  Jumlah halaman PDF
                </span>
                <span className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111113]">
                  {pageCount} <span className="text-base font-normal text-[#6B6B73]">Halaman</span>
                </span>
              </div>

              {/* Slider Input (5 to 300, step 5) */}
              <div className="space-y-1">
                <input
                  type="range"
                  min={5}
                  max={300}
                  step={5}
                  value={pageCount}
                  onChange={(e) => setPageCount(Number(e.target.value))}
                  aria-label="Penggeser jumlah halaman PDF"
                  className="w-full h-2 bg-[#E9E9EC] rounded-lg appearance-none cursor-pointer accent-[#111113]"
                />
                <div className="flex justify-between text-[11px] font-mono text-[#6B6B73]">
                  <span>5 hlm</span>
                  <span>150 hlm</span>
                  <span>300 hlm</span>
                </div>
              </div>
            </div>

            {/* Dua Bar Perbandingan Token */}
            <div className="rounded-[20px] border border-[#E9E9EC] bg-white p-4 sm:p-5 space-y-4">
              {/* Bar 1: Kirim seluruh dokumen (Merah 100%) */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs sm:text-sm">
                  <span className="text-[#6B6B73] font-medium">
                    Kirim seluruh dokumen
                  </span>
                  <span className="font-mono font-bold text-red-600">
                    ~{tokenPenuh.toLocaleString("id-ID")} token
                  </span>
                </div>
                <div className="w-full bg-red-100 h-2.5 rounded-full overflow-hidden">
                  <div className="bg-red-500 h-full w-full rounded-full" />
                </div>
              </div>

              {/* Bar 2: Dengan Knowly (Hijau proporsional, min 2%) */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs sm:text-sm">
                  <span className="text-[#111113] font-semibold">
                    Dengan Knowly (5 kutipan teratas)
                  </span>
                  <span className="font-mono font-bold text-[#067647]">
                    ~{tokenRag.toLocaleString("id-ID")} token
                  </span>
                </div>
                <div className="w-full bg-[#E7F8EF] h-2.5 rounded-full overflow-hidden">
                  <div
                    style={{ width: `${ragBarWidthPercent}%` }}
                    className="bg-[#067647] h-full rounded-full transition-all duration-300"
                  />
                </div>
              </div>
            </div>

            {/* Kotak Penghematan Token Besar */}
            <div className="rounded-[20px] border border-[#D1F2DE] bg-[#E7F8EF] p-5 text-center shadow-2xs">
              <p className="text-3xl sm:text-4xl font-extrabold text-[#067647] tracking-tight">
                Hemat {persentasePenghematan}%
              </p>
              <p className="text-xs sm:text-sm text-[#067647]/90 mt-1 font-medium">
                Perkiraan kasar: 1 halaman ≈ 500 token.
              </p>
            </div>
          </div>
        )}
      </div>
    </ResponsiveSheet>
  );
}
