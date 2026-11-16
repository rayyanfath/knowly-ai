"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Key,
  Loader2,
  Mic,
  MicOff,
  PhoneOff,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
  WifiOff,
  X,
} from "lucide-react";
import { useRealtimeVoice } from "@/hooks/use-realtime-voice";
import { VoiceOrb } from "@/components/voice/voice-orb";

interface VoiceAssistantModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type UiState = "idle" | "connecting" | "live" | "error";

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
    errorDetails,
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
  const [showTechDetails, setShowTechDetails] = useState<boolean>(false);
  const [isSpeakerMuted, setIsSpeakerMuted] = useState<boolean>(false);
  const [customKeyInput, setCustomKeyInput] = useState<string>("");
  const [showKeyInput, setShowKeyInput] = useState<boolean>(false);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  // Derive the 4 canonical UI states: "idle" | "connecting" | "live" | "error"
  const activeState: UiState = useMemo(() => {
    if (status === "error" || Boolean(errorMessage)) return "error";
    if (status === "connecting") return "connecting";
    if (
      status === "connected" ||
      status === "listening" ||
      status === "thinking" ||
      status === "speaking"
    ) {
      return "live";
    }
    return "idle";
  }, [status, errorMessage]);

  // Sync saved key from localStorage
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

  const handleClose = useCallback(() => {
    endConversation();
    clearError();
    onClose();
  }, [endConversation, clearError, onClose]);

  // Keyboard accessibility: Escape to close, Space to mute/unmute
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;
      if (e.key === "Escape") {
        handleClose();
      } else if (e.code === "Space" && activeState === "live") {
        e.preventDefault();
        toggleMute();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, activeState, toggleMute, handleClose]);

  // Auto-scroll transcript to bottom when messages or live AI text updates
  useEffect(() => {
    if (showTranscript && messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, liveAiText, liveUserText, showTranscript]);

  // Format 5-minute countdown (mm:ss)
  const formatCountdown = (seconds: number) => {
    const m = Math.floor(Math.max(0, seconds) / 60)
      .toString()
      .padStart(2, "0");
    const s = (Math.max(0, seconds) % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  };

  // 7 soundwave bars dynamic height calculation based on audio energy
  const soundWaveBars = useMemo(() => {
    const activeEnergy = status === "speaking" ? aiVolume : micVolume;
    const multipliers = [0.45, 0.75, 1.0, 1.25, 0.95, 0.7, 0.4];
    return multipliers.map((mul) => {
      const minH = 6;
      const dynamicH = Math.round(activeEnergy * 28 * mul);
      return Math.min(32, Math.max(minH, minH + dynamicH));
    });
  }, [status, aiVolume, micVolume]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Knowly Voice AI"
      className="fixed inset-0 z-50 flex items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-md animate-in fade-in duration-200"
    >
      {/* Screen Reader Announcement for State Changes */}
      <div className="sr-only" aria-live="polite">
        {activeState === "idle" && "Knowly Voice AI siap mengobrol"}
        {activeState === "connecting" && "Sedang menghubungkan ke server suara"}
        {activeState === "live" &&
          (status === "speaking"
            ? "Knowly sedang berbicara"
            : "Knowly sedang mendengarkan Anda")}
        {activeState === "error" && "Koneksi suara terputus"}
      </div>

      {/* Main Widget Container */}
      <div className="relative flex flex-col h-[100dvh] sm:h-[780px] sm:max-h-[92vh] w-full sm:max-w-[420px] bg-gradient-to-b from-[#F6F4EF] to-[#EEEADF] sm:rounded-[28px] shadow-2xl overflow-hidden border border-[#E6E2D8]">
        {/* HEADER (44px Logo, Title, Subtitle, Status Pill, 44px Close Button) */}
        <header className="flex items-center justify-between px-5 pt-4 pb-3 border-b border-[#E6E2D8]/70 bg-white/70 backdrop-blur-xs z-10 shrink-0">
          <div className="flex items-center gap-3">
            {/* Logo Box 44px, radius 14, #17181C, Yellow Sparkle #F5C451 */}
            <div className="flex h-11 w-11 items-center justify-center rounded-[14px] bg-[#17181C] text-white shadow-2xs shrink-0">
              <Sparkles className="h-5 w-5 text-[#F5C451] fill-[#F5C451]" />
            </div>

            <div className="flex flex-col">
              <div className="flex items-center gap-2">
                <span className="font-bold text-base text-[#17181C] tracking-tight leading-tight">
                  Knowly Voice AI
                </span>

                {/* State-Specific Status Pill */}
                {activeState === "idle" && (
                  <span className="rounded-full bg-[#E6E2D8]/80 text-[#5C5F66] border border-[#D5D0C5] text-[10px] font-semibold px-2 py-0.5">
                    Realtime
                  </span>
                )}
                {activeState === "connecting" && (
                  <span className="rounded-full bg-amber-100 text-amber-900 border border-amber-300 text-[10px] font-semibold px-2 py-0.5 flex items-center gap-1.5">
                    <span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-ping motion-reduce:animate-none" />
                    Menghubungkan
                  </span>
                )}
                {activeState === "live" && (
                  <span className="rounded-full bg-[#DDF2EE] text-[#0F766E] border border-[#5EEAD4]/60 text-[10px] font-semibold px-2 py-0.5 flex items-center gap-1.5">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#0F766E] animate-pulse motion-reduce:animate-none" />
                    Terhubung
                  </span>
                )}
                {activeState === "error" && (
                  <span className="rounded-full bg-[#FDECEA] text-[#B42318] border border-[#F3C3BE] text-[10px] font-semibold px-2 py-0.5 flex items-center gap-1.5">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#B42318]" />
                    Terputus
                  </span>
                )}
              </div>
              <p className="text-xs text-[#5C5F66] leading-none mt-1">
                Obrolan suara dua arah
              </p>
            </div>
          </div>

          {/* Right Header Actions */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowKeyInput(!showKeyInput)}
              title="Atur Gemini API Key"
              aria-label="Atur Gemini API Key"
              className={`flex h-11 w-11 items-center justify-center rounded-full transition ${
                showKeyInput
                  ? "bg-amber-100 text-amber-900"
                  : "bg-white/80 hover:bg-white text-[#5C5F66] border border-[#E6E2D8]"
              }`}
            >
              <Key className="h-4 w-4" />
            </button>

            {/* Close Button: 44px round */}
            <button
              type="button"
              onClick={handleClose}
              aria-label="Tutup Voice Assistant"
              className="flex h-11 w-11 items-center justify-center rounded-full bg-white/80 hover:bg-white text-[#5C5F66] hover:text-[#17181C] border border-[#E6E2D8] transition shadow-2xs active:scale-95"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </header>

        {/* API Key Drawer (Optional Local Override) */}
        {showKeyInput && (
          <div className="absolute inset-x-4 top-20 z-40 rounded-2xl bg-white border border-[#E6E2D8] p-4 shadow-xl text-xs text-[#17181C] animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between mb-2">
              <span className="font-bold flex items-center gap-1.5 text-[#17181C]">
                <Key className="h-4 w-4 text-amber-500" />
                Gemini API Key Kustom
              </span>
              <button
                type="button"
                onClick={() => setShowKeyInput(false)}
                aria-label="Tutup pengaturan kunci"
                className="text-[#5C5F66] hover:text-[#17181C]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-[11px] text-[#5C5F66] mb-2.5 leading-relaxed">
              Kunci server sudah terpasang. Anda dapat menyetel Gemini API Key pribadi jika ingin kuota tak terbatas.
            </p>
            <div className="flex gap-2">
              <input
                type="password"
                placeholder="AQ.Ab8... / AIzaSy..."
                value={customKeyInput}
                onChange={(e) => setCustomKeyInput(e.target.value)}
                className="flex-1 rounded-xl border border-[#E6E2D8] bg-[#F6F4EF] px-3 py-2 text-xs text-[#17181C] placeholder:text-[#5C5F66]/60 focus:outline-none focus:ring-2 focus:ring-[#17181C] font-mono"
              />
              <button
                type="button"
                onClick={() => {
                  handleSaveAndRetryKey();
                  setShowKeyInput(false);
                }}
                disabled={!customKeyInput.trim()}
                className="rounded-xl bg-[#17181C] px-3.5 py-2 text-xs font-bold text-white hover:bg-black disabled:opacity-40 transition shadow-xs"
              >
                Simpan
              </button>
            </div>
          </div>
        )}

        {/* MAIN BODY: 4 DISTINCT STATES */}
        <div className="flex-1 flex flex-col items-center justify-between p-4 overflow-y-auto overscroll-contain">
          {/* ===================== STATE 1: IDLE ===================== */}
          {activeState === "idle" && (
            <div className="w-full flex-1 flex flex-col items-center justify-between">
              {/* Orb with 2 thin breathing rings */}
              <div className="flex-1 flex flex-col items-center justify-center my-3">
                <div className="relative flex items-center justify-center animate-[pulse_4s_ease-in-out_infinite] motion-reduce:animate-none">
                  {/* Outer thin breathing ring 1 */}
                  <div className="absolute inset-[-14px] rounded-full border border-[#0F766E]/25" />
                  {/* Outer thin breathing ring 2 */}
                  <div className="absolute inset-[-28px] rounded-full border border-[#0F766E]/15" />
                  {/* The Black 3D Orb */}
                  <VoiceOrb status="idle" micVolume={0} aiVolume={0} size={132} />
                </div>

                <h2 className="text-xl font-bold text-[#17181C] mt-5 tracking-tight text-center">
                  Siap mengobrol
                </h2>
                <p className="text-xs sm:text-sm text-[#5C5F66] text-center max-w-[310px] leading-relaxed mt-1.5">
                  Tekan tombol di bawah, lalu bicara seperti biasa. Knowly akan menjawab langsung dengan suara.
                </p>

                {/* 2 Suggestion Chips */}
                <div className="flex flex-wrap items-center justify-center gap-2 mt-4">
                  <button
                    type="button"
                    onClick={() => startConversation()}
                    className="rounded-full border border-[#E6E2D8] bg-white/90 hover:bg-white hover:border-[#0F766E] px-4 py-2 text-xs font-medium text-[#17181C] shadow-2xs transition active:scale-95"
                  >
                    💬 Jelaskan sebuah topik
                  </button>
                  <button
                    type="button"
                    onClick={() => startConversation()}
                    className="rounded-full border border-[#E6E2D8] bg-white/90 hover:bg-white hover:border-[#0F766E] px-4 py-2 text-xs font-medium text-[#17181C] shadow-2xs transition active:scale-95"
                  >
                    🎙️ Latihan speaking
                  </button>
                </div>
              </div>

              {/* Collapsible Transcript Card (Empty State) */}
              <div className="w-full mt-2 mb-4 rounded-2xl bg-white/80 border border-[#E6E2D8] overflow-hidden shadow-2xs">
                <button
                  type="button"
                  onClick={() => setShowTranscript(!showTranscript)}
                  aria-expanded={showTranscript}
                  className="w-full flex items-center justify-between px-4 py-2.5 text-xs font-semibold text-[#5C5F66] hover:bg-white/90 transition border-b border-[#E6E2D8]/50"
                >
                  <span className="flex items-center gap-1.5">
                    <Volume2 className="h-3.5 w-3.5 text-[#5C5F66]" />
                    Transkrip Percakapan ({messages.length})
                  </span>
                  {showTranscript ? (
                    <ChevronDown className="h-4 w-4" />
                  ) : (
                    <ChevronUp className="h-4 w-4" />
                  )}
                </button>
                {showTranscript && (
                  <div className="px-4 py-3 text-center">
                    <p className="text-xs text-[#5C5F66] italic">
                      Belum ada percakapan. Teks obrolanmu akan muncul di sini.
                    </p>
                  </div>
                )}
              </div>

              {/* Action Button: 56px Full Black Button */}
              <div className="w-full shrink-0">
                <button
                  type="button"
                  onClick={() => startConversation()}
                  disabled={isQuotaExceeded && !customKeyInput.trim()}
                  className="w-full h-14 rounded-[28px] bg-[#17181C] hover:bg-black disabled:opacity-50 text-white font-bold text-base flex items-center justify-center gap-2.5 shadow-md active:scale-98 transition"
                >
                  <Mic className="h-5 w-5 text-emerald-400" />
                  <span>{isQuotaExceeded ? "Batas Sesi Tercapai" : "Mulai Bicara"}</span>
                </button>
                <p className="text-[11px] text-[#5C5F66] text-center mt-2 font-medium">
                  Mikrofon baru aktif setelah kamu menekan tombol.
                </p>
              </div>
            </div>
          )}

          {/* ===================== STATE 2: CONNECTING ===================== */}
          {activeState === "connecting" && (
            <div className="w-full flex-1 flex flex-col items-center justify-between">
              <div className="flex-1 flex flex-col items-center justify-center my-3 w-full">
                {/* Orb with Rotating Ring */}
                <div className="relative flex items-center justify-center">
                  <div className="absolute inset-[-12px] rounded-full border-2 border-transparent border-t-amber-500 border-r-amber-400 animate-spin motion-reduce:animate-none" />
                  <VoiceOrb status="connecting" micVolume={0} aiVolume={0} size={132} />
                </div>

                <h2 className="text-xl font-bold text-[#17181C] mt-5 tracking-tight text-center">
                  Menghubungkan…
                </h2>
                <p className="text-xs sm:text-sm text-[#5C5F66] text-center max-w-[310px] leading-relaxed mt-1.5">
                  Menyiapkan mikrofon dan koneksi aman. Biasanya hanya butuh beberapa detik.
                </p>

                {/* 3-Step Checklist Card */}
                <div className="w-full max-w-[320px] rounded-2xl bg-white/90 border border-[#E6E2D8] p-4 space-y-3 mt-4 text-xs font-medium text-[#17181C] shadow-xs">
                  <div className="flex items-center gap-2.5">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                    <span>Izin mikrofon diberikan</span>
                  </div>
                  <div className="flex items-center gap-2.5 text-amber-900 font-semibold">
                    <Loader2 className="h-4 w-4 text-amber-600 animate-spin shrink-0" />
                    <span>Membuka koneksi realtime</span>
                  </div>
                  <div className="flex items-center gap-2.5 text-[#5C5F66]">
                    <Circle className="h-4 w-4 text-zinc-300 shrink-0" />
                    <span>Knowly siap menjawab</span>
                  </div>
                </div>
              </div>

              {/* Connecting Dock: Disabled Button + Cancel Button */}
              <div className="w-full shrink-0 space-y-2">
                <button
                  type="button"
                  disabled
                  className="w-full h-14 rounded-[28px] bg-[#17181C]/75 text-white font-bold text-base flex items-center justify-center gap-2.5 cursor-not-allowed shadow-xs"
                >
                  <Loader2 className="h-5 w-5 animate-spin text-amber-400" />
                  <span>Menghubungkan…</span>
                </button>
                <button
                  type="button"
                  onClick={endConversation}
                  className="w-full text-sm font-semibold text-[#5C5F66] hover:text-[#17181C] py-2 text-center transition"
                >
                  Batal
                </button>
              </div>
            </div>
          )}

          {/* ===================== STATE 3: LIVE ===================== */}
          {activeState === "live" && (
            <div className="w-full flex-1 flex flex-col items-center justify-between">
              {/* Top Live Status & Timer Bar */}
              <div className="w-full flex items-center justify-between px-2 pt-1 pb-2">
                <span className="text-xs font-semibold text-[#17181C] flex items-center gap-1.5">
                  <span
                    className={`h-2 w-2 rounded-full ${
                      status === "speaking" ? "bg-amber-500 animate-pulse" : "bg-emerald-500 animate-pulse"
                    }`}
                  />
                  {status === "speaking" ? "Knowly sedang menjawab" : "Knowly sedang mendengarkan"}
                </span>

                {/* Tabular Countdown Timer */}
                <span className="font-mono tabular-nums font-bold text-xs text-[#0F766E] bg-[#DDF2EE] border border-[#5EEAD4]/60 px-2.5 py-1 rounded-full">
                  ⏱️ {formatCountdown(timeRemaining)}
                </span>
              </div>

              {/* Center Orb & 7-Bar Soundwave */}
              <div className="flex flex-col items-center justify-center my-1">
                {/* Black 3D Orb with 2 Ripling Rings */}
                <div className="relative flex items-center justify-center">
                  <div className="absolute inset-[-10px] rounded-full border border-[#0F766E]/30 animate-ping motion-reduce:animate-none opacity-60" />
                  <div className="absolute inset-[-20px] rounded-full border border-[#0F766E]/20 animate-pulse motion-reduce:animate-none" />
                  <VoiceOrb status={status} micVolume={micVolume} aiVolume={aiVolume} size={120} />
                </div>

                {/* 7 Soundwave Bars */}
                <div className="flex items-center gap-1.5 h-8 my-2">
                  {soundWaveBars.map((height, idx) => (
                    <span
                      key={idx}
                      style={{ height: `${height}px` }}
                      className="w-1.5 rounded-full bg-[#0F766E] transition-all duration-75"
                    />
                  ))}
                </div>
              </div>

              {/* Live Transcript Area with User and AI Bubbles */}
              <div className="w-full flex-1 flex flex-col min-h-[140px] max-h-[190px] rounded-2xl bg-white/90 border border-[#E6E2D8] overflow-hidden shadow-2xs my-2">
                <div className="px-4 py-2 border-b border-[#E6E2D8]/60 bg-white/80 flex items-center justify-between text-xs font-semibold text-[#5C5F66]">
                  <span className="flex items-center gap-1.5">
                    <Volume2 className="h-3.5 w-3.5 text-[#0F766E]" />
                    Transkrip Suara
                  </span>
                  <span className="text-[11px] font-normal text-[#5C5F66]">
                    {messages.length} pesan
                  </span>
                </div>

                <div className="flex-1 overflow-y-auto p-3 space-y-2 text-xs [scrollbar-width:thin]">
                  {messages.length === 0 && !liveAiText && !liveUserText ? (
                    <p className="text-center text-[#5C5F66]/70 italic py-6">
                      Mulai bicara... Transkrip akan muncul secara otomatis.
                    </p>
                  ) : (
                    <>
                      {messages.map((m) => (
                        <div
                          key={m.id}
                          className={`flex flex-col ${
                            m.sender === "user" ? "items-end" : "items-start"
                          }`}
                        >
                          <div
                            className={`max-w-[85%] rounded-[18px] px-3.5 py-2 leading-relaxed shadow-2xs ${
                              m.sender === "user"
                                ? "bg-[#17181C] text-white rounded-br-xs"
                                : "bg-[#F1EEE6] text-[#17181C] border border-[#E6E2D8] rounded-bl-xs"
                            }`}
                          >
                            {m.text}
                          </div>
                        </div>
                      ))}

                      {/* Live AI Streaming Bubble */}
                      {liveAiText && (
                        <div className="flex flex-col items-start">
                          <div className="max-w-[85%] rounded-[18px] rounded-bl-xs px-3.5 py-2 leading-relaxed bg-[#F1EEE6] text-[#17181C] border border-[#0F766E]/40 shadow-2xs">
                            {liveAiText}
                            <span className="inline-block h-3 w-1 bg-[#0F766E] ml-1 animate-pulse" />
                          </div>
                        </div>
                      )}
                      <div ref={messagesEndRef} />
                    </>
                  )}
                </div>
              </div>

              {/* LIVE DOCK: Mute (56px) + Akhiri Red #B42318 (flexible) + Speaker (56px) */}
              <div className="w-full flex items-center gap-3 pt-1 shrink-0">
                {/* Mute Button (56px Round) */}
                <button
                  type="button"
                  onClick={toggleMute}
                  aria-label={isMuted ? "Nyalakan mikrofon" : "Matikan mikrofon"}
                  className={`flex h-14 w-14 items-center justify-center rounded-full border transition active:scale-95 shadow-2xs shrink-0 ${
                    isMuted
                      ? "bg-[#FDECEA] text-[#B42318] border-[#F3C3BE] hover:bg-red-100"
                      : "bg-white text-[#17181C] border-[#E6E2D8] hover:bg-zinc-50"
                  }`}
                >
                  {isMuted ? <MicOff className="h-6 w-6" /> : <Mic className="h-6 w-6" />}
                </button>

                {/* End Button (Flexible width, Red #B42318) */}
                <button
                  type="button"
                  onClick={endConversation}
                  aria-label="Akhiri percakapan suara"
                  className="flex-1 h-14 rounded-[28px] bg-[#B42318] hover:bg-[#991B1B] text-white font-bold text-base flex items-center justify-center gap-2 shadow-sm active:scale-98 transition"
                >
                  <PhoneOff className="h-5 w-5" />
                  <span>Akhiri</span>
                </button>

                {/* Speaker Toggle Button (56px Round) */}
                <button
                  type="button"
                  onClick={() => setIsSpeakerMuted(!isSpeakerMuted)}
                  aria-label={isSpeakerMuted ? "Aktifkan pengeras suara" : "Matikan pengeras suara"}
                  className={`flex h-14 w-14 items-center justify-center rounded-full border transition active:scale-95 shadow-2xs shrink-0 ${
                    isSpeakerMuted
                      ? "bg-zinc-200 text-zinc-600 border-zinc-300"
                      : "bg-white text-[#17181C] border-[#E6E2D8] hover:bg-zinc-50"
                  }`}
                >
                  {isSpeakerMuted ? (
                    <VolumeX className="h-6 w-6 text-zinc-500" />
                  ) : (
                    <Volume2 className="h-6 w-6 text-[#17181C]" />
                  )}
                </button>
              </div>
            </div>
          )}

          {/* ===================== STATE 4: ERROR ===================== */}
          {activeState === "error" && (
            <div className="w-full flex-1 flex flex-col items-center justify-between">
              <div className="flex-1 flex flex-col items-center justify-center my-3 w-full">
                {/* Gray Orb with Dashed Ring */}
                <div className="relative flex items-center justify-center">
                  <div className="absolute inset-[-14px] rounded-full border-2 border-dashed border-zinc-400/80" />
                  <VoiceOrb status="error" micVolume={0} aiVolume={0} size={120} />
                </div>

                {/* Alert Card (role="alert", #FDECEA background, #F3C3BE border) */}
                <div
                  role="alert"
                  className="w-full max-w-[340px] rounded-2xl bg-[#FDECEA] border border-[#F3C3BE] p-4 text-[#6E150D] shadow-xs mt-5 text-left"
                >
                  <div className="flex items-start gap-2.5">
                    <WifiOff className="h-5 w-5 text-[#B42318] shrink-0 mt-0.5" />
                    <div className="flex-1">
                      <h3 className="font-bold text-sm text-[#6E150D]">
                        Koneksi terputus
                      </h3>
                      <p className="text-xs text-[#6E150D] mt-1 leading-relaxed">
                        {errorMessage ||
                          "Kami belum bisa tersambung ke server suara. Periksa koneksi internetmu, lalu coba lagi."}
                      </p>

                      {/* Technical Details Accordion */}
                      {errorDetails && (
                        <div className="mt-3 pt-2.5 border-t border-[#F3C3BE]/70">
                          <button
                            type="button"
                            onClick={() => setShowTechDetails(!showTechDetails)}
                            aria-expanded={showTechDetails}
                            className="flex items-center gap-1 text-[11px] font-semibold text-[#B42318] hover:underline"
                          >
                            <span>Lihat detail teknis</span>
                            {showTechDetails ? (
                              <ChevronUp className="h-3 w-3" />
                            ) : (
                              <ChevronDown className="h-3 w-3" />
                            )}
                          </button>

                          {showTechDetails && (
                            <div className="mt-2 p-2 rounded-lg bg-white/90 border border-[#F3C3BE] text-[10px] font-mono text-[#17181C] space-y-1 select-all overflow-x-auto">
                              {errorDetails.code && (
                                <div>
                                  <span className="font-bold text-[#5C5F66]">Code:</span>{" "}
                                  {errorDetails.code}
                                </div>
                              )}
                              <div>
                                <span className="font-bold text-[#5C5F66]">Message:</span>{" "}
                                {errorDetails.message}
                              </div>
                              {errorDetails.raw && (
                                <div className="text-[9px] text-[#5C5F66] break-all pt-1 border-t border-zinc-100">
                                  {errorDetails.raw}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Error Dock: Coba Lagi + Tutup */}
              <div className="w-full shrink-0 space-y-2">
                <button
                  type="button"
                  onClick={() => {
                    clearError();
                    startConversation();
                  }}
                  className="w-full h-14 rounded-[28px] bg-[#17181C] hover:bg-black text-white font-bold text-base flex items-center justify-center gap-2.5 shadow-md active:scale-98 transition"
                >
                  <RotateCcw className="h-5 w-5" />
                  <span>Coba Lagi</span>
                </button>
                <button
                  type="button"
                  onClick={handleClose}
                  className="w-full text-sm font-semibold text-[#5C5F66] hover:text-[#17181C] py-2 text-center transition"
                >
                  Tutup
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
