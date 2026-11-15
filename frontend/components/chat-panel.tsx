"use client";

import {
  ArrowUp,
  Bot,
  ChevronDown,
  ChevronRight,
  Mic,
  MicOff,
  MoreHorizontal,
  Paperclip,
  Plus,
  Sparkles,
  Volume2,
  VolumeX,
  Wand2,
  X,
  Zap,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { MessageView } from "@/components/message-view";
import { DriveUploadModal } from "@/components/modals/drive-upload-modal";
import { OtherUploadModal } from "@/components/modals/other-upload-modal";
import { api, ApiError } from "@/lib/api";
import type { ChatMessage, ChatSession, Citation } from "@/lib/schemas";

import { ACCEPT_FILE_TYPES, validateUploadFile } from "@/lib/upload-validation";
import { useLanguage } from "@/hooks/use-language";

function GoogleDriveIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m14 3.5 6 10.4h-5.2L9.2 3.5H14z" />
      <path d="M4 19.5h16l-3-5.2H4l3 5.2z" />
      <path d="M1.5 14.3 7.5 3.9l3 5.2-6 10.4-3-5.2z" />
    </svg>
  );
}

const STARTERS = [
  "Apa ringkasan dokumen ini?",
  "Sebutkan poin-poin utama beserta halamannya.",
  "Jelaskan istilah penting dalam dokumen ini.",
];

const AGENTS = [
  { id: "gpt-6-luna", name: "Knowly-4.3 Q-Jel", shortName: "Q-Jel", icon: Zap, color: "text-amber-500", desc: "Flagship serba bisa & cepat" },
  { id: "gpt-5.6", name: "Knowly-3.1 GP", shortName: "GP", icon: Sparkles, color: "text-blue-500", desc: "Penalaran analitis mendalam" },
  { id: "claude-3.5", name: "Knowly 2.5", shortName: "Knowly 2.5", icon: Bot, color: "text-emerald-500", desc: "Sintesis konteks & teks panjang" },
  { id: "local-minilm", name: "Knowly MiniLM", shortName: "MiniLM", icon: Zap, color: "text-purple-500", desc: "Model lokal berkecepatan tinggi" },
];

const errorText = (err: unknown) => (err instanceof ApiError ? err.message : "Terjadi kesalahan. Coba lagi.");

export function ChatPanel({
  documentId,
  ready,
  active,
  onOpenCitation,
  activeSessionId,
  onSessionChange,
  incomingPrompt,
  onPromptConsumed,
  onDocumentUploaded,
}: {
  documentId: string;
  ready: boolean;
  active: { messageId: string; sourceId: string } | null;
  onOpenCitation: (message: ChatMessage, citation: Citation) => void;
  activeSessionId?: string | null;
  onSessionChange?: (sessionId: string, sessions: ChatSession[]) => void;
  incomingPrompt?: string | null;
  onPromptConsumed?: () => void;
  onDocumentUploaded?: () => void;
}) {
  const { lang, t } = useLanguage();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [pendingQuestion, setPendingQuestion] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [selectedAgent, setSelectedAgent] = useState(AGENTS[0]!);
  const [showAgentMenu, setShowAgentMenu] = useState(false);
  const [showPlusMenu, setShowPlusMenu] = useState(false);
  const [showDriveModal, setShowDriveModal] = useState(false);
  const [showOtherModal, setShowOtherModal] = useState(false);
  const [uploadBanner, setUploadBanner] = useState<string | null>(null);
  const [attachedFile, setAttachedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const recognitionRef = useRef<any>(null);

  const toggleVoiceInput = () => {
    if (typeof window === "undefined") return;
    const SpeechRecognition =
      (window as unknown as { SpeechRecognition?: any }).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: any }).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Browser Anda belum mendukung input suara Web Speech API. Coba gunakan Google Chrome.");
      return;
    }

    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang = lang === "en" ? "en-US" : "id-ID";

      recognition.onstart = () => {
        setIsListening(true);
      };

      recognition.onresult = (event: any) => {
        const transcript = Array.from(event.results)
          .map((result: any) => result[0].transcript)
          .join("");
        setInput(transcript);
      };

      recognition.onerror = () => {
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      setIsListening(false);
    }
  };

  const toggleTextToSpeech = () => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      alert("Browser Anda belum mendukung fitur text-to-speech.");
      return;
    }

    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }

    const lastAssistantMsg = [...messages].reverse().find((m) => m.role === "assistant");
    const textToSpeak = lastAssistantMsg?.content || input || "Knowly AI siap membantu riset dokumen Anda.";

    const cleanText = textToSpeak.replace(/\[\^?\d+\]/g, "").replace(/[*_#`]/g, "");
    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.lang = lang === "en" ? "en-US" : "id-ID";

    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    window.speechSynthesis.speak(utterance);
    setIsSpeaking(true);
  };
  const [isDragging, setIsDragging] = useState(false);

  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadMessages = useCallback(async (id: string, signal?: AbortSignal) => {
    setMessages(await api.listMessages(id, signal));
  }, []);

  function removeAttachedFile() {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setAttachedFile(null);
    setPreviewUrl(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function processFileAttachment(rawFile: File) {
    let file = rawFile;
    // Normalize screenshot / nameless pasted files
    if (!file.name || file.name === "image.png" || file.name === "blob") {
      const ext = file.type && file.type.includes("/") ? file.type.split("/")[1] : "png";
      const cleanExt = (ext === "jpeg" ? "jpg" : ext || "png").toLowerCase();
      const timestamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
      const newName = `pasted_image_${timestamp}.${cleanExt}`;
      try {
        file = new File([rawFile], newName, { type: rawFile.type || `image/${cleanExt}` });
      } catch {
        file = rawFile;
      }
    }

    const valErr = validateUploadFile(file);
    if (valErr) {
      setError(valErr);
      return;
    }
    setError(null);

    const isImg =
      file.type.startsWith("image/") ||
      /\.(png|jpe?g|webp|gif|bmp|svg)$/i.test(file.name);

    if (previewUrl) URL.revokeObjectURL(previewUrl);

    if (isImg) {
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
    } else {
      setPreviewUrl(null);
    }
    setAttachedFile(file);
  }

  function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    processFileAttachment(file);
  }

  function handlePaste(e: React.ClipboardEvent | ClipboardEvent) {
    const items = e.clipboardData?.items;
    let fileToAttach: File | null = null;

    if (items) {
      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        if (item && item.kind === "file") {
          const file = item.getAsFile();
          if (file) {
            fileToAttach = file;
            break;
          }
        }
      }
    }

    if (!fileToAttach && e.clipboardData?.files && e.clipboardData.files.length > 0) {
      const f = e.clipboardData.files[0];
      if (f) fileToAttach = f;
    }

    if (fileToAttach) {
      e.preventDefault();
      processFileAttachment(fileToAttach);
      textareaRef.current?.focus();
    }
  }

  function handleDragOver(e: React.DragEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragging) setIsDragging(true);
  }

  function handleDragLeave(e: React.DragEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (e.currentTarget.contains(e.relatedTarget as Node)) return;
    setIsDragging(false);
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processFileAttachment(file);
    }
  }

  // Global paste handler: users can press Ctrl+V anywhere on the page to attach an image/file!
  useEffect(() => {
    function onGlobalPaste(e: ClipboardEvent) {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        target !== textareaRef.current &&
        (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)
      ) {
        return;
      }
      handlePaste(e);
    }

    window.addEventListener("paste", onGlobalPaste);
    return () => window.removeEventListener("paste", onGlobalPaste);
  }, [previewUrl]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  // Sync session messages when activeSessionId changes
  useEffect(() => {
    if (!activeSessionId) {
      setMessages([]);
      setLoadingHistory(false);
      return;
    }
    const controller = new AbortController();
    setLoadingHistory(true);
    loadMessages(activeSessionId, controller.signal)
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setError(errorText(err));
      })
      .finally(() => setLoadingHistory(false));
    return () => controller.abort();
  }, [activeSessionId, loadMessages]);

  // Handle incoming quick prompts (Explain, Summarise, Rewrite)
  useEffect(() => {
    if (incomingPrompt && ready && !sending) {
      void ask(incomingPrompt);
      onPromptConsumed?.();
    }
  }, [incomingPrompt, ready, sending]);

  // Auto scroll messages to bottom strictly inside the messages container only,
  // NEVER scrolling the window or outer page down to the footer/ASCII logo.
  useEffect(() => {
    const el = messagesContainerRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [messages, pendingQuestion]);

  async function handleSubmit(e?: React.FormEvent) {
    if (e) e.preventDefault();
    if (!attachedFile && !input.trim()) return;

    if (attachedFile) {
      setSending(true);
      setError(null);
      const fileToUpload = attachedFile;
      const questionText =
        input.trim() ||
        (lang === "en"
          ? `Please explain and analyze this ${fileToUpload.type.startsWith("image/") ? "image" : "document"} "${fileToUpload.name}".`
          : `Tolong jelaskan dan analisis berkas ${fileToUpload.type.startsWith("image/") ? "gambar" : "dokumen"} "${fileToUpload.name}".`);
      setUploadBanner(
        lang === "en" ? `Uploading "${fileToUpload.name}"…` : `Mengunggah "${fileToUpload.name}"…`
      );
      try {
        await api.uploadDocument(fileToUpload);
        setUploadBanner(
          lang === "en"
            ? `"${fileToUpload.name}" uploaded successfully!`
            : `"${fileToUpload.name}" berhasil diunggah!`
        );
        onDocumentUploaded?.();
        removeAttachedFile();
        void ask(questionText);
        setTimeout(() => setUploadBanner(null), 4000);
      } catch (err) {
        setError(
          err instanceof ApiError
            ? err.message
            : lang === "en"
            ? "Failed to upload file."
            : "Gagal mengunggah file."
        );
        setSending(false);
      }
      return;
    }

    if (!ready) {
      setError(
        lang === "en"
          ? "Please wait for the document to be ready or paste/attach a file first."
          : "Menunggu dokumen siap atau tempel/lampirkan berkas terlebih dahulu."
      );
      return;
    }

    void ask(input);
  }

  async function ask(text: string) {
    if (!text.trim() || sending) return;
    setError(null);
    setInput("");
    setPendingQuestion(text);
    setSending(true);

    let currentSessionId = activeSessionId;

    try {
      if (!currentSessionId) {
        const created = await api.createSession(documentId);
        window.dispatchEvent(new CustomEvent("knowly:sessions-updated"));
        currentSessionId = created.id;
        const allSessions = await api.listSessions(documentId);
        onSessionChange?.(created.id, allSessions);
      }

      const pair = await api.sendMessage(currentSessionId, text, selectedAgent.id, lang);
      setMessages((prev) => [...prev, pair.user_message, pair.assistant_message]);
      const updated = await api.listSessions(documentId);
      onSessionChange?.(currentSessionId, updated);
    } catch (err) {
      setError(errorText(err));
      setInput(text);
    } finally {
      setPendingQuestion(null);
      setSending(false);
    }
  }

  const empty = !loadingHistory && messages.length === 0 && !pendingQuestion;

  return (
    <div
      onDragOver={handleDragOver}
      onDragEnter={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className="relative flex h-full min-h-0 flex-col bg-white"
    >
      {/* Full-panel Drag Overlay */}
      {isDragging && (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-white/95 backdrop-blur-xs border-2 border-dashed border-amber-500 rounded-lg p-6 text-center animate-in fade-in duration-150 pointer-events-none">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100 text-amber-600 mb-3 shadow-sm">
            <Paperclip className="h-7 w-7 animate-bounce" />
          </div>
          <h4 className="text-sm sm:text-base font-bold text-zinc-900 mb-1">
            {lang === "en" ? "Drop photo or document to attach" : "Lepaskan foto atau dokumen untuk melampirkan"}
          </h4>
          <p className="text-xs text-zinc-500 max-w-xs">
            {lang === "en"
              ? "PDF, DOCX, Images (PNG, JPG, WebP), TXT, Markdown, CSV, JSON"
              : "PDF, DOCX, Gambar (PNG, JPG, WebP), TXT, Markdown, CSV, JSON"}
          </p>
        </div>
      )}

      {/* Hidden File Input for "Upload file" option */}
      <input
        ref={fileInputRef}
        type="file"
        accept={ACCEPT_FILE_TYPES}
        className="hidden"
        onChange={handleFileUpload}
      />

      {/* Messages Thread Container */}
      <div
        ref={messagesContainerRef}
        className="min-h-0 flex-1 space-y-5 overflow-y-auto p-4 sm:p-5"
        aria-live="polite"
        aria-busy={sending}
      >
        {loadingHistory && (
          <div className="flex items-center justify-center py-12 text-zinc-400">
            <div className="h-5 w-5 animate-spin rounded-full border-2 border-zinc-400 border-t-transparent mr-2" />
            <p className="text-xs">Memuat percakapan…</p>
          </div>
        )}

        {empty && (
          <div className="mx-auto max-w-sm pt-8 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#f5a623]/15 text-[#f5a623] shadow-xs">
              <Sparkles className="h-6 w-6" />
            </div>
            <p className="font-bold text-sm text-zinc-900">
              {ready ? t("chat.empty_title") : (lang === "en" ? "Document is processing" : "Dokumen belum siap")}
            </p>
            <p className="mt-1 text-xs text-zinc-500 leading-relaxed">
              {ready
                ? (lang === "en"
                    ? `Powered by ${selectedAgent.name} with verified page citations and >99% factual grounding.`
                    : `Didukung oleh ${selectedAgent.name} berbasis kutipan halaman asli yang dapat diverifikasi.`)
                : (lang === "en"
                    ? "Chat activates once document status changes to Ready."
                    : "Chat aktif setelah status dokumen berubah menjadi Siap.")}
            </p>

            {ready && (
              <div className="mt-6 space-y-2">
                <span className="text-[10px] font-bold tracking-wider text-zinc-400 uppercase">
                  {t("chat.suggested")}
                </span>
                {(lang === "en"
                  ? [
                      "What is the summary of this document?",
                      "List key findings along with their page citations.",
                      "Explain key terms and formulas in this document.",
                    ]
                  : STARTERS
                ).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => void ask(s)}
                    className="block w-full rounded-xl border border-[#e4e7ec] bg-[#f8f9fb] px-3.5 py-2.5 text-left text-xs font-medium text-zinc-700 transition-all hover:border-zinc-300 hover:bg-white hover:shadow-xs active:scale-[0.99]"
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {messages.map((m) => (
          <MessageView
            key={m.id}
            message={m}
            activeSourceId={active?.messageId === m.id ? active.sourceId : null}
            onOpenCitation={onOpenCitation}
          />
        ))}

        {pendingQuestion && (
          <>
            <div className="flex flex-col items-end gap-1">
              <p className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-br-sm bg-black px-4 py-2.5 text-sm text-white shadow-sm">
                {pendingQuestion}
              </p>
            </div>
            <div className="flex items-start gap-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#f5a623] text-black shadow-sm">
                <Wand2 className="h-4 w-4 animate-pulse" />
              </div>
              <div className="rounded-2xl rounded-tl-sm border border-[#e4e7ec] bg-white px-4 py-3 shadow-xs">
                <p role="status" className="flex items-center gap-2 text-xs text-zinc-500">
                  <span className="flex gap-1" aria-hidden>
                    <span className="thinking-dot h-1.5 w-1.5 rounded-full bg-[#f5a623]" />
                    <span className="thinking-dot h-1.5 w-1.5 rounded-full bg-[#f5a623]" />
                    <span className="thinking-dot h-1.5 w-1.5 rounded-full bg-[#f5a623]" />
                  </span>
                  {lang === "en"
                    ? `${selectedAgent.shortName} is reading document & formulating answer…`
                    : `${selectedAgent.shortName} sedang membaca dokumen & menyusun jawaban…`}
                </p>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Bottom Pill Input Bar */}
      <div className="border-t border-[#eaecf0] bg-white p-3 sm:p-4">
        {uploadBanner && (
          <div className="mb-2.5 flex items-center justify-between rounded-xl bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-900 border border-amber-200 animate-in fade-in">
            <span>{uploadBanner}</span>
            <button
              type="button"
              onClick={() => setUploadBanner(null)}
              className="text-amber-700 hover:text-black text-xs font-bold ml-2"
            >
              Tutup
            </button>
          </div>
        )}

        {error && (
          <p role="alert" className="mb-2.5 rounded-lg bg-red-50 px-3 py-1.5 text-xs font-medium text-red-600">
            {error}
          </p>
        )}

        {/* Gambar 4: Floating Attachment Preview (Thumbnail for Images / Documents) */}
        {attachedFile && (
          <div className="mb-2.5 flex items-start gap-3 animate-in fade-in slide-in-from-bottom-2">
            <div className="relative group overflow-hidden rounded-2xl border border-zinc-200/90 bg-white p-1.5 shadow-md">
              {previewUrl ? (
                <div className="relative h-20 w-20 sm:h-24 sm:w-24 overflow-hidden rounded-xl bg-zinc-100">
                  <img
                    src={previewUrl}
                    alt={attachedFile.name}
                    className="h-full w-full object-cover"
                  />
                </div>
              ) : (
                <div className="flex h-16 w-20 sm:h-20 sm:w-24 flex-col items-center justify-center rounded-xl bg-zinc-100 p-2 text-center">
                  <Paperclip className="h-5 w-5 text-zinc-600 mb-1" />
                  <span className="text-[10px] font-bold text-zinc-700 truncate max-w-full">
                    {attachedFile.name}
                  </span>
                </div>
              )}

              {/* Close Button on Thumbnail */}
              <button
                type="button"
                onClick={removeAttachedFile}
                title="Hapus lampiran"
                className="absolute top-1 right-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/80 text-white hover:bg-black transition-transform active:scale-90 shadow-sm"
              >
                <X className="h-3 w-3" />
              </button>
            </div>

            <div className="flex flex-col justify-center py-1">
              <span className="text-xs font-bold text-zinc-900 truncate max-w-[200px] sm:max-w-xs">
                {attachedFile.name}
              </span>
              <span className="text-[11px] text-zinc-500">
                {(attachedFile.size / 1024).toFixed(1)} KB • Siap dianalisis
              </span>
            </div>
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          onPaste={handlePaste}
          className="relative flex items-center gap-2"
        >
          {/* Plus Action Button ('+' icon replacing orange star) */}
          <div className="relative shrink-0">
            <button
              type="button"
              title="Unggah berkas & opsi lainnya"
              onClick={() => setShowPlusMenu((prev) => !prev)}
              className="flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-full bg-[#1c1c1e] text-white shadow-sm transition-transform hover:bg-black active:scale-95"
            >
              <Plus className={`h-4 w-4 sm:h-5 sm:w-5 transition-transform duration-200 ${showPlusMenu ? "rotate-45" : ""}`} />
            </button>

            {/* Popup Menu matching Gambar 2 */}
            {showPlusMenu && (
              <div className="absolute bottom-full left-0 mb-3 w-56 rounded-2xl bg-[#1e1f23] p-1.5 text-white shadow-2xl ring-1 ring-white/10 z-50 animate-in zoom-in-95">
                <button
                  type="button"
                  onClick={() => {
                    setShowPlusMenu(false);
                    fileInputRef.current?.click();
                  }}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-semibold text-zinc-200 hover:bg-white/10 hover:text-white transition-colors text-left"
                >
                  <Paperclip className="h-4 w-4 text-zinc-400" />
                  <span>Upload file</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowPlusMenu(false);
                    setShowDriveModal(true);
                  }}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-semibold text-zinc-200 hover:bg-white/10 hover:text-white transition-colors text-left"
                >
                  <GoogleDriveIcon className="h-4 w-4 text-zinc-400" />
                  <span>Tambahkan dari Drive</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowPlusMenu(false);
                    setShowOtherModal(true);
                  }}
                  className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-xs font-semibold text-zinc-200 hover:bg-white/10 hover:text-white transition-colors text-left"
                >
                  <div className="flex items-center gap-3">
                    <MoreHorizontal className="h-4 w-4 text-zinc-400" />
                    <span>Upload lainnya</span>
                  </div>
                  <ChevronRight className="h-3.5 w-3.5 text-zinc-500" />
                </button>
              </div>
            )}
          </div>

          {/* Pill Container */}
          <div
            onDragOver={handleDragOver}
            onDragEnter={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={`relative flex min-h-[42px] sm:min-h-[44px] flex-1 items-center gap-1 sm:gap-2 rounded-full border transition-all ${
              isDragging
                ? "border-amber-500 bg-amber-50/70 ring-2 ring-amber-500/30"
                : "border-[#d0d5dd] bg-white focus-within:border-black focus-within:ring-1 focus-within:ring-black"
            } pl-3 sm:pl-4 pr-1 sm:pr-1.5 shadow-xs`}
          >
            {isDragging ? (
              <div className="flex flex-1 items-center gap-2 py-2 text-xs font-semibold text-amber-800 animate-pulse pointer-events-none">
                <Paperclip className="h-4 w-4 shrink-0 text-amber-600" />
                <span>
                  {lang === "en"
                    ? "Drop photo or document here to attach…"
                    : "Lepaskan foto atau berkas di sini untuk melampirkan…"}
                </span>
              </div>
            ) : (
              <textarea
                ref={textareaRef}
                rows={1}
                maxLength={2000}
                value={input}
                disabled={sending}
                placeholder={
                  attachedFile
                    ? lang === "en"
                      ? "Ask about this file…"
                      : "Tanyakan tentang berkas ini…"
                    : "Ask Any Question"
                }
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    void handleSubmit();
                  }
                }}
                onPaste={handlePaste}
                className="flex-1 resize-none bg-transparent py-2 text-xs sm:text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none disabled:opacity-50 min-w-0"
              />
            )}

            {/* Agent Selector Button (di samping kiri ikon panah) */}
            <div className="relative shrink-0">
              <button
                type="button"
                onClick={() => setShowAgentMenu((prev) => !prev)}
                title={`Pilih Agent AI (Aktif: ${selectedAgent.name})`}
                className="flex items-center gap-1 rounded-full border border-zinc-200 bg-zinc-50/90 py-1 pl-2 pr-1.5 sm:pl-2.5 sm:pr-2 text-[10.5px] sm:text-[11px] font-semibold text-zinc-700 transition-all hover:bg-zinc-100 hover:border-zinc-300 active:scale-95 shadow-2xs"
              >
                <selectedAgent.icon className={`h-3 w-3 ${selectedAgent.color}`} />
                <span className="hidden sm:inline max-w-[80px] truncate">{selectedAgent.shortName}</span>
                <ChevronDown className={`h-2.5 w-2.5 sm:h-3 sm:w-3 text-zinc-400 transition-transform ${showAgentMenu ? "rotate-180" : ""}`} />
              </button>

              {/* Agent Menu Popover */}
              {showAgentMenu && (
                <div className="absolute bottom-full right-0 mb-2 w-56 rounded-2xl border border-zinc-200 bg-white p-1.5 shadow-xl animate-in zoom-in-95 z-50">
                  <div className="px-2.5 py-1 text-[10px] font-bold text-zinc-400 uppercase tracking-wider">
                    Pilih Agent AI
                  </div>
                  {AGENTS.map((agent) => {
                    const Icon = agent.icon;
                    const isSelected = selectedAgent.id === agent.id;
                    return (
                      <button
                        key={agent.id}
                        type="button"
                        onClick={() => {
                          setSelectedAgent(agent);
                          setShowAgentMenu(false);
                        }}
                        className={`flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs transition-colors ${
                          isSelected ? "bg-amber-50 text-amber-900 font-semibold" : "hover:bg-zinc-50 text-zinc-700"
                        }`}
                      >
                        <div className={`flex h-6 w-6 items-center justify-center rounded-lg ${isSelected ? "bg-amber-100" : "bg-zinc-100"}`}>
                          <Icon className={`h-3.5 w-3.5 ${agent.color}`} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="truncate font-semibold">{agent.name}</div>
                          <div className="text-[10px] text-zinc-400 truncate">{agent.desc}</div>
                        </div>
                        {isSelected && <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Voice Input (Speech to Text) Button */}
            <button
              type="button"
              onClick={toggleVoiceInput}
              title={isListening ? "Hentikan mendengarkan suara" : "Bicara (Voice Input)"}
              aria-label="Input suara"
              className={`flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-full transition-all active:scale-95 ${
                isListening
                  ? "bg-red-500 text-white animate-pulse shadow-md ring-2 ring-red-300"
                  : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200 hover:text-black shadow-2xs"
              }`}
            >
              {isListening ? <MicOff className="h-3.5 w-3.5 sm:h-4 sm:w-4" /> : <Mic className="h-3.5 w-3.5 sm:h-4 sm:w-4" />}
            </button>

            {/* Text-to-Speech (Audio Voice Output) Button */}
            <button
              type="button"
              onClick={toggleTextToSpeech}
              title={isSpeaking ? "Hentikan pembacaan suara AI" : "Dengarkan Jawaban AI (Text-to-Speech)"}
              aria-label="Dengarkan suara AI"
              className={`flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-full transition-all active:scale-95 ${
                isSpeaking
                  ? "bg-amber-500 text-white animate-pulse shadow-md ring-2 ring-amber-300"
                  : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200 hover:text-black shadow-2xs"
              }`}
            >
              {isSpeaking ? <VolumeX className="h-3.5 w-3.5 sm:h-4 sm:w-4" /> : <Volume2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />}
            </button>

            {/* Circular Send Button */}
            <button
              type="submit"
              disabled={(!ready && !attachedFile) || sending || (input.trim() === "" && !attachedFile)}
              aria-label="Kirim pertanyaan"
              className={`flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-full transition-all ${
                (input.trim() !== "" || attachedFile) && (ready || attachedFile) && !sending
                  ? "bg-black text-white hover:bg-zinc-800 active:scale-95 cursor-pointer shadow-xs"
                  : "bg-zinc-100 text-zinc-400 cursor-not-allowed"
              }`}
            >
              <ArrowUp className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </button>
          </div>
        </form>
      </div>

      {/* Google Drive Upload Modal */}
      <DriveUploadModal
        isOpen={showDriveModal}
        onClose={() => setShowDriveModal(false)}
        onUploaded={() => {
          setUploadBanner("Dokumen dari Google Drive berhasil diimpor!");
          onDocumentUploaded?.();
          setTimeout(() => setUploadBanner(null), 4500);
        }}
      />

      {/* Other Upload Modal (Public URL) */}
      <OtherUploadModal
        isOpen={showOtherModal}
        onClose={() => setShowOtherModal(false)}
        onUploaded={() => {
          setUploadBanner("Dokumen dari URL publik berhasil diimpor!");
          onDocumentUploaded?.();
          setTimeout(() => setUploadBanner(null), 4500);
        }}
      />
    </div>
  );
}
