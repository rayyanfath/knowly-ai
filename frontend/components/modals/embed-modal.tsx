"use client";

import { Check, Code2, Copy, Key, Terminal, X } from "lucide-react";
import { useEffect, useState } from "react";
import { tokenStore } from "@/lib/api";

interface EmbedModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function EmbedModal({ isOpen, onClose }: EmbedModalProps) {
  const [activeTab, setActiveTab] = useState<"embed" | "api">("embed");
  const [copiedEmbed, setCopiedEmbed] = useState(false);
  const [copiedToken, setCopiedToken] = useState(false);
  const [copiedCurl, setCopiedCurl] = useState(false);
  const token = typeof window !== "undefined" ? tokenStore.get() || "JWT_TOKEN_HERE" : "JWT_TOKEN_HERE";

  const embedSnippet = `<iframe
  src="http://localhost:3000"
  width="100%"
  height="700"
  style="border: none; border-radius: 16px; box-shadow: 0 10px 30px rgba(0,0,0,0.1);"
  title="Knowly AI Chat Assistant"
></iframe>`;

  const curlSnippet = `curl -X POST "http://localhost:8000/api/v1/chat/sessions/{session_id}/messages" \\
  -H "Authorization: Bearer ${token.slice(0, 15)}..." \\
  -H "Content-Type: application/json" \\
  -d '{"content": "Jelaskan isi bab 1 dokumen ini!"}'`;

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  const copyToClipboard = (text: string, setCopied: (v: boolean) => void) => {
    navigator.clipboard.writeText(text);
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
        aria-label="Developer API & Embed Widget"
        className="relative z-10 w-full max-w-xl rounded-2xl border border-[#e4e7ec] bg-white p-6 shadow-2xl animate-in zoom-in-95 duration-150"
      >
        {/* Header */}
        <div className="flex items-start justify-between border-b border-[#eaecf0] pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#f5a623]/20 text-[#f5a623]">
              <Code2 className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-zinc-900">Developer API & Web Embed</h2>
              <p className="text-xs text-zinc-500">
                Integrasikan asisten dokumen Knowly AI ke situs web atau aplikasi Anda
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
            onClick={() => setActiveTab("embed")}
            className={`flex-1 rounded-lg py-2 text-xs font-semibold transition ${
              activeTab === "embed"
                ? "bg-white text-zinc-900 shadow-xs"
                : "text-zinc-500 hover:text-zinc-800"
            }`}
          >
            Widget Iframe Embed
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("api")}
            className={`flex-1 rounded-lg py-2 text-xs font-semibold transition ${
              activeTab === "api"
                ? "bg-white text-zinc-900 shadow-xs"
                : "text-zinc-500 hover:text-zinc-800"
            }`}
          >
            REST API & Token
          </button>
        </div>

        {/* Tab 1: Embed */}
        {activeTab === "embed" && (
          <div className="mt-5 space-y-4">
            <p className="text-xs text-zinc-600 leading-relaxed">
              Salin cuplikan kode HTML berikut untuk menyematkan antarmuka tanya jawab dokumen ke blog, LMS (Moodle), atau sistem internal Anda:
            </p>

            <div className="relative rounded-xl border border-zinc-200 bg-zinc-900 p-3.5 text-zinc-100">
              <pre className="font-mono text-xs leading-relaxed overflow-x-auto text-emerald-400 select-text">
                {embedSnippet}
              </pre>
              <button
                type="button"
                onClick={() => copyToClipboard(embedSnippet, setCopiedEmbed)}
                className="absolute top-2.5 right-2.5 flex items-center gap-1.5 rounded-lg bg-zinc-800 px-3 py-1.5 text-[11px] font-semibold text-white shadow-xs hover:bg-zinc-700 transition"
              >
                {copiedEmbed ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedEmbed ? "Tersalin!" : "Salin Kode"}</span>
              </button>
            </div>

            <div className="rounded-xl border border-zinc-200 bg-zinc-50/70 p-3 text-[11px] text-zinc-500">
              💡 <strong>Tips:</strong> Anda juga dapat mengarahkan tautan langsung ke dokumen spesifik dengan format URL: <code className="bg-zinc-200 px-1 py-0.5 rounded text-zinc-800">/documents/[id_dokumen]</code>
            </div>
          </div>
        )}

        {/* Tab 2: REST API */}
        {activeTab === "api" && (
          <div className="mt-5 space-y-4">
            {/* Bearer Token */}
            <div>
              <div className="flex items-center justify-between pb-1.5">
                <span className="flex items-center gap-1.5 text-xs font-semibold text-zinc-800">
                  <Key className="h-3.5 w-3.5 text-amber-500" />
                  <span>Bearer Access Token Anda:</span>
                </span>
                <button
                  type="button"
                  onClick={() => copyToClipboard(token, setCopiedToken)}
                  className="flex items-center gap-1 text-[11px] font-semibold text-zinc-700 hover:text-black"
                >
                  {copiedToken ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
                  <span>{copiedToken ? "Token Tersalin!" : "Salin Token"}</span>
                </button>
              </div>
              <input
                readOnly
                value={token}
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 font-mono text-xs text-zinc-600 select-all"
              />
            </div>

            {/* Curl Example */}
            <div>
              <div className="flex items-center justify-between pb-1.5">
                <span className="flex items-center gap-1.5 text-xs font-semibold text-zinc-800">
                  <Terminal className="h-3.5 w-3.5 text-blue-500" />
                  <span>Contoh Request cURL:</span>
                </span>
                <button
                  type="button"
                  onClick={() => copyToClipboard(curlSnippet, setCopiedCurl)}
                  className="flex items-center gap-1 text-[11px] font-semibold text-zinc-700 hover:text-black"
                >
                  {copiedCurl ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
                  <span>{copiedCurl ? "cURL Tersalin!" : "Salin cURL"}</span>
                </button>
              </div>
              <div className="rounded-xl border border-zinc-200 bg-zinc-900 p-3.5 text-zinc-100 font-mono text-xs overflow-x-auto select-text leading-relaxed text-zinc-300">
                {curlSnippet}
              </div>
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
            Selesai
          </button>
        </div>
      </div>
    </div>
  );
}
