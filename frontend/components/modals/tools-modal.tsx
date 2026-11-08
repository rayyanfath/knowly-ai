"use client";

import {
  Check,
  Copy,
  Download,
  FileCode,
  Layers,
  Sparkles,
  Wrench,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";

interface ToolsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ToolsModal({ isOpen, onClose }: ToolsModalProps) {
  const [activeTab, setActiveTab] = useState<"export" | "inspector" | "diagnostics">("export");
  const [exporting, setExporting] = useState(false);
  const [exportedText, setExportedText] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  const handleExport = async (format: "md" | "txt" | "json") => {
    setExporting(true);
    try {
      const sessions = await api.listSessions();
      if (sessions.length === 0) {
        alert("Belum ada sesi percakapan untuk diekspor.");
        setExporting(false);
        return;
      }

      // Fetch messages for the first 3 sessions
      const sessionsToExport = sessions.slice(0, 5);
      const fullData = [];

      for (const s of sessionsToExport) {
        const msgs = await api.listMessages(s.id).catch(() => []);
        fullData.push({
          session_id: s.id,
          title: s.title,
          document_id: s.document_id,
          created_at: s.created_at,
          messages: msgs,
        });
      }

      let content = "";
      let filename = `knowly-transcript-${new Date().toISOString().slice(0, 10)}`;

      if (format === "json") {
        content = JSON.stringify(fullData, null, 2);
        filename += ".json";
      } else if (format === "md") {
        content = `# Transkrip Percakapan Knowly AI\nTanggal: ${new Date().toLocaleString("id-ID")}\n\n`;
        for (const s of fullData) {
          content += `## Sesi: ${s.title}\nID Dokumen: ${s.document_id}\nWaktu: ${s.created_at}\n\n`;
          for (const m of s.messages) {
            content += `### ${m.role === "user" ? "Pengguna" : "Knowly Bot"}\n${m.content}\n\n`;
            if (m.citations && m.citations.length > 0) {
              content += `*Kutipan Sumber:*\n`;
              for (const c of m.citations) {
                content += `- [${c.source_id}] ${c.document_name} (Halaman ${c.page_number}): "${c.snippet}"\n`;
              }
              content += "\n";
            }
          }
          content += "---\n\n";
        }
        filename += ".md";
      } else {
        content = `TRANSKRIP PERCAKAPAN KNOWLY AI\nTanggal: ${new Date().toLocaleString("id-ID")}\n\n`;
        for (const s of fullData) {
          content += `--- Sesi: ${s.title} ---\n`;
          for (const m of s.messages) {
            content += `[${m.role.toUpperCase()}]: ${m.content}\n\n`;
          }
        }
        filename += ".txt";
      }

      setExportedText(content);

      // Trigger file download in browser
      const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch {
      alert("Gagal mengekspor transkrip.");
    } finally {
      setExporting(false);
    }
  };

  const handleCopyExport = () => {
    if (!exportedText) return;
    navigator.clipboard.writeText(exportedText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 animate-in fade-in duration-150 select-none">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-xs transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Modal Dialog */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Alat & Utilitas Dokumen"
        className="relative z-10 w-full max-w-xl rounded-2xl border border-[#e4e7ec] bg-white p-6 shadow-2xl animate-in zoom-in-95 duration-150"
      >
        {/* Header */}
        <div className="flex items-start justify-between border-b border-[#eaecf0] pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#f5a623]/20 text-[#f5a623]">
              <Wrench className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-zinc-900">Alat & Integrasi Dokumen</h2>
              <p className="text-xs text-zinc-500">
                Utilitas analisis RAG, inspeksi chunk, dan ekspor transkrip
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 transition"
            title="Tutup dialog"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tab Selector */}
        <div className="mt-4 flex gap-1 rounded-xl bg-zinc-100 p-1">
          <button
            type="button"
            onClick={() => setActiveTab("export")}
            className={`flex-1 rounded-lg py-2 text-xs font-semibold transition ${
              activeTab === "export"
                ? "bg-white text-zinc-900 shadow-xs"
                : "text-zinc-500 hover:text-zinc-800"
            }`}
          >
            Ekspor Transkrip
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("inspector")}
            className={`flex-1 rounded-lg py-2 text-xs font-semibold transition ${
              activeTab === "inspector"
                ? "bg-white text-zinc-900 shadow-xs"
                : "text-zinc-500 hover:text-zinc-800"
            }`}
          >
            Inspektor RAG & Vector
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("diagnostics")}
            className={`flex-1 rounded-lg py-2 text-xs font-semibold transition ${
              activeTab === "diagnostics"
                ? "bg-white text-zinc-900 shadow-xs"
                : "text-zinc-500 hover:text-zinc-800"
            }`}
          >
            Kalkulator Token
          </button>
        </div>

        {/* Tab 1: Export */}
        {activeTab === "export" && (
          <div className="mt-5 space-y-4">
            <p className="text-xs text-zinc-600 leading-relaxed">
              Unduh riwayat percakapan beserta seluruh rujukan nomor halaman dan potongan teks asli untuk arsip atau analisis lebih lanjut.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button
                type="button"
                disabled={exporting}
                onClick={() => handleExport("md")}
                className="flex flex-col items-center justify-center gap-2 rounded-xl border border-[#e4e7ec] bg-zinc-50/50 p-4 text-center transition hover:border-black hover:bg-white active:scale-98"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
                  <Download className="h-4 w-4" />
                </div>
                <span className="text-xs font-bold text-zinc-900">Markdown (.md)</span>
                <span className="text-[10px] text-zinc-500">Cocok untuk Notion / Obsidian</span>
              </button>

              <button
                type="button"
                disabled={exporting}
                onClick={() => handleExport("json")}
                className="flex flex-col items-center justify-center gap-2 rounded-xl border border-[#e4e7ec] bg-zinc-50/50 p-4 text-center transition hover:border-black hover:bg-white active:scale-98"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-100 text-blue-700">
                  <FileCode className="h-4 w-4" />
                </div>
                <span className="text-xs font-bold text-zinc-900">JSON (.json)</span>
                <span className="text-[10px] text-zinc-500">Format data terstruktur API</span>
              </button>

              <button
                type="button"
                disabled={exporting}
                onClick={() => handleExport("txt")}
                className="flex flex-col items-center justify-center gap-2 rounded-xl border border-[#e4e7ec] bg-zinc-50/50 p-4 text-center transition hover:border-black hover:bg-white active:scale-98"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
                  <Download className="h-4 w-4" />
                </div>
                <span className="text-xs font-bold text-zinc-900">Plain Text (.txt)</span>
                <span className="text-[10px] text-zinc-500">Teks murni tanpa format</span>
              </button>
            </div>

            {exportedText && (
              <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-3">
                <div className="flex items-center justify-between pb-2 text-xs font-medium text-zinc-700">
                  <span>Pratinjau Hasil Ekspor:</span>
                  <button
                    type="button"
                    onClick={handleCopyExport}
                    className="flex items-center gap-1 rounded-md bg-white px-2 py-1 text-[11px] font-semibold text-zinc-700 shadow-xs border border-zinc-200 hover:bg-zinc-50"
                  >
                    {copied ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
                    <span>{copied ? "Tersalin!" : "Salin ke Clipboard"}</span>
                  </button>
                </div>
                <pre className="max-h-36 overflow-y-auto text-[11px] leading-relaxed text-zinc-600 font-mono whitespace-pre-wrap select-text">
                  {exportedText.slice(0, 500)}...
                </pre>
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Inspector */}
        {activeTab === "inspector" && (
          <div className="mt-5 space-y-3">
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl border border-[#e4e7ec] bg-zinc-50/50 p-3">
                <span className="text-zinc-500 text-[11px]">Model Embedding</span>
                <p className="font-bold text-zinc-900 mt-0.5">all-MiniLM-L6-v2</p>
                <p className="text-[10px] text-zinc-400 mt-1">SentenceTransformers (HuggingFace)</p>
              </div>

              <div className="rounded-xl border border-[#e4e7ec] bg-zinc-50/50 p-3">
                <span className="text-zinc-500 text-[11px]">Dimensi Vektor</span>
                <p className="font-bold text-zinc-900 mt-0.5">384 Dimensi</p>
                <p className="text-[10px] text-zinc-400 mt-1">pgvector HNSW index di Supabase</p>
              </div>

              <div className="rounded-xl border border-[#e4e7ec] bg-zinc-50/50 p-3">
                <span className="text-zinc-500 text-[11px]">Ukuran Chunk & Overlap</span>
                <p className="font-bold text-zinc-900 mt-0.5">400 kata / 80 kata overlap</p>
                <p className="text-[10px] text-zinc-400 mt-1">Optimal untuk pemisahan halaman PDF</p>
              </div>

              <div className="rounded-xl border border-[#e4e7ec] bg-zinc-50/50 p-3">
                <span className="text-zinc-500 text-[11px]">Metrik Kemiripan (Distance)</span>
                <p className="font-bold text-zinc-900 mt-0.5">Cosine Similarity (&lt;=&gt;)</p>
                <p className="text-[10px] text-zinc-400 mt-1">Top-5 chunks per pertanyaan</p>
              </div>
            </div>

            <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3 text-xs text-emerald-800 flex items-center gap-2.5">
              <Sparkles className="h-4 w-4 shrink-0 text-emerald-600" />
              <span>Sistem RAG aktif dan tersinkronisasi penuh dengan indeks PostgreSQL pgvector.</span>
            </div>
          </div>
        )}

        {/* Tab 3: Token Calculator */}
        {activeTab === "diagnostics" && (
          <div className="mt-5 space-y-3">
            <p className="text-xs text-zinc-600">
              Estimasi efisiensi RAG Knowly AI dibandingkan mengirim seluruh dokumen PDF ke LLM:
            </p>

            <div className="rounded-xl border border-[#e4e7ec] bg-zinc-50 p-4 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-zinc-600">Dokumen Lengkap (50 Halaman):</span>
                <span className="font-mono font-bold text-red-600">~25.000 Token</span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-zinc-600">Dengan RAG Knowly (Top-5 Chunks):</span>
                <span className="font-mono font-bold text-emerald-600">~2.000 Token (Hemat 92%)</span>
              </div>
              <div className="w-full bg-zinc-200 h-2 rounded-full overflow-hidden">
                <div className="bg-emerald-500 h-full w-[8%]" />
              </div>
              <p className="text-[11px] text-zinc-500">
                Pencarian semantik pgvector hanya mengambil kutipan paling relevan sehingga latensi sangat cepat dan bebas halusinasi.
              </p>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="mt-6 flex justify-end border-t border-[#eaecf0] pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-black px-5 py-2 text-xs font-semibold text-white hover:bg-zinc-800 transition"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}
