"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Mic,
  MicOff,
  PhoneCall,
  PhoneOff,
  Sparkles,
  Volume2,
  X,
} from "lucide-react";
import { useRealtimeVoice } from "@/hooks/use-realtime-voice";
import { VoiceOrb } from "@/components/voice/voice-orb";

interface VoiceAssistantModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function VoiceAssistantModal({ isOpen, onClose }: VoiceAssistantModalProps) {
  const {
    status,
    isMuted,
    micVolume,
    aiVolume,
    messages,
    liveUserText,
    liveAiText,
    errorMessage,
    startConversation,
    endConversation,
    toggleMute,
    clearError,
  } = useRealtimeVoice();

  const [showTranscript, setShowTranscript] = useState<boolean>(true);

  // Auto-start session on first open if in idle state
  useEffect(() => {
    if (isOpen && status === "idle") {
      startConversation();
    }
  }, [isOpen, status, startConversation]);

  const handleClose = useCallback(() => {
    endConversation();
    onClose();
  }, [endConversation, onClose]);

  // Handle escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;
      if (e.key === "Escape") {
        handleClose();
      } else if (e.code === "Space" && status !== "idle" && status !== "connecting") {
        // Spacebar toggles mute
        e.preventDefault();
        toggleMute();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, status, toggleMute, handleClose]);

  if (!isOpen) return null;

  // Status Badge Label & Color
  const getStatusBadge = () => {
    switch (status) {
      case "connecting":
        return {
          label: "Menghubungkan...",
          color: "bg-zinc-100 text-zinc-600 border-zinc-200",
          dotColor: "bg-amber-400 animate-ping",
        };
      case "listening":
        return {
          label: "Mendengarkan Anda...",
          color: "bg-emerald-50 text-emerald-800 border-emerald-200",
          dotColor: "bg-emerald-500 animate-pulse",
        };
      case "thinking":
        return {
          label: "Sedang berpikir...",
          color: "bg-purple-50 text-purple-800 border-purple-200",
          dotColor: "bg-purple-500 animate-pulse",
        };
      case "speaking":
        return {
          label: "Knowly sedang berbicara...",
          color: "bg-amber-50 text-amber-900 border-amber-200",
          dotColor: "bg-amber-500 animate-pulse",
        };
      case "connected":
        return {
          label: "Terhubung · Silakan bicara",
          color: "bg-zinc-100 text-zinc-800 border-zinc-200",
          dotColor: "bg-emerald-500",
        };
      case "error":
        return {
          label: "Kendala Koneksi",
          color: "bg-red-50 text-red-700 border-red-200",
          dotColor: "bg-red-500",
        };
      default:
        return {
          label: "Siap Berbicara",
          color: "bg-zinc-100 text-zinc-600 border-zinc-200",
          dotColor: "bg-zinc-400",
        };
    }
  };

  const badge = getStatusBadge();

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Knowly AI Voice Assistant"
      className="fixed inset-0 z-50 flex items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-md animate-in fade-in duration-200"
    >
      {/* Main Container */}
      <div className="relative flex flex-col h-[100dvh] sm:h-[620px] w-full sm:max-w-[480px] bg-white sm:rounded-[28px] shadow-2xl overflow-hidden border border-zinc-200/80">
        {/* Top Header */}
        <header className="flex items-center justify-between px-5 pt-4 pb-2 border-b border-zinc-100 bg-white/80 backdrop-blur-xs z-10 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-zinc-900 text-white shadow-2xs">
              <Sparkles className="h-4 w-4 text-amber-400" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-sm text-zinc-950">Knowly Voice AI</span>
                <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[10px] font-mono font-semibold text-zinc-600 border border-zinc-200">
                  Realtime
                </span>
              </div>
              <p className="text-[11px] text-zinc-400">Percakapan suara dua arah interaktif</p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Tutup Voice Assistant"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-zinc-100 hover:bg-zinc-200 text-zinc-600 transition"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        {/* Center Canvas / Voice Orb Area */}
        <div className="flex-1 flex flex-col items-center justify-center relative px-4 overflow-hidden bg-gradient-to-b from-white via-zinc-50/50 to-zinc-100/40">
          {/* Status Indicator Pill */}
          <div
            className={`flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold shadow-2xs transition-all duration-300 ${badge.color}`}
          >
            <span className={`h-2 w-2 rounded-full ${badge.dotColor}`} />
            <span>{badge.label}</span>
          </div>

          {/* Animated Voice Orb */}
          <div className="my-2 sm:my-4 transition-transform active:scale-98">
            <VoiceOrb status={status} micVolume={micVolume} aiVolume={aiVolume} size={240} />
          </div>

          {/* Quick Guidance / Hint */}
          <p className="text-[12px] text-zinc-500 text-center max-w-[280px] leading-tight">
            {status === "listening"
              ? "Bicara dengan leluasa. AI akan menjawab secara otomatis saat Anda selesai."
              : status === "speaking"
              ? "Anda dapat langsung menyela (interupsi) kapan saja dengan mulai berbicara."
              : status === "connecting"
              ? "Menyiapkan kanal suara WebRTC terenkripsi..."
              : "Tekan tombol di bawah untuk memulai obrolan."}
          </p>

          {/* Error Banner if any */}
          {errorMessage && (
            <div className="absolute inset-x-4 top-4 z-20 rounded-2xl bg-red-50 border border-red-200 p-3.5 shadow-sm text-xs text-red-900 flex items-start gap-2.5">
              <AlertCircle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
              <div className="flex-1 leading-relaxed">
                <p className="font-semibold">{errorMessage}</p>
                <div className="mt-2 flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      clearError();
                      startConversation();
                    }}
                    className="rounded-lg bg-red-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-red-700 transition"
                  >
                    Coba Lagi
                  </button>
                  <button
                    type="button"
                    onClick={clearError}
                    className="rounded-lg border border-red-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-50 transition"
                  >
                    Tutup
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Live Transcript Drawer */}
        <div className="border-t border-zinc-200/80 bg-white flex flex-col shrink-0">
          {/* Transcript Accordion Header */}
          <button
            type="button"
            onClick={() => setShowTranscript(!showTranscript)}
            className="flex items-center justify-between px-4 py-2 text-xs font-semibold text-zinc-600 hover:bg-zinc-50 transition border-b border-zinc-100"
          >
            <span className="flex items-center gap-1.5">
              <Volume2 className="h-3.5 w-3.5 text-zinc-400" />
              Transkrip Percakapan ({messages.length})
            </span>
            {showTranscript ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
          </button>

          {/* Transcript Messages Body */}
          {showTranscript && (
            <div className="h-28 sm:h-32 overflow-y-auto px-4 py-2.5 space-y-2 text-xs overscroll-contain [scrollbar-width:thin]">
              {messages.length === 0 && !liveUserText && !liveAiText ? (
                <p className="text-center text-zinc-400 italic pt-6">Belum ada percakapan. Mulailah berbicara...</p>
              ) : (
                <>
                  {messages.map((m) => (
                    <div
                      key={m.id}
                      className={`flex flex-col ${m.sender === "user" ? "items-end" : "items-start"}`}
                    >
                      <div
                        className={`max-w-[85%] rounded-2xl px-3 py-1.5 leading-relaxed ${
                          m.sender === "user"
                            ? "bg-zinc-900 text-white rounded-br-xs"
                            : "bg-zinc-100 text-zinc-900 rounded-bl-xs"
                        }`}
                      >
                        {m.text}
                      </div>
                    </div>
                  ))}

                  {/* Realtime Streaming Bubble */}
                  {liveUserText && (
                    <div className="flex flex-col items-end">
                      <div className="max-w-[85%] rounded-2xl px-3 py-1.5 leading-relaxed bg-zinc-700 text-white/90 rounded-br-xs animate-pulse">
                        {liveUserText}...
                      </div>
                    </div>
                  )}

                  {liveAiText && (
                    <div className="flex flex-col items-start">
                      <div className="max-w-[85%] rounded-2xl px-3 py-1.5 leading-relaxed bg-amber-50 text-amber-950 border border-amber-200/80 rounded-bl-xs">
                        {liveAiText}
                        <span className="inline-block h-3 w-1 bg-amber-500 ml-1 animate-pulse" />
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>

        {/* Bottom Control Bar */}
        <footer className="flex items-center justify-center gap-6 px-5 py-4 border-t border-zinc-200/80 bg-zinc-50 shrink-0">
          {status === "idle" || status === "error" ? (
            /* Start Conversation Button */
            <button
              type="button"
              onClick={startConversation}
              className="flex items-center gap-2 rounded-full bg-zinc-950 hover:bg-zinc-800 text-white px-6 py-3 text-sm font-bold shadow-md transition-all active:scale-95"
            >
              <PhoneCall className="h-4 w-4 text-emerald-400" />
              <span>Mulai Bicara</span>
            </button>
          ) : (
            <>
              {/* Mute / Unmute Button */}
              <button
                type="button"
                onClick={toggleMute}
                title={isMuted ? "Aktifkan Mikrofon (Unmute)" : "Matikan Mikrofon (Mute)"}
                aria-label={isMuted ? "Unmute" : "Mute"}
                className={`flex h-12 w-12 items-center justify-center rounded-full transition-all active:scale-95 border ${
                  isMuted
                    ? "bg-red-50 text-red-600 border-red-200 hover:bg-red-100"
                    : "bg-white text-zinc-700 border-zinc-200 hover:bg-zinc-100 shadow-2xs"
                }`}
              >
                {isMuted ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
              </button>

              {/* End Call Button */}
              <button
                type="button"
                onClick={endConversation}
                title="Akhiri Percakapan Suara"
                aria-label="Akhiri percakapan"
                className="flex h-12 w-12 items-center justify-center rounded-full bg-red-600 hover:bg-red-700 text-white shadow-md transition-all active:scale-95"
              >
                <PhoneOff className="h-5 w-5" />
              </button>
            </>
          )}
        </footer>
      </div>
    </div>
  );
}
