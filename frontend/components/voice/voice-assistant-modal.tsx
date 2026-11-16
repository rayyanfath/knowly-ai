"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Clock,
  Key,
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
    timeRemaining,
    remainingSessionsToday,
    maxSessionsPerDay,
    isQuotaExceeded,
    startConversation,
    endConversation,
    toggleMute,
    clearError,
  } = useRealtimeVoice();

  const [showTranscript, setShowTranscript] = useState<boolean>(true);
  const [customKeyInput, setCustomKeyInput] = useState<string>("");
  const [showKeyInput, setShowKeyInput] = useState<boolean>(false);

  // Sync saved Gemini key from localStorage
  useEffect(() => {
    if (typeof window !== "undefined") {
      const saved =
        localStorage.getItem("knowly_gemini_api_key") ||
        localStorage.getItem("knowly_openai_api_key") ||
        "";
      setCustomKeyInput(saved);
      if (
        !saved &&
        errorMessage &&
        (errorMessage.toLowerCase().includes("api key") ||
          errorMessage.toLowerCase().includes("gemini"))
      ) {
        setShowKeyInput(true);
      }
    }
  }, [errorMessage]);

  const handleSaveAndRetryKey = () => {
    if (typeof window !== "undefined" && customKeyInput.trim()) {
      localStorage.setItem("knowly_gemini_api_key", customKeyInput.trim());
    }
    clearError();
    startConversation(customKeyInput.trim());
  };

  // Auto-start session on first open if in idle state and quota allows
  useEffect(() => {
    if (isOpen && status === "idle" && !isQuotaExceeded) {
      startConversation();
    }
  }, [isOpen, status, isQuotaExceeded, startConversation]);

  const handleClose = useCallback(() => {
    endConversation();
    onClose();
  }, [endConversation, onClose]);

  // Handle keyboard navigation (Escape to close, Space to mute/unmute)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;
      if (e.key === "Escape") {
        handleClose();
      } else if (e.code === "Space" && status !== "idle" && status !== "connecting") {
        e.preventDefault();
        toggleMute();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, status, toggleMute, handleClose]);

  if (!isOpen) return null;

  // Format 5-minute countdown (mm:ss)
  const formatCountdown = (seconds: number) => {
    const m = Math.floor(Math.max(0, seconds) / 60)
      .toString()
      .padStart(2, "0");
    const s = (Math.max(0, seconds) % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  };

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
  const isCallActive = status !== "idle" && status !== "error";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Knowly AI Voice Assistant"
      className="fixed inset-0 z-50 flex items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-md animate-in fade-in duration-200"
    >
      {/* Main Container */}
      <div className="relative flex flex-col h-[100dvh] sm:h-[630px] w-full sm:max-w-[480px] bg-white sm:rounded-[28px] shadow-2xl overflow-hidden border border-zinc-200/80">
        {/* Top Header */}
        <header className="flex items-center justify-between px-5 pt-3.5 pb-2.5 border-b border-zinc-100 bg-white/90 backdrop-blur-xs z-10 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-zinc-950 text-white shadow-2xs">
              <Sparkles className="h-4 w-4 text-amber-400" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-sm text-zinc-950">Knowly Voice AI</span>
                <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[10px] font-mono font-semibold text-sky-800 border border-sky-200">
                  Gemini Live
                </span>
              </div>
              <p className="text-[11px] text-zinc-400">Percakapan suara dua arah real-time</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {/* Session Quota Indicator */}
            <div
              title={`Sisa kuota harian: ${remainingSessionsToday} dari ${maxSessionsPerDay} sesi per hari`}
              className="hidden xs:flex items-center gap-1 text-[10px] font-semibold text-zinc-600 bg-zinc-100 border border-zinc-200/80 px-2 py-1 rounded-full"
            >
              <span>Sesi:</span>
              <span className="font-mono text-zinc-900 font-bold">
                {remainingSessionsToday}/{maxSessionsPerDay}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setShowKeyInput(!showKeyInput)}
              title="Atur Gemini API Key"
              aria-label="Atur Gemini API Key"
              className={`flex h-8 w-8 items-center justify-center rounded-full transition ${
                showKeyInput
                  ? "bg-amber-100 text-amber-900"
                  : "bg-zinc-100 hover:bg-zinc-200 text-zinc-600"
              }`}
            >
              <Key className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={handleClose}
              aria-label="Tutup Voice Assistant"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-zinc-100 hover:bg-zinc-200 text-zinc-600 transition"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Center Canvas / Voice Orb Area */}
        <div className="flex-1 flex flex-col items-center justify-center relative px-4 overflow-hidden bg-gradient-to-b from-white via-zinc-50/50 to-zinc-100/40">
          {/* Top Status & 5-Minute Timer Pills */}
          <div className="flex items-center gap-2">
            <div
              className={`flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold shadow-2xs transition-all duration-300 ${badge.color}`}
            >
              <span className={`h-2 w-2 rounded-full ${badge.dotColor}`} />
              <span>{badge.label}</span>
            </div>

            {/* Active 5-minute timer countdown */}
            {isCallActive && (
              <div
                className={`flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-mono font-bold shadow-2xs transition-all duration-300 ${
                  timeRemaining < 60
                    ? "bg-amber-50 text-amber-900 border-amber-300 animate-pulse"
                    : "bg-zinc-100 text-zinc-700 border-zinc-200"
                }`}
                title="Batas durasi sesi Gemini Live: 5 menit"
              >
                <Clock className="h-3 w-3 text-zinc-500" />
                <span>{formatCountdown(timeRemaining)}</span>
              </div>
            )}
          </div>

          {/* Animated Voice Orb */}
          <div className="my-2 sm:my-3 transition-transform active:scale-98">
            <VoiceOrb status={status} micVolume={micVolume} aiVolume={aiVolume} size={230} />
          </div>

          {/* Guidance / Turn Hints */}
          <p className="text-[12px] text-zinc-500 text-center max-w-[290px] leading-tight">
            {status === "listening"
              ? "Bicara dengan leluasa. AI akan menjawab otomatis melalui audio secara real-time."
              : status === "speaking"
              ? "Anda dapat langsung menyela (interupsi) kapan saja dengan mulai berbicara."
              : status === "connecting"
              ? "Menghubungkan ke Google Gemini Live Audio Engine..."
              : isQuotaExceeded
              ? "Batas 3 sesi gratis hari ini tercapai. Silakan coba kembali besok atau gunakan API key sendiri."
              : "Tekan tombol Mulai Bicara di bawah untuk mengobrol."}
          </p>

          {/* API Key Drawer / Configuration Card */}
          {showKeyInput && (
            <div className="absolute inset-x-4 top-3 z-30 rounded-2xl bg-white border border-zinc-200 p-3.5 shadow-xl text-xs text-zinc-900 animate-in fade-in zoom-in-95 duration-200">
              <div className="flex items-center justify-between mb-2">
                <span className="font-bold flex items-center gap-1.5 text-zinc-950">
                  <Key className="h-3.5 w-3.5 text-amber-500" />
                  Gemini API Key
                </span>
                <button
                  type="button"
                  onClick={() => setShowKeyInput(false)}
                  className="text-zinc-400 hover:text-zinc-600"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <p className="text-[11px] text-zinc-500 mb-2 leading-relaxed">
                Percakapan suara ditenagai oleh Google Gemini Live API dengan token ephemeral aman. Anda dapat menggunakan API Key Gemini Anda sendiri untuk sesi tanpa batas kuota Knowly.
              </p>
              <div className="flex gap-2">
                <input
                  type="password"
                  placeholder="AQ.Ab8... atau AIzaSy..."
                  value={customKeyInput}
                  onChange={(e) => setCustomKeyInput(e.target.value)}
                  className="flex-1 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-900 font-mono"
                />
                <button
                  type="button"
                  onClick={() => {
                    handleSaveAndRetryKey();
                    setShowKeyInput(false);
                  }}
                  disabled={!customKeyInput.trim()}
                  className="rounded-xl bg-zinc-950 px-3 py-1.5 text-xs font-bold text-white hover:bg-zinc-800 disabled:opacity-40 transition shadow-xs"
                >
                  Simpan
                </button>
              </div>
            </div>
          )}

          {/* Error Banner if any */}
          {errorMessage && (
            <div className="absolute inset-x-4 top-3 z-20 rounded-2xl bg-red-50 border border-red-200 p-3.5 shadow-md text-xs text-red-900 flex items-start gap-2.5 animate-in fade-in duration-200">
              <AlertCircle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
              <div className="flex-1 leading-relaxed">
                <p className="font-semibold">{errorMessage}</p>

                {/* Quick input if error mentions API Key */}
                {(errorMessage.toLowerCase().includes("api key") ||
                  errorMessage.toLowerCase().includes("gemini")) && (
                  <div className="mt-2.5 pt-2 border-t border-red-200/60 flex flex-col gap-1.5">
                    <label className="text-[11px] font-medium text-red-950">
                      Masukkan Gemini API Key Anda:
                    </label>
                    <div className="flex gap-1.5">
                      <input
                        type="password"
                        placeholder="AQ.Ab8... / AIzaSy..."
                        value={customKeyInput}
                        onChange={(e) => setCustomKeyInput(e.target.value)}
                        className="flex-1 rounded-lg border border-red-300 bg-white px-2.5 py-1 text-xs text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-1 focus:ring-red-500 font-mono"
                      />
                      <button
                        type="button"
                        onClick={handleSaveAndRetryKey}
                        disabled={!customKeyInput.trim()}
                        className="rounded-lg bg-zinc-950 px-3 py-1 text-[11px] font-bold text-white hover:bg-zinc-800 disabled:opacity-50 transition"
                      >
                        Hubungkan
                      </button>
                    </div>
                  </div>
                )}

                <div className="mt-2.5 flex items-center gap-2">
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
                <p className="text-center text-zinc-400 italic pt-6">
                  Belum ada percakapan. Mulailah berbicara...
                </p>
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

                  {/* Realtime Live AI Streaming Text */}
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
          {!isCallActive ? (
            /* Start Conversation Button */
            <button
              type="button"
              onClick={() => startConversation()}
              disabled={isQuotaExceeded && !customKeyInput.trim()}
              className="flex items-center gap-2 rounded-full bg-zinc-950 hover:bg-zinc-800 disabled:opacity-50 text-white px-6 py-3 text-sm font-bold shadow-md transition-all active:scale-95"
            >
              <PhoneCall className="h-4 w-4 text-emerald-400" />
              <span>{isQuotaExceeded ? "Kuota Sesi Habis" : "Mulai Bicara"}</span>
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
