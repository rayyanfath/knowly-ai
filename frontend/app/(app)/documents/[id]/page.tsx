"use client";

import { ArrowLeft, ExternalLink, FileText } from "lucide-react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ChatPanel } from "@/components/chat-panel";
import { ConversationSidebar } from "@/components/conversation-sidebar";
import { DocumentViewer } from "@/components/document-viewer";
import { useDocument } from "@/hooks/use-documents";
import { api } from "@/lib/api";
import type { ChatMessage, ChatSession, Citation } from "@/lib/schemas";

export default function DocumentPage() {
  const { id } = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const sessionQuery = searchParams.get("session");
  const { doc, error } = useDocument(id);

  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [activePage, setActivePage] = useState<number | null>(null);
  const [activeSource, setActiveSource] = useState<{ messageId: string; sourceId: string } | null>(null);
  const [incomingPrompt, setIncomingPrompt] = useState<string | null>(null);
  const [mobileTab, setMobileTab] = useState<"chat" | "pdf">("pdf");

  // Load existing sessions for this document
  useEffect(() => {
    if (!id) return;
    const controller = new AbortController();
    api
      .listSessions(id, controller.signal)
      .then((list) => {
        setSessions(list);
        if (sessionQuery && list.some((s) => s.id === sessionQuery)) {
          setActiveSessionId(sessionQuery);
        } else if (list.length > 0 && list[0]) {
          setActiveSessionId(list[0].id);
        }
      })
      .catch(() => {});

    return () => controller.abort();
  }, [id, sessionQuery]);

  if (error) {
    return (
      <div className="flex h-full flex-col items-center justify-center p-8 text-center">
        <div className="max-w-md rounded-2xl border border-red-200 bg-red-50 p-6 shadow-sm">
          <p role="alert" className="font-semibold text-red-900">{error}</p>
          <Link
            href="/"
            className="mt-4 inline-flex items-center rounded-lg bg-black px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-zinc-800"
          >
            Kembali ke daftar dokumen
          </Link>
        </div>
      </div>
    );
  }

  if (!doc) {
    return (
      <div role="status" className="flex h-full flex-col items-center justify-center gap-3 text-zinc-400">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-black border-t-transparent" />
        <span className="text-xs font-medium">Memuat ruang kerja dokumen…</span>
      </div>
    );
  }

  const handleOpenCitation = (message: ChatMessage, citation: Citation) => {
    setActiveSource({ messageId: message.id, sourceId: citation.source_id });
    setActivePage(citation.page_number);
    setMobileTab("pdf");
  };

  const handleNewSession = async () => {
    try {
      const created = await api.createSession(doc.id);
      setSessions((prev) => [created, ...prev]);
      setActiveSessionId(created.id);
    } catch {
      setActiveSessionId(null);
    }
  };

  return (
    <div className="flex h-full w-full flex-col overflow-hidden bg-white select-none">
      {/* Mobile & Tablet Header Bar */}
      <div className="flex h-12 shrink-0 items-center justify-between border-b border-[#d8dce4] bg-[#eceff3] px-3 sm:px-4">
        <div className="flex items-center gap-2 min-w-0">
          <Link
            href="/"
            title="Kembali ke Beranda"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white text-zinc-700 border border-[#d8dce4] shadow-2xs hover:bg-zinc-50"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="flex items-center gap-1.5 min-w-0">
            <FileText className="h-4 w-4 text-red-600 shrink-0" />
            <span className="text-xs font-bold text-zinc-900 truncate max-w-[140px] sm:max-w-[280px]">
              {doc.filename}
            </span>
          </div>
        </div>

        {/* Mobile View Toggle */}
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

        <div className="text-[11px] text-zinc-500 font-medium shrink-0">
          {doc.page_count ? `${doc.page_count} Halaman` : "PDF"}
        </div>
      </div>

      {/* Main 3-Column Split View: Conversations | Chat Panel | PDF Viewer */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {/* Left Column: Conversations List (hidden on small/medium screens) */}
        <div className="hidden xl:flex h-full shrink-0">
          <ConversationSidebar
            sessions={sessions}
            activeSessionId={activeSessionId}
            onSelectSession={(sessionId) => setActiveSessionId(sessionId)}
            onNewSession={handleNewSession}
            disabled={doc.status !== "ready"}
          />
        </div>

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
