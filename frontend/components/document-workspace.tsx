"use client";

import { ChevronDown, ExternalLink, FileText, PanelLeftClose, PanelLeftOpen, Sparkles } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ChatPanel } from "@/components/chat-panel";
import { ConversationSidebar } from "@/components/conversation-sidebar";
import { DocumentViewer } from "@/components/document-viewer";
import { api } from "@/lib/api";
import type { ChatMessage, ChatSession, Citation, DocumentItem } from "@/lib/schemas";

export function DocumentWorkspace({
  doc,
  allDocs = [],
  onSelectDoc,
  onDocumentUploaded,
  className = "",
}: {
  doc: DocumentItem;
  allDocs?: DocumentItem[];
  onSelectDoc?: (doc: DocumentItem) => void;
  onDocumentUploaded?: () => void;
  className?: string;
}) {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [activePage, setActivePage] = useState<number | null>(null);
  const [activeSource, setActiveSource] = useState<{ messageId: string; sourceId: string } | null>(null);
  const [incomingPrompt, setIncomingPrompt] = useState<string | null>(null);
  const [mobileTab, setMobileTab] = useState<"chat" | "pdf">("pdf");
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(true);

  // Load sessions for this document
  useEffect(() => {
    if (!doc.id) return;
    const controller = new AbortController();
    api
      .listSessions(doc.id, controller.signal)
      .then((list) => {
        setSessions(list);
        if (list.length > 0 && list[0]) {
          setActiveSessionId(list[0].id);
        } else {
          setActiveSessionId(null);
        }
      })
      .catch(() => {});

    return () => controller.abort();
  }, [doc.id]);

  const handleOpenCitation = (message: ChatMessage, citation: Citation) => {
    setActiveSource({ messageId: message.id, sourceId: citation.source_id });
    setActivePage(citation.page_number);
    // On mobile devices, automatically switch to PDF view to see cited page
    setMobileTab("pdf");
  };

  const handleNewSession = async () => {
    try {
      const created = await api.createSession(doc.id);
      window.dispatchEvent(new CustomEvent("knowly:sessions-updated"));
      setSessions((prev) => [created, ...prev]);
      setActiveSessionId(created.id);
    } catch {
      setActiveSessionId(null);
    }
  };

  return (
    <div className={`flex flex-col overflow-hidden bg-white ${className}`}>
      {/* Workspace Sub-header: Document Title & Switcher & Mobile View Tabs */}
      <div className="flex h-12 shrink-0 items-center justify-between border-b border-[#d8dce4] bg-[#eceff3] px-3 sm:px-4">
        <div className="flex items-center gap-2 min-w-0">
          {/* Sidebar Toggle Button */}
          <button
            type="button"
            onClick={() => setIsSidebarOpen((prev) => !prev)}
            title={isSidebarOpen ? "Sembunyikan sidebar percakapan" : "Tampilkan sidebar percakapan"}
            aria-label="Toggle sidebar riwayat"
            className="hidden md:flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#d8dce4] bg-white text-zinc-700 hover:bg-zinc-100 hover:text-black transition-colors shadow-2xs"
          >
            {isSidebarOpen ? <PanelLeftClose className="h-4 w-4" /> : <PanelLeftOpen className="h-4 w-4" />}
          </button>

          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white text-red-600 border border-[#d8dce4] shadow-2xs">
            <FileText className="h-4 w-4" />
          </div>
          <span className="hidden sm:inline text-xs font-semibold text-zinc-600">Ruang Kerja:</span>
          {allDocs.length > 1 && onSelectDoc ? (
            <div className="relative min-w-0">
              <select
                aria-label="Pilih dokumen aktif"
                value={doc.id}
                onChange={(e) => {
                  const target = allDocs.find((d) => d.id === e.target.value);
                  if (target) onSelectDoc(target);
                }}
                className="max-w-[140px] sm:max-w-[240px] truncate rounded-lg border border-[#d8dce4] bg-white py-1 pl-2.5 pr-6 text-xs font-bold text-zinc-900 shadow-2xs hover:border-zinc-400 focus:outline-none focus:ring-1 focus:ring-black cursor-pointer"
              >
                {allDocs.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.filename} ({d.page_count ?? 1} hlm)
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <span className="text-xs font-bold text-zinc-900 truncate max-w-[150px] sm:max-w-[280px]">
              {doc.filename}
            </span>
          )}
        </div>

        {/* Mobile View Toggle (Tanya AI vs Lihat PDF) */}
        <div className="flex lg:hidden items-center rounded-lg bg-zinc-200/80 p-0.5 text-xs font-semibold mx-1">
          <button
            type="button"
            onClick={() => setMobileTab("chat")}
            className={`rounded-md px-2.5 py-1 text-[11px] transition-all ${
              mobileTab === "chat" ? "bg-white text-zinc-950 shadow-2xs font-bold" : "text-zinc-600"
            }`}
          >
            Tanya AI
          </button>
          <button
            type="button"
            onClick={() => setMobileTab("pdf")}
            className={`rounded-md px-2.5 py-1 text-[11px] transition-all ${
              mobileTab === "pdf" ? "bg-white text-zinc-950 shadow-2xs font-bold" : "text-zinc-600"
            }`}
          >
            Lihat PDF
          </button>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <Link
            href={`/documents/${doc.id}`}
            title="Buka di halaman mandiri"
            className="flex items-center gap-1 rounded-lg border border-[#d8dce4] bg-white px-2 sm:px-2.5 py-1 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 hover:text-black transition-colors shadow-2xs"
          >
            <span className="hidden sm:inline">Layar Penuh</span>
            <ExternalLink className="h-3 w-3" />
          </Link>
        </div>
      </div>

      {/* Main 3-Column Split View: Conversations (Desktop only) | Chat Panel | PDF Viewer */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {/* Left Column: Conversations List (Togglable) */}
        {isSidebarOpen && (
          <div className="hidden md:flex h-full shrink-0 animate-in fade-in slide-in-from-left-2 duration-150">
            <ConversationSidebar
              sessions={sessions}
              activeSessionId={activeSessionId}
              onSelectSession={(sessionId) => setActiveSessionId(sessionId)}
              onNewSession={handleNewSession}
              onToggleSidebar={() => setIsSidebarOpen(false)}
              disabled={doc.status !== "ready"}
            />
          </div>
        )}

        {/* Center Column: Q&A Chat Thread */}
        <div
          className={`min-h-0 flex-1 flex-col border-r border-[#d8dce4] bg-white ${
            mobileTab === "chat" ? "flex" : "hidden lg:flex"
          }`}
        >
          <ChatPanel
            documentId={doc.id}
            ready={doc.status === "ready"}
            active={activeSource}
            onOpenCitation={handleOpenCitation}
            activeSessionId={activeSessionId}
            onSessionChange={(sessionId, updatedSessions) => {
              setActiveSessionId(sessionId);
              setSessions(updatedSessions);
            }}
            incomingPrompt={incomingPrompt}
            onPromptConsumed={() => setIncomingPrompt(null)}
            onDocumentUploaded={onDocumentUploaded}
          />
        </div>

        {/* Right Column: PDF Document Viewer */}
        <aside
          aria-label="Penampil Dokumen"
          className={`shrink-0 min-h-0 flex-col w-full lg:w-[480px] xl:w-[560px] 2xl:w-[620px] ${
            mobileTab === "pdf" ? "flex" : "hidden lg:flex"
          }`}
        >
          <DocumentViewer
            doc={doc}
            activePage={activePage}
            onQuickPrompt={(prompt) => {
              setIncomingPrompt(prompt);
              setMobileTab("chat");
            }}
          />
        </aside>
      </div>
    </div>
  );
}
