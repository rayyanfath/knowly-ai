"use client";

import {
  AlertTriangle,
  Check,
  Code2,
  Copy,
  Key,
  Loader2,
  Plus,
  Terminal,
  Trash2,
  X,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { api, ApiError } from "@/lib/api";
import type { ApiKeyItem, CreateApiKeyResult } from "@/lib/schemas";

interface EmbedModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const API_BASE = (
  process.env.NEXT_PUBLIC_API_URL ||
  "https://knowly-ai-backend-production-37023c2f.up.railway.app/api/v1"
).replace(/\/$/, "");

function formatShortDate(iso?: string | null): string {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return iso;
  }
}

export function EmbedModal({ isOpen, onClose }: EmbedModalProps) {
  const [activeTab, setActiveTab] = useState<"api" | "embed">("api");
  const [copiedEmbed, setCopiedEmbed] = useState(false);
  const [copiedNewKey, setCopiedNewKey] = useState(false);
  const [copiedCurl, setCopiedCurl] = useState(false);

  // API keys state
  const [keys, setKeys] = useState<ApiKeyItem[]>([]);
  const [loadingKeys, setLoadingKeys] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [newName, setNewName] = useState("");
  const [expiresInDays, setExpiresInDays] = useState<string>("");
  const [creating, setCreating] = useState(false);
  const [createdKey, setCreatedKey] = useState<CreateApiKeyResult | null>(null);
  const [revokingId, setRevokingId] = useState<string | null>(null);

  const loadKeys = useCallback(async () => {
    setLoadingKeys(true);
    setError(null);
    try {
      const list = await api.listApiKeys();
      setKeys(list);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Gagal memuat daftar API key."
      );
    } finally {
      setLoadingKeys(false);
    }
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    loadKeys();
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose, loadKeys]);

  const handleCreateKey = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    setCreating(true);
    setError(null);
    try {
      const days = expiresInDays ? Number(expiresInDays) : null;
      const result = await api.createApiKey(trimmed, days);
      setCreatedKey(result);
      setNewName("");
      setExpiresInDays("");
      await loadKeys();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Gagal membuat API key baru."
      );
    } finally {
      setCreating(false);
    }
  };

  const handleRevokeKey = async (id: string) => {
    setRevokingId(id);
    setError(null);
    try {
      await api.revokeApiKey(id);
      if (createdKey?.id === id) setCreatedKey(null);
      await loadKeys();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Gagal mencabut API key."
      );
    } finally {
      setRevokingId(null);
    }
  };

  const siteOrigin =
    typeof window !== "undefined"
      ? window.location.origin
      : "https://www.knowly-ai.my.id";

  const embedSnippet = `<iframe
  src="${siteOrigin}"
  width="100%"
  height="700"
  style="border: none; border-radius: 16px; box-shadow: 0 10px 30px rgba(0,0,0,0.1);"
  title="Knowly AI Chat Assistant"
></iframe>`;

  const displayKeyForCurl = createdKey?.api_key || "knw_live_YOUR_API_KEY";
  const curlSnippet = `curl -X POST "${API_BASE}/chat/sessions/{session_id}/messages" \\
  -H "X-API-Key: ${displayKeyForCurl}" \\
  -H "Content-Type: application/json" \\
  -d '{"content": "Jelaskan isi bab 1 dokumen ini!"}'`;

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
        aria-label="Developer API Keys & Web Embed"
        className="relative z-10 flex max-h-[90vh] w-full max-w-2xl flex-col rounded-2xl border border-[#e4e7ec] bg-white shadow-2xl animate-in zoom-in-95 duration-150"
      >
        {/* Header */}
        <div className="flex shrink-0 items-start justify-between border-b border-[#eaecf0] px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#f5a623]/20 text-[#d97706]">
              <Key className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-zinc-900">
                Developer API Keys & Web Embed
              </h2>
              <p className="text-xs text-zinc-500">
                Buat API key server-to-server (<code className="font-mono">knw_live_...</code>) untuk integrasi ke aplikasi eksternal
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 transition"
            title="Tutup dialog"
            aria-label="Tutup dialog"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tab Selector */}
        <div className="shrink-0 px-6 pt-4">
          <div className="flex gap-1 rounded-xl bg-zinc-100 p-1">
            <button
              type="button"
              onClick={() => setActiveTab("api")}
              className={`flex-1 flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
                activeTab === "api"
                  ? "bg-white text-zinc-900 shadow-xs"
                  : "text-zinc-500 hover:text-zinc-800"
              }`}
            >
              <Key className="h-3.5 w-3.5" />
              <span>API Keys & REST API</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("embed")}
              className={`flex-1 flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
                activeTab === "embed"
                  ? "bg-white text-zinc-900 shadow-xs"
                  : "text-zinc-500 hover:text-zinc-800"
              }`}
            >
              <Code2 className="h-3.5 w-3.5" />
              <span>Widget Iframe Embed</span>
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          {/* Tab 1: API Keys */}
          {activeTab === "api" && (
            <div className="space-y-5">
              {/* Create new API key form */}
              <form
                onSubmit={handleCreateKey}
                className="rounded-xl border border-zinc-200 bg-zinc-50/70 p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-zinc-900">
                    Buat API Key Baru
                  </span>
                  <span className="text-[11px] text-zinc-500">
                    Header: <code className="font-mono text-zinc-700">X-API-Key</code>
                  </span>
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    required
                    maxLength={80}
                    placeholder="Nama integrasi (mis. UMKONE Production)"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    className="flex-1 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-black focus:outline-none select-text"
                  />
                  <select
                    value={expiresInDays}
                    onChange={(e) => setExpiresInDays(e.target.value)}
                    aria-label="Masa berlaku API key"
                    className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs text-zinc-700 focus:border-black focus:outline-none"
                  >
                    <option value="">Tanpa batas waktu</option>
                    <option value="30">30 hari</option>
                    <option value="90">90 hari</option>
                    <option value="365">1 tahun</option>
                  </select>
                  <button
                    type="submit"
                    disabled={creating || !newName.trim()}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-black px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-zinc-800 disabled:opacity-50 transition shrink-0"
                  >
                    {creating ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Plus className="h-3.5 w-3.5" />
                    )}
                    <span>Buat Key</span>
                  </button>
                </div>
              </form>

              {/* Error banner */}
              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
                >
                  {error}
                </div>
              )}

              {/* One-time reveal banner for newly generated key */}
              {createdKey && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-bold text-emerald-900">
                      <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
                      <span>
                        API Key &ldquo;{createdKey.name}&rdquo; berhasil dibuat! Salin sekarang — hanya ditampilkan sekali.
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setCreatedKey(null)}
                      className="text-emerald-700 hover:text-emerald-950"
                      aria-label="Tutup pemberitahuan key baru"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      readOnly
                      value={createdKey.api_key}
                      className="flex-1 rounded-lg border border-emerald-300 bg-white px-3 py-2 font-mono text-xs text-zinc-900 select-all"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        copyToClipboard(createdKey.api_key, setCopiedNewKey)
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-800 transition shrink-0"
                    >
                      {copiedNewKey ? (
                        <Check className="h-3.5 w-3.5" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      <span>{copiedNewKey ? "Tersalin!" : "Salin Key"}</span>
                    </button>
                  </div>
                  <p className="text-[11px] text-emerald-800">
                    Simpan di <code className="font-mono bg-emerald-100 px-1 rounded">.env</code> server Anda sebagai <code className="font-mono bg-emerald-100 px-1 rounded">KNOWLY_API_KEY</code>. Jangan pernah taruh API key ini di kode frontend publik.
                  </p>
                </div>
              )}

              {/* Existing API Keys List */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-zinc-800">
                    Daftar API Key ({keys.filter((k) => !k.revoked_at).length} aktif)
                  </span>
                </div>

                {loadingKeys ? (
                  <div className="flex items-center justify-center gap-2 rounded-xl border border-zinc-200 py-6 text-xs text-zinc-500">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Memuat API keys…</span>
                  </div>
                ) : keys.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-zinc-200 py-6 text-center text-xs text-zinc-500">
                    Belum ada API key. Buat satu di atas untuk mulai integrasi (misalnya ke UMKONE).
                  </div>
                ) : (
                  <ul className="divide-y divide-zinc-100 rounded-xl border border-zinc-200 overflow-hidden">
                    {keys.map((item) => {
                      const isRevoked = Boolean(item.revoked_at);
                      const isExpired =
                        !isRevoked &&
                        Boolean(item.expires_at) &&
                        new Date(item.expires_at!).getTime() <= Date.now();
                      return (
                        <li
                          key={item.id}
                          className="flex flex-wrap items-center justify-between gap-3 bg-white px-4 py-3 text-xs"
                        >
                          <div className="min-w-0 space-y-0.5">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-zinc-900 truncate">
                                {item.name}
                              </span>
                              {isRevoked ? (
                                <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[10px] font-bold text-zinc-500">
                                  Dicabut
                                </span>
                              ) : isExpired ? (
                                <span className="rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-bold text-red-600">
                                  Kedaluwarsa
                                </span>
                              ) : (
                                <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                                  Aktif
                                </span>
                              )}
                            </div>
                            <div className="flex flex-wrap items-center gap-2 text-[11px] text-zinc-500">
                              <code className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-zinc-700">
                                {item.key_prefix}••••••••
                              </code>
                              <span>Dibuat {formatShortDate(item.created_at)}</span>
                              {item.last_used_at && (
                                <>
                                  <span>•</span>
                                  <span>Dipakai {formatShortDate(item.last_used_at)}</span>
                                </>
                              )}
                              {item.expires_at && (
                                <>
                                  <span>•</span>
                                  <span>Exp {formatShortDate(item.expires_at)}</span>
                                </>
                              )}
                            </div>
                          </div>

                          {!isRevoked && (
                            <button
                              type="button"
                              onClick={() => handleRevokeKey(item.id)}
                              disabled={revokingId === item.id}
                              className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-[11px] font-semibold text-red-600 hover:bg-red-100 disabled:opacity-50 transition shrink-0"
                            >
                              {revokingId === item.id ? (
                                <Loader2 className="h-3 w-3 animate-spin" />
                              ) : (
                                <Trash2 className="h-3 w-3" />
                              )}
                              <span>Cabut</span>
                            </button>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              {/* Curl Example */}
              <div>
                <div className="flex items-center justify-between pb-1.5">
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-zinc-800">
                    <Terminal className="h-3.5 w-3.5 text-blue-500" />
                    <span>Contoh Request Server-to-Server (cURL):</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => copyToClipboard(curlSnippet, setCopiedCurl)}
                    className="flex items-center gap-1 text-[11px] font-semibold text-zinc-700 hover:text-black"
                  >
                    {copiedCurl ? (
                      <Check className="h-3 w-3 text-emerald-600" />
                    ) : (
                      <Copy className="h-3 w-3" />
                    )}
                    <span>{copiedCurl ? "cURL Tersalin!" : "Salin cURL"}</span>
                  </button>
                </div>
                <pre className="rounded-xl border border-zinc-200 bg-zinc-900 p-3.5 font-mono text-xs overflow-x-auto select-text leading-relaxed text-zinc-200">
                  {curlSnippet}
                </pre>
              </div>
            </div>
          )}

          {/* Tab 2: Embed */}
          {activeTab === "embed" && (
            <div className="space-y-4">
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
                  {copiedEmbed ? (
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  <span>{copiedEmbed ? "Tersalin!" : "Salin Kode"}</span>
                </button>
              </div>

              <div className="rounded-xl border border-zinc-200 bg-zinc-50/70 p-3 text-[11px] text-zinc-500">
                <strong>Tips:</strong> Anda juga dapat mengarahkan tautan langsung ke dokumen spesifik dengan format URL:{" "}
                <code className="bg-zinc-200 px-1 py-0.5 rounded text-zinc-800">
                  /documents/[id_dokumen]
                </code>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex shrink-0 justify-end border-t border-[#eaecf0] px-6 py-4">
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
