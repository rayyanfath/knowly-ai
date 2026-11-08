"use client";

import {
  Clock,
  FileText,
  MessageSquare,
  Plus,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import type { ChatSession } from "@/lib/schemas";

interface RecentChatsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export function RecentChatsDrawer({ isOpen, onClose }: RecentChatsDrawerProps) {
  const router = useRouter();
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [docNames, setDocNames] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState("");

  // Fetch all recent sessions and document names when opened
  useEffect(() => {
    if (!isOpen) return;

    const controller = new AbortController();
    setLoading(true);

    Promise.all([
      api.listSessions(undefined, controller.signal).catch(() => []),
      api.listDocuments({ limit: 100 }, controller.signal).catch(() => ({ items: [] })),
    ])
      .then(([sessionsData, docsData]) => {
        setSessions(sessionsData);
        const nameMap: Record<string, string> = {};
        for (const d of docsData.items) {
          nameMap[d.id] = d.filename;
        }
        setDocNames(nameMap);
      })
      .finally(() => setLoading(false));

    return () => controller.abort();
  }, [isOpen]);

  // Close on Escape key
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  // Filter sessions
  const filteredSessions = useMemo(() => {
    if (!query.trim()) return sessions;
    const q = query.toLowerCase();
    return sessions.filter((s) => {
      const docName = docNames[s.document_id];
      return (
        s.title.toLowerCase().includes(q) ||
        (docName !== undefined && docName.toLowerCase().includes(q))
      );
    });
  }, [sessions, query, docNames]);

  // Group by date
  const groups = useMemo(() => {
    const today: ChatSession[] = [];
    const yesterday: ChatSession[] = [];
    const prev7Days: ChatSession[] = [];
    const older: ChatSession[] = [];

    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const yesterdayStart = todayStart - 86400000;
    const sevenDaysStart = todayStart - 7 * 86400000;

    for (const session of filteredSessions) {
      const time = new Date(session.created_at).getTime();
      if (time >= todayStart) {
        today.push(session);
      } else if (time >= yesterdayStart) {
        yesterday.push(session);
      } else if (time >= sevenDaysStart) {
        prev7Days.push(session);
      } else {
        older.push(session);
      }
    }

    return [
      { label: "HARI INI", items: today },
      { label: "KEMARIN", items: yesterday },
      { label: "7 HARI TERAKHIR", items: prev7Days },
      { label: "SEBELUMNYA", items: older },
    ].filter((g) => g.items.length > 0);
  }, [filteredSessions]);

  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop overlay */}
      <div
        className="fixed inset-0 z-40 bg-black/30 backdrop-blur-xs transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Drawer Container (slides out next to 56px right rail) */}
      <aside
        aria-label="Panel Riwayat Percakapan"
        className="fixed right-14 top-0 bottom-0 z-50 flex w-80 sm:w-88 flex-col border-l border-[#e4e7ec] bg-white shadow-2xl animate-in slide-in-from-right duration-200 select-none"
      >
        {/* Header */}
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-[#eaecf0] px-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#f5a623]/20 text-[#f5a623]">
              <MessageSquare className="h-4 w-4" />
            </div>
            <div>
              <h2 className="font-bold text-sm text-zinc-900 tracking-tight">Riwayat Percakapan</h2>
              <p className="text-[11px] text-zinc-400">
                {sessions.length > 0 ? `${sessions.length} percakapan tersimpan` : "Semua riwayat chat"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-7 w-7 items-center justify-center rounded-lg text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 transition"
            title="Tutup riwayat"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Action Button: + New Conversation */}
        <div className="p-3.5 pb-2">
          <Link
            href="/"
            onClick={onClose}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-black px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-zinc-800 active:scale-98"
          >
            <Plus className="h-4 w-4" />
            <span>Mulai Chat dengan Dokumen Baru</span>
          </Link>
        </div>

        {/* Search Bar */}
        <div className="px-3.5 py-1.5">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
            <input
              type="search"
              placeholder="Cari riwayat percakapan…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="h-8.5 w-full rounded-xl border border-[#e4e7ec] bg-zinc-50/60 pl-8.5 pr-3 text-xs text-zinc-800 placeholder:text-zinc-400 focus:border-black focus:bg-white focus:outline-none focus:ring-1 focus:ring-black"
            />
          </div>
        </div>

        {/* List Content */}
        <div className="min-h-0 flex-1 overflow-y-auto px-3 py-2 space-y-4">
          {loading && (
            <div className="flex flex-col items-center justify-center py-12 text-zinc-400">
              <div className="h-5 w-5 animate-spin rounded-full border-2 border-black border-t-transparent mb-2" />
              <span className="text-xs">Memuat riwayat chat…</span>
            </div>
          )}

          {!loading && sessions.length === 0 && (
            <div className="flex flex-col items-center justify-center px-4 py-16 text-center text-zinc-400">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#f5a623]/15 text-[#f5a623] mb-3">
                <Sparkles className="h-5 w-5" />
              </div>
              <p className="font-semibold text-xs text-zinc-800">Belum ada riwayat chat</p>
              <p className="mt-1 text-[11px] text-zinc-400 leading-relaxed">
                Pilih atau unggah dokumen PDF di beranda untuk memulai tanya jawab.
              </p>
              <Link
                href="/"
                onClick={onClose}
                className="mt-4 inline-flex items-center rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-700 shadow-2xs hover:bg-zinc-50"
              >
                Buka Daftar Dokumen
              </Link>
            </div>
          )}

          {!loading && sessions.length > 0 && groups.length === 0 && (
            <div className="py-8 text-center text-xs text-zinc-400">
              Tidak ada percakapan yang cocok dengan kata kunci &ldquo;{query}&rdquo;.
            </div>
          )}

          {!loading &&
            groups.map((group) => (
              <div key={group.label} className="space-y-1">
                <p className="px-2 text-[10px] font-bold tracking-wider text-zinc-400 uppercase">
                  {group.label}
                </p>
                <div className="space-y-1">
                  {group.items.map((session) => {
                    const docName = docNames[session.document_id] || "Dokumen PDF";
                    return (
                      <button
                        key={session.id}
                        type="button"
                        onClick={() => {
                          onClose();
                          router.push(`/documents/${session.document_id}?session=${session.id}`);
                        }}
                        className="group flex w-full flex-col items-start gap-1 rounded-xl p-2.5 text-left transition-colors hover:bg-zinc-100/80 active:bg-zinc-200/70"
                      >
                        <div className="flex w-full items-center justify-between gap-2">
                          <span className="truncate text-xs font-semibold text-zinc-900 group-hover:text-black">
                            {session.title || "Percakapan baru"}
                          </span>
                          <span className="shrink-0 text-[10px] text-zinc-400">
                            {formatShortTime(session.created_at)}
                          </span>
                        </div>
                        <div className="flex w-full items-center gap-1.5 text-[11px] text-zinc-500">
                          <FileText className="h-3 w-3 shrink-0 text-red-500" />
                          <span className="truncate">{docName}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
        </div>

        {/* Footer info */}
        <div className="border-t border-[#eaecf0] bg-zinc-50/50 p-3 text-center">
          <p className="text-[10px] text-zinc-400">
            Tersimpan aman di Knowly AI
          </p>
        </div>
      </aside>
    </>
  );
}

function formatShortTime(iso: string): string {
  try {
    const date = new Date(iso);
    return date.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
  } catch {
    return "";
  }
}
