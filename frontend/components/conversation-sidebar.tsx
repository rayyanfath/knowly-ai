"use client";

import { MessageSquare, MoreHorizontal, PanelLeftClose, Plus, Search, Trash2 } from "lucide-react";
import { useState } from "react";
import type { ChatSession } from "@/lib/schemas";

export function ConversationSidebar({
  sessions,
  activeSessionId,
  onSelectSession,
  onNewSession,
  onToggleSidebar,
  disabled,
}: {
  sessions: ChatSession[];
  activeSessionId: string | null;
  onSelectSession: (id: string) => void;
  onNewSession: () => void;
  onToggleSidebar?: () => void;
  disabled?: boolean;
}) {
  const [search, setSearch] = useState("");
  const [menuOpenId, setMenuOpenId] = useState<string | null>(null);

  const filtered = sessions.filter((s) =>
    s.title.toLowerCase().includes(search.trim().toLowerCase()),
  );

  // Group sessions by date
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const yesterday = today - 86400000;

  const todaySessions: ChatSession[] = [];
  const yesterdaySessions: ChatSession[] = [];
  const previousSessions: ChatSession[] = [];

  for (const s of filtered) {
    const time = s.created_at ? new Date(s.created_at).getTime() : 0;
    if (time >= today) {
      todaySessions.push(s);
    } else if (time >= yesterday) {
      yesterdaySessions.push(s);
    } else {
      previousSessions.push(s);
    }
  }

  // If none have timestamps (or all fall under today), fallback gracefully
  const showGroups = sessions.length > 0;

  return (
    <aside
      aria-label="Riwayat Percakapan"
      className="flex h-full w-80 shrink-0 flex-col border-r border-[#d8dce4] bg-[#eceff3] select-none"
    >
      {/* Header brand */}
      <div className="flex h-14 items-center justify-between border-b border-[#d8dce4] bg-[#eceff3] px-3.5">
        <div className="flex items-center gap-2">
          <span className="font-bold text-xs tracking-wider text-black uppercase">
            Knowly AI
          </span>
          <span className="flex h-5 items-center rounded-full bg-zinc-200/90 px-2 text-[10px] font-semibold text-zinc-700 border border-zinc-300/60">
            PDF Chat
          </span>
        </div>

        {onToggleSidebar && (
          <button
            type="button"
            onClick={onToggleSidebar}
            title="Sembunyikan riwayat percakapan"
            aria-label="Tutup sidebar riwayat percakapan"
            className="flex h-7 w-7 items-center justify-center rounded-lg border border-transparent hover:border-[#d8dce4] hover:bg-white text-zinc-500 hover:text-black transition active:scale-95 shadow-2xs"
          >
            <PanelLeftClose className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Search & New Conversation */}
      <div className="space-y-3 p-3.5 border-b border-[#d8dce4] bg-[#eceff3]">
        <div className="relative">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search for conversation"
            className="h-9 w-full rounded-full border border-[#d8dce4] bg-white pl-3.5 pr-8 text-xs text-zinc-800 placeholder:text-zinc-400 focus:border-black focus:outline-none focus:ring-1 focus:ring-black shadow-2xs"
          />
          <Search className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
        </div>

        <button
          type="button"
          onClick={onNewSession}
          disabled={disabled}
          className="flex h-9 w-full items-center justify-center gap-1.5 rounded-full bg-black text-xs font-semibold text-white shadow-sm transition-all hover:bg-zinc-800 active:scale-[0.99] disabled:opacity-50"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>New Conversation</span>
        </button>
      </div>

      {/* Grouped Conversations */}
      <div className="flex-1 space-y-4 overflow-y-auto p-3 text-xs">
        {todaySessions.length > 0 && (
          <div>
            <div className="px-2 py-1 font-bold text-[10px] tracking-wider text-zinc-400 uppercase">
              Today
            </div>
            <div className="space-y-0.5">
              {todaySessions.map((s) => (
                <SessionItem
                  key={s.id}
                  session={s}
                  active={s.id === activeSessionId}
                  onSelect={() => onSelectSession(s.id)}
                  menuOpen={menuOpenId === s.id}
                  onToggleMenu={() => setMenuOpenId(menuOpenId === s.id ? null : s.id)}
                />
              ))}
            </div>
          </div>
        )}

        {yesterdaySessions.length > 0 && (
          <div>
            <div className="px-2 py-1 font-bold text-[10px] tracking-wider text-zinc-400 uppercase">
              Yesterday
            </div>
            <div className="space-y-0.5">
              {yesterdaySessions.map((s) => (
                <SessionItem
                  key={s.id}
                  session={s}
                  active={s.id === activeSessionId}
                  onSelect={() => onSelectSession(s.id)}
                  menuOpen={menuOpenId === s.id}
                  onToggleMenu={() => setMenuOpenId(menuOpenId === s.id ? null : s.id)}
                />
              ))}
            </div>
          </div>
        )}

        {previousSessions.length > 0 && (
          <div>
            <div className="px-2 py-1 font-bold text-[10px] tracking-wider text-zinc-400 uppercase">
              Previous 7 Days
            </div>
            <div className="space-y-0.5">
              {previousSessions.map((s) => (
                <SessionItem
                  key={s.id}
                  session={s}
                  active={s.id === activeSessionId}
                  onSelect={() => onSelectSession(s.id)}
                  menuOpen={menuOpenId === s.id}
                  onToggleMenu={() => setMenuOpenId(menuOpenId === s.id ? null : s.id)}
                />
              ))}
            </div>
          </div>
        )}

        {/* Fallback if all sessions exist but didn't match time filters */}
        {showGroups &&
          todaySessions.length === 0 &&
          yesterdaySessions.length === 0 &&
          previousSessions.length === 0 && (
            <div>
              <div className="px-2 py-1 font-bold text-[10px] tracking-wider text-zinc-400 uppercase">
                Conversations
              </div>
              <div className="space-y-0.5">
                {filtered.map((s) => (
                  <SessionItem
                    key={s.id}
                    session={s}
                    active={s.id === activeSessionId}
                    onSelect={() => onSelectSession(s.id)}
                    menuOpen={menuOpenId === s.id}
                    onToggleMenu={() => setMenuOpenId(menuOpenId === s.id ? null : s.id)}
                  />
                ))}
              </div>
            </div>
          )}

        {sessions.length === 0 && (
          <div className="py-8 text-center text-zinc-400">
            <MessageSquare className="mx-auto mb-2 h-6 w-6 opacity-40" />
            <p className="font-medium text-[11px]">Belum ada riwayat percakapan</p>
            <p className="mt-0.5 text-[10px] text-zinc-400">
              Kirim pertanyaan untuk memulai sesi baru
            </p>
          </div>
        )}
      </div>
    </aside>
  );
}

function SessionItem({
  session,
  active,
  onSelect,
  menuOpen,
  onToggleMenu,
}: {
  session: ChatSession;
  active: boolean;
  onSelect: () => void;
  menuOpen: boolean;
  onToggleMenu: () => void;
}) {
  return (
    <div className="relative group">
      <button
        type="button"
        onClick={onSelect}
        className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left transition-all ${
          active
            ? "bg-white font-bold text-zinc-950 shadow-2xs border border-[#d8dce4]"
            : "text-zinc-700 hover:bg-white/70 hover:text-zinc-950"
        }`}
      >
        <span className="truncate pr-2">{session.title}</span>
        {active && (
          <span
            onClick={(e) => {
              e.stopPropagation();
              onToggleMenu();
            }}
            className="flex h-5 w-5 shrink-0 items-center justify-center rounded text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
          >
            <MoreHorizontal className="h-3.5 w-3.5" />
          </span>
        )}
      </button>

      {menuOpen && (
        <div className="absolute right-2 top-8 z-30 w-32 rounded-lg border border-zinc-200 bg-white p-1 shadow-lg">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleMenu();
            }}
            className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-xs text-zinc-600 hover:bg-zinc-50"
          >
            Tutup
          </button>
        </div>
      )}
    </div>
  );
}
