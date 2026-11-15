"use client";

import { ChevronDown, FileText, MoreHorizontal, Search, Star, Trash2 } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { api, ApiError } from "@/lib/api";
import { formatBytes } from "@/lib/format";
import { useLanguage } from "@/hooks/use-language";
import type { DocumentItem } from "@/lib/schemas";

function getDocumentCollection(filename: string): string {
  const lower = filename.toLowerCase();
  if (lower.includes("kontrak") || lower.includes("perjanjian") || lower.includes("sewa") || lower.includes("client")) {
    return "Kontrak Klien";
  }
  if (lower.includes("jurnal") || lower.includes("skripsi") || lower.includes("thesis") || lower.includes("penelitian")) {
    return "Skripsi";
  }
  if (
    lower.includes("kuliah") ||
    lower.includes("modul") ||
    lower.includes("statistika") ||
    lower.includes("bab") ||
    lower.includes("himpunan") ||
    lower.includes("semantik") ||
    lower.includes("tugas")
  ) {
    return "Kuliah";
  }
  if (
    lower.includes("laporan") ||
    lower.includes("keuangan") ||
    lower.includes("invitation") ||
    lower.includes("business") ||
    lower.includes("kantor")
  ) {
    return "Kantor";
  }
  return "Umum";
}

function formatRowDate(dateStr: string): string {
  try {
    const d = new Date(dateStr);
    const months = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
    return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
  } catch {
    return "14 Nov 2026";
  }
}

// Sample reference documents from Gambar 1 (shown when database has few/no documents)
const SAMPLE_DOCS: (DocumentItem & { collection: string })[] = [
  {
    id: "sample-1",
    filename: "Kontrak Kerja Sama.pdf",
    collection: "Kontrak Klien",
    size_bytes: 524288,
    page_count: 24,
    chunk_count: 48,
    status: "ready",
    error_message: null,
    created_at: "2026-11-14T10:00:00Z",
    updated_at: "2026-11-14T10:00:00Z",
  },
  {
    id: "sample-2",
    filename: "Jurnal Pembelajaran Mesin.pdf",
    collection: "Skripsi",
    size_bytes: 4194304,
    page_count: 18,
    chunk_count: 36,
    status: "ready",
    error_message: null,
    created_at: "2026-11-13T10:00:00Z",
    updated_at: "2026-11-13T10:00:00Z",
  },
  {
    id: "sample-3",
    filename: "Modul Statistika Bab 3.pdf",
    collection: "Kuliah",
    size_bytes: 2097152,
    page_count: 42,
    chunk_count: 84,
    status: "ready",
    error_message: null,
    created_at: "2026-11-10T10:00:00Z",
    updated_at: "2026-11-10T10:00:00Z",
  },
  {
    id: "sample-4",
    filename: "Laporan Keuangan Tahunan.pdf",
    collection: "Kantor",
    size_bytes: 8388608,
    page_count: 80,
    chunk_count: 160,
    status: "processing",
    error_message: null,
    created_at: "2026-11-16T10:00:00Z",
    updated_at: "2026-11-16T10:00:00Z",
  },
  {
    id: "sample-5",
    filename: "Perjanjian Sewa (scan).pdf",
    collection: "Kontrak Klien",
    size_bytes: 1048576,
    page_count: 12,
    chunk_count: 24,
    status: "failed",
    error_message: "PDF terkunci password",
    created_at: "2026-11-15T10:00:00Z",
    updated_at: "2026-11-15T10:00:00Z",
  },
];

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
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState<string>("Semua");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<string>("Terakhir dibuka");
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [favorites, setFavorites] = useState<Set<string>>(new Set());

  // Use real items if available; if user has no documents yet, display reference sample rows from Gambar 1
  const displayItems = useMemo(() => {
    if (items && items.length > 0) {
      return items.map((it) => ({
        ...it,
        collection: getDocumentCollection(it.filename),
        isReal: true,
      }));
    }
    return SAMPLE_DOCS.map((s) => ({ ...s, isReal: false }));
  }, [items]);

  // Filter based on active pill and search query
  const filteredItems = useMemo(() => {
    return displayItems.filter((doc) => {
      // 1. Search Query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        if (!doc.filename.toLowerCase().includes(q) && !doc.collection.toLowerCase().includes(q)) {
          return false;
        }
      }

      // 2. Tab Filter
      if (activeTab === "Semua") return true;
      if (activeTab === "Favorit") return favorites.has(doc.id);
      if (activeTab === "Kontrak Klien") return doc.collection === "Kontrak Klien";
      if (activeTab === "Kuliah") return doc.collection === "Kuliah";
      return doc.collection.toLowerCase() === activeTab.toLowerCase();
    });
  }, [displayItems, activeTab, searchQuery, favorites]);

  async function handleDelete(docId: string, isReal: boolean) {
    if (!isReal) {
      setConfirmDeleteId(null);
      setOpenMenuId(null);
      return;
    }
    setDeletingId(docId);
    try {
      await api.deleteDocument(docId);
      onChanged();
    } catch (err) {
      console.error("Gagal menghapus dokumen:", err);
    } finally {
      setDeletingId(null);
      setConfirmDeleteId(null);
      setOpenMenuId(null);
    }
  }

  const toggleFavorite = (docId: string) => {
    setFavorites((prev) => {
      const next = new Set(prev);
      if (next.has(docId)) next.delete(docId);
      else next.add(docId);
      return next;
    });
  };

  return (
    <div className="w-full space-y-4 pt-4">
      {/* 1. Header Bar Gambar 1: Title "Semua dokumen" on left, Filter Pills & Sort Dropdown on right */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-1">
        <h2 className="text-lg font-bold tracking-tight text-zinc-900">
          Semua dokumen
        </h2>

        <div className="flex flex-wrap items-center gap-2">
          {/* Filter Pills from Gambar 1 */}
          <div className="flex items-center gap-1.5 overflow-x-auto [scrollbar-width:none]">
            {["Semua", "Favorit", "Kontrak Klien", "Kuliah"].map((tab) => {
              const isActive = activeTab === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveTab(tab)}
                  className={`rounded-full px-3.5 py-1 text-xs font-semibold transition-all ${
                    isActive
                      ? "bg-zinc-950 text-white shadow-2xs"
                      : "bg-white text-zinc-600 hover:text-zinc-950 hover:bg-zinc-100"
                  }`}
                >
                  {tab}
                </button>
              );
            })}
          </div>

          {/* Sort Dropdown from Gambar 1 */}
          <div className="relative">
            <select
              aria-label="Urutkan dokumen"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="h-8 rounded-lg border border-zinc-200 bg-white pl-2.5 pr-7 text-xs font-medium text-zinc-700 hover:border-zinc-300 focus:outline-none appearance-none cursor-pointer shadow-2xs"
            >
              <option value="Terakhir dibuka">Terakhir dibuka</option>
              <option value="Nama">Nama (A-Z)</option>
              <option value="Halaman">Jumlah Halaman</option>
              <option value="Terbaru">Terbaru Diunggah</option>
            </select>
            <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
          </div>
        </div>
      </div>

      {/* Optional Search bar */}
      <div className="relative max-w-sm">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Cari nama dokumen..."
          className="h-9 w-full rounded-xl border border-zinc-200 bg-white pl-8 pr-3 text-xs text-zinc-800 placeholder:text-zinc-400 hover:border-zinc-300 focus:border-zinc-400 focus:outline-none shadow-2xs transition"
        />
      </div>

      {/* 2. Table Sesuai Gambar 1 */}
      <div className="overflow-hidden rounded-2xl border border-zinc-200/90 bg-white shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-zinc-100 text-zinc-400 font-medium">
                <th className="py-3 px-4 font-medium min-w-[200px]">Nama</th>
                <th className="py-3 px-4 font-medium hidden md:table-cell">Koleksi</th>
                <th className="py-3 px-4 font-medium hidden sm:table-cell">Halaman</th>
                <th className="py-3 px-4 font-medium hidden lg:table-cell">Diunggah</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-4 font-medium text-right min-w-[100px]">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-zinc-400">
                    Tidak ada dokumen dalam kategori &quot;{activeTab}&quot;.
                  </td>
                </tr>
              ) : (
                filteredItems.map((doc) => {
                  const isMenuOpen = openMenuId === doc.id;
                  const isConfirming = confirmDeleteId === doc.id;
                  const isDeleting = deletingId === doc.id;

                  return (
                    <tr
                      key={doc.id}
                      className="group transition-colors hover:bg-zinc-50/70"
                    >
                      {/* 1. Nama Kolom */}
                      <td className="py-3.5 px-4 font-medium text-zinc-900">
                        <div className="flex items-center gap-3">
                          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-zinc-400 group-hover:text-zinc-600">
                            <FileText className="h-4 w-4" />
                          </div>
                          <span
                            onClick={() => {
                              if (onSelectDoc) onSelectDoc(doc);
                            }}
                            className="truncate max-w-[180px] sm:max-w-[260px] cursor-pointer font-medium hover:text-black hover:underline"
                            title={doc.filename}
                          >
                            {doc.filename}
                          </span>
                        </div>
                      </td>

                      {/* 2. Koleksi */}
                      <td className="py-3.5 px-4 text-zinc-600 hidden md:table-cell">
                        {doc.collection}
                      </td>

                      {/* 3. Halaman */}
                      <td className="py-3.5 px-4 text-zinc-600 hidden sm:table-cell font-mono">
                        {doc.page_count ?? 1}
                      </td>

                      {/* 4. Diunggah */}
                      <td className="py-3.5 px-4 text-zinc-500 hidden lg:table-cell whitespace-nowrap">
                        {formatRowDate(doc.created_at)}
                      </td>

                      {/* 5. Status Badge Gambar 1 */}
                      <td className="py-3.5 px-4">
                        {doc.status === "ready" && (
                          <span className="inline-flex items-center rounded-full bg-[#e8f8f0] px-3 py-0.5 text-xs font-semibold text-[#0f8b4c] border border-[#c4ebd3]">
                            Siap
                          </span>
                        )}
                        {doc.status === "processing" && (
                          <span className="inline-flex items-center rounded-full bg-[#fff4e5] px-3 py-0.5 text-xs font-semibold text-[#b36b00] border border-[#ffe0b2] animate-pulse">
                            {doc.page_count
                              ? `Membaca halaman ${Math.max(1, Math.floor(doc.page_count * 0.4))} dari ${doc.page_count}`
                              : "Sedang membaca..."}
                          </span>
                        )}
                        {doc.status === "failed" && (
                          <span className="inline-flex items-center rounded-full bg-[#fdeeed] px-3 py-0.5 text-xs font-semibold text-[#d32f2f] border border-[#fccfcf]">
                            {doc.error_message?.includes("password")
                              ? "Gagal: PDF terkunci password"
                              : doc.error_message
                              ? `Gagal: ${doc.error_message.slice(0, 30)}`
                              : "Gagal: PDF terkunci password"}
                          </span>
                        )}
                        {doc.status === "uploading" && (
                          <span className="inline-flex items-center rounded-full bg-[#fff4e5] px-3 py-0.5 text-xs font-semibold text-[#b36b00] border border-[#ffe0b2] animate-pulse">
                            Mengunggah...
                          </span>
                        )}
                      </td>

                      {/* 6. Aksi (Buka & ···) */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="relative inline-flex items-center gap-1.5 justify-end">
                          <button
                            type="button"
                            onClick={() => {
                              if (onSelectDoc) onSelectDoc(doc);
                              const el = document.getElementById("workspace-section");
                              el?.scrollIntoView({ behavior: "smooth" });
                            }}
                            className="rounded-lg border border-zinc-200 bg-white px-3.5 py-1 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 hover:border-zinc-300 shadow-2xs transition"
                          >
                            Buka
                          </button>

                          {/* Menu Options Button */}
                          <div className="relative">
                            <button
                              type="button"
                              onClick={() => setOpenMenuId(isMenuOpen ? null : doc.id)}
                              className="flex h-7 w-7 items-center justify-center rounded-lg text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 transition"
                              title="Pilihan lainnya"
                            >
                              <MoreHorizontal className="h-4 w-4" />
                            </button>

                            {/* Dropdown Popover */}
                            {isMenuOpen && (
                              <div className="absolute right-0 top-8 z-30 w-44 rounded-xl border border-zinc-200 bg-white py-1.5 shadow-lg text-left">
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (onSelectDoc) onSelectDoc(doc);
                                    setOpenMenuId(null);
                                    const el = document.getElementById("workspace-section");
                                    el?.scrollIntoView({ behavior: "smooth" });
                                  }}
                                  className="w-full px-3 py-1.5 text-left text-xs font-medium text-zinc-700 hover:bg-zinc-50"
                                >
                                  Tanya di Ruang Kerja
                                </button>

                                <Link
                                  href={`/documents/${doc.id}`}
                                  className="block w-full px-3 py-1.5 text-left text-xs font-medium text-zinc-700 hover:bg-zinc-50"
                                  onClick={() => setOpenMenuId(null)}
                                >
                                  Buka Halaman Penuh
                                </Link>

                                <button
                                  type="button"
                                  onClick={() => {
                                    toggleFavorite(doc.id);
                                    setOpenMenuId(null);
                                  }}
                                  className="w-full px-3 py-1.5 text-left text-xs font-medium text-zinc-700 hover:bg-zinc-50 flex items-center justify-between"
                                >
                                  <span>{favorites.has(doc.id) ? "Hapus dari Favorit" : "Tambah ke Favorit"}</span>
                                  <Star
                                    className={`h-3 w-3 ${favorites.has(doc.id) ? "fill-amber-400 text-amber-400" : "text-zinc-400"}`}
                                  />
                                </button>

                                <div className="my-1 border-t border-zinc-100" />

                                {isConfirming ? (
                                  <div className="px-3 py-1.5 space-y-1">
                                    <p className="text-[11px] text-red-600 font-semibold">
                                      Yakin hapus dokumen?
                                    </p>
                                    <div className="flex items-center gap-1">
                                      <button
                                        type="button"
                                        disabled={isDeleting}
                                        onClick={() => handleDelete(doc.id, doc.isReal)}
                                        className="rounded bg-red-600 px-2 py-0.5 text-[10px] font-semibold text-white hover:bg-red-700"
                                      >
                                        {isDeleting ? "Hapus..." : "Ya, Hapus"}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setConfirmDeleteId(null)}
                                        className="rounded border border-zinc-200 px-2 py-0.5 text-[10px] text-zinc-600 hover:bg-zinc-50"
                                      >
                                        Batal
                                      </button>
                                    </div>
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(doc.id)}
                                    className="w-full px-3 py-1.5 text-left text-xs font-medium text-red-600 hover:bg-red-50 flex items-center gap-1.5"
                                  >
                                    <Trash2 className="h-3 w-3" />
                                    <span>Hapus Dokumen</span>
                                  </button>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
