"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type VoiceStatus =
  | "idle"
  | "connecting"
  | "connected"
  | "listening"
  | "thinking"
  | "speaking"
  | "error";

export interface VoiceMessage {
  id: string;
  sender: "user" | "assistant";
  text: string;
  timestamp: number;
}

export interface VoiceErrorDetails {
  message: string;
  code?: string;
  raw?: string;
}

const DEFAULT_SESSION_DURATION = 300; // 5 minutes in seconds
const DEFAULT_MAX_SESSIONS_PER_DAY = 3;

/**
 * Robust error message extractor to prevent "[object Object]" from ever rendering.
 */
export function getErrorMessage(err: unknown): string {
  if (!err) return "Terjadi kendala koneksi";
  if (typeof err === "string") {
    if (err !== "[object Object]" && err.trim().length > 0) return err;
    return "Terjadi kendala koneksi";
  }
  if (typeof err === "object") {
    const obj = err as Record<string, unknown>;
    if (
      typeof obj.message === "string" &&
      obj.message !== "[object Object]" &&
      obj.message.trim().length > 0
    ) {
      return obj.message;
    }
    if (obj.error && typeof obj.error === "object") {
      const sub = obj.error as Record<string, unknown>;
      if (
        typeof sub.message === "string" &&
        sub.message !== "[object Object]" &&
        sub.message.trim().length > 0
      ) {
        return sub.message;
      }
    }
    if (
      typeof obj.detail === "string" &&
      obj.detail !== "[object Object]" &&
      obj.detail.trim().length > 0
    ) {
      return obj.detail;
    }
    const str = String(err);
    if (str !== "[object Object]" && str.trim().length > 0) return str;
  }
  return "Terjadi kendala koneksi";
}

/**
 * Structured error details for technical troubleshooting.
 */
export function getErrorDetails(err: unknown): VoiceErrorDetails {
  const msg = getErrorMessage(err);
  let code: string | undefined;
  let raw: string | undefined;

  if (typeof err === "object" && err !== null) {
    const obj = err as Record<string, unknown>;
    if (typeof obj.code === "string") code = obj.code;
    else if (obj.error && typeof (obj.error as any).code === "string") {
      code = (obj.error as any).code;
    }
    try {
      raw = JSON.stringify(err, null, 2);
    } catch {
      raw = String(err);
    }
  } else {
    raw = String(err);
  }

  return {
    message: msg,
    code,
    raw,
  };
}

/**
 * Resample Float32 audio samples to 16,000 Hz Int16 PCM mono.
 */
function downsampleTo16k(input: Float32Array, inputSampleRate: number): Int16Array {
  if (inputSampleRate === 16000) {
    const output = new Int16Array(input.length);
    for (let i = 0; i < input.length; i++) {
      const s = Math.max(-1, Math.min(1, input[i] ?? 0));
      output[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
    }
    return output;
  }
  const ratio = inputSampleRate / 16000;
  const newLength = Math.round(input.length / ratio);
  const output = new Int16Array(newLength);
  for (let i = 0; i < newLength; i++) {
    const inputIndex = Math.min(Math.round(i * ratio), input.length - 1);
    const s = Math.max(-1, Math.min(1, input[inputIndex] ?? 0));
    output[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
  }
  return output;
}

/**
 * Convert Int16Array PCM samples to a base64 string.
 */
function pcmToBase64(pcmData: Int16Array): string {
  const bytes = new Uint8Array(pcmData.buffer, pcmData.byteOffset, pcmData.byteLength);
  let binary = "";
  const len = bytes.byteLength;
  const chunkSize = 8192;
  for (let i = 0; i < len; i += chunkSize) {
    const chunk = bytes.subarray(i, Math.min(i + chunkSize, len));
    binary += String.fromCharCode.apply(null, chunk as unknown as number[]);
  }
  return btoa(binary);
}

/**
 * Decode a base64 string of 16-bit PCM little-endian samples into an Int16Array.
 */
function base64ToInt16(base64: string): Int16Array {
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Int16Array(bytes.buffer, bytes.byteOffset, Math.floor(len / 2));
}

export function useRealtimeVoice() {
  const [status, setStatus] = useState<VoiceStatus>("idle");
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [micVolume, setMicVolume] = useState<number>(0);
  const [aiVolume, setAiVolume] = useState<number>(0);
  const [messages, setMessages] = useState<VoiceMessage[]>([]);
  const [liveUserText, setLiveUserText] = useState<string>("");
  const [liveAiText, setLiveAiText] = useState<string>("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [errorDetails, setErrorDetails] = useState<VoiceErrorDetails | null>(null);

  // Quota & Countdown limits
  const [timeRemaining, setTimeRemaining] = useState<number>(DEFAULT_SESSION_DURATION);
  const [remainingSessionsToday, setRemainingSessionsToday] = useState<number>(DEFAULT_MAX_SESSIONS_PER_DAY);
  const [maxSessionsPerDay, setMaxSessionsPerDay] = useState<number>(DEFAULT_MAX_SESSIONS_PER_DAY);
  const [isQuotaExceeded, setIsQuotaExceeded] = useState<boolean>(false);

  // Audio & WebSocket refs
  const wsRef = useRef<WebSocket | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const inputAudioCtxRef = useRef<AudioContext | null>(null);
  const outputAudioCtxRef = useRef<AudioContext | null>(null);
  const scriptProcessorRef = useRef<ScriptProcessorNode | null>(null);
  const micAnalyserRef = useRef<AnalyserNode | null>(null);
  const aiAnalyserRef = useRef<AnalyserNode | null>(null);
  const aiGainRef = useRef<GainNode | null>(null);
  const animFrameRef = useRef<number | null>(null);

  // Audio playback queue scheduling
  const scheduledSourcesRef = useRef<AudioBufferSourceNode[]>([]);
  const nextScheduledTimeRef = useRef<number>(0);
  const isMutedRef = useRef<boolean>(false);
  isMutedRef.current = isMuted;

  // Active AI turn text buffer
  const liveAiAccumulatorRef = useRef<string>("");

  // 5-minute countdown timer ref
  const countdownTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Audio volume metering loop
  const startVolumeAnalysis = useCallback((micAnalyser: AnalyserNode, aiAnalyser: AnalyserNode) => {
    const micData = new Uint8Array(micAnalyser.fftSize);
    const aiData = new Uint8Array(aiAnalyser.fftSize);

    const updateMeter = () => {
      // 1. User Mic Volume
      micAnalyser.getByteTimeDomainData(micData);
      let micSum = 0;
      for (let i = 0; i < micData.length; i++) {
        const sample = micData[i] ?? 128;
        const val = (sample - 128) / 128;
        micSum += val * val;
      }
      const micRms = Math.sqrt(micSum / micData.length);
      const normalizedMic = Math.min(1, micRms * 5.0);
      setMicVolume(normalizedMic);

      // 2. AI Audio Volume
      aiAnalyser.getByteTimeDomainData(aiData);
      let aiSum = 0;
      for (let i = 0; i < aiData.length; i++) {
        const sample = aiData[i] ?? 128;
        const val = (sample - 128) / 128;
        aiSum += val * val;
      }
      const aiRms = Math.sqrt(aiSum / aiData.length);
      const normalizedAi = Math.min(1, aiRms * 4.5);
      setAiVolume(normalizedAi);

      animFrameRef.current = requestAnimationFrame(updateMeter);
    };

    updateMeter();
  }, []);

  // Stop all playing and queued AI audio buffers (for barge-in interruption)
  const stopAllAiAudio = useCallback(() => {
    scheduledSourcesRef.current.forEach((src) => {
      try {
        src.stop();
        src.disconnect();
      } catch {
        // Source might already have finished
      }
    });
    scheduledSourcesRef.current = [];
    if (outputAudioCtxRef.current) {
      nextScheduledTimeRef.current = outputAudioCtxRef.current.currentTime;
    } else {
      nextScheduledTimeRef.current = 0;
    }
  }, []);

  // Comprehensive resource cleanup
  const cleanup = useCallback(() => {
    if (countdownTimerRef.current) {
      clearInterval(countdownTimerRef.current);
      countdownTimerRef.current = null;
    }

    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }

    stopAllAiAudio();

    if (wsRef.current) {
      try {
        wsRef.current.close();
      } catch {
        // Ignore close error
      }
      wsRef.current = null;
    }

    if (scriptProcessorRef.current) {
      scriptProcessorRef.current.disconnect();
      scriptProcessorRef.current = null;
    }

    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => track.stop());
      localStreamRef.current = null;
    }

    if (inputAudioCtxRef.current && inputAudioCtxRef.current.state !== "closed") {
      inputAudioCtxRef.current.close().catch(() => {});
      inputAudioCtxRef.current = null;
    }

    if (outputAudioCtxRef.current && outputAudioCtxRef.current.state !== "closed") {
      outputAudioCtxRef.current.close().catch(() => {});
      outputAudioCtxRef.current = null;
    }

    setMicVolume(0);
    setAiVolume(0);
  }, [stopAllAiAudio]);

  // Handle incoming Gemini Live WebSocket events
  const handleServerMessage = useCallback((msg: any) => {
    // 1. Setup Complete
    if (msg.setupComplete) {
      setStatus("listening");
      return;
    }

    // 2. Server Content (Model Turn, Interruption, Audio Chunks)
    if (msg.serverContent) {
      const serverContent = msg.serverContent;

      // Handle Barge-in / Interruption
      if (serverContent.interrupted) {
        stopAllAiAudio();
        setStatus("listening");
        liveAiAccumulatorRef.current = "";
        setLiveAiText("");
        return;
      }

      // Handle Model Turn Parts (Audio & Text)
      if (serverContent.modelTurn && Array.isArray(serverContent.modelTurn.parts)) {
        for (const part of serverContent.modelTurn.parts) {
          // Live Text Transcript Chunk
          if (part.text) {
            liveAiAccumulatorRef.current += part.text;
            setLiveAiText(liveAiAccumulatorRef.current);
          }

          // Real-time Audio Playback (PCM 24kHz)
          if (part.inlineData && part.inlineData.data) {
            const outCtx = outputAudioCtxRef.current;
            if (outCtx) {
              try {
                if (outCtx.state === "suspended") {
                  outCtx.resume().catch(() => {});
                }

                const pcm16 = base64ToInt16(part.inlineData.data);
                if (pcm16.length > 0) {
                  const audioBuffer = outCtx.createBuffer(1, pcm16.length, 24000);
                  const channelData = audioBuffer.getChannelData(0);
                  for (let i = 0; i < pcm16.length; i++) {
                    const sample = pcm16[i] ?? 0;
                    channelData[i] = sample / 32768.0;
                  }

                  const source = outCtx.createBufferSource();
                  source.buffer = audioBuffer;

                  if (aiGainRef.current) {
                    source.connect(aiGainRef.current);
                  } else {
                    source.connect(outCtx.destination);
                  }

                  const curTime = outCtx.currentTime;
                  const startTime = Math.max(curTime, nextScheduledTimeRef.current);
                  source.start(startTime);
                  nextScheduledTimeRef.current = startTime + audioBuffer.duration;
                  scheduledSourcesRef.current.push(source);

                  setStatus("speaking");

                  source.onended = () => {
                    // Check if all scheduled audio has finished
                    if (
                      outputAudioCtxRef.current &&
                      outputAudioCtxRef.current.currentTime >= nextScheduledTimeRef.current - 0.05
                    ) {
                      setStatus("listening");
                    }
                  };
                }
              } catch (playErr) {
                console.error("Audio buffer playback error:", playErr);
              }
            }
          }
        }
      }

      // Turn Complete
      if (serverContent.turnComplete) {
        const fullText = liveAiAccumulatorRef.current.trim();
        if (fullText) {
          setMessages((prev) => [
            ...prev,
            {
              id: "msg-" + Date.now(),
              sender: "assistant",
              text: fullText,
              timestamp: Date.now(),
            },
          ]);
          liveAiAccumulatorRef.current = "";
          setLiveAiText("");
        }
      }
    }
  }, [stopAllAiAudio]);

  // Start real-time voice conversation
  const startConversation = useCallback(
    async (customApiKey?: string) => {
      try {
        cleanup();
        setErrorMessage(null);
        setErrorDetails(null);
        setStatus("connecting");
        setTimeRemaining(DEFAULT_SESSION_DURATION);

        // 1. Request microphone permission early
        let stream: MediaStream;
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            audio: {
              echoCancellation: true,
              noiseSuppression: true,
              autoGainControl: true,
            },
          });
        } catch (micErr: unknown) {
          console.error("Microphone access error:", micErr);
          setStatus("error");
          const friendlyMsg =
            "Izin mikrofon diperlukan untuk menggunakan Knowly Voice Assistant. Silakan aktifkan izin mikrofon di browser Anda.";
          setErrorMessage(friendlyMsg);
          setErrorDetails({
            message: friendlyMsg,
            code: "MIC_PERMISSION_DENIED",
            raw: String(micErr),
          });
          return;
        }
        localStreamRef.current = stream;

        // 2. Fetch Ephemeral Auth Token from backend
        const sessionHeaders: HeadersInit = { "Content-Type": "application/json" };
        if (customApiKey?.trim()) {
          sessionHeaders["x-gemini-api-key"] = customApiKey.trim();
        }

        const sessionRes = await fetch("/api/v1/voice/session", {
          method: "POST",
          headers: sessionHeaders,
          body: JSON.stringify({
            apiKey: customApiKey?.trim() || undefined,
            provider: "gemini",
          }),
        });

        if (!sessionRes.ok) {
          const errJson = await sessionRes.json().catch(() => null);
          const friendlyMsg = getErrorMessage(errJson);
          const details = getErrorDetails(errJson || { status: sessionRes.status });

          if (sessionRes.status === 429) {
            setIsQuotaExceeded(true);
            setRemainingSessionsToday(0);
          }

          setErrorMessage(friendlyMsg);
          setErrorDetails(details);
          throw new Error(friendlyMsg);
        }

        const sessionData = await sessionRes.json();
        const ephemeralToken = sessionData.token || sessionData.client_secret;
        const maxDuration = sessionData.max_duration_seconds || DEFAULT_SESSION_DURATION;
        const remaining = sessionData.remaining_sessions_today ?? 2;
        const maxSessions = sessionData.max_sessions_per_day ?? DEFAULT_MAX_SESSIONS_PER_DAY;

        setRemainingSessionsToday(remaining);
        setMaxSessionsPerDay(maxSessions);
        setTimeRemaining(maxDuration);

        if (!ephemeralToken) {
          throw new Error("Server tidak mengembalikan ephemeral token yang valid.");
        }

        // 3. Setup Web Audio API Contexts
        const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
        const inputCtx = new AudioContextClass();
        const outCtx = new AudioContextClass({ sampleRate: 24000 });
        inputAudioCtxRef.current = inputCtx;
        outputAudioCtxRef.current = outCtx;

        if (inputCtx.state === "suspended") {
          await inputCtx.resume();
        }
        if (outCtx.state === "suspended") {
          await outCtx.resume();
        }

        // 4. Setup Audio Nodes & Volume Analysers
        const micSource = inputCtx.createMediaStreamSource(stream);
        const micAnalyser = inputCtx.createAnalyser();
        micAnalyser.fftSize = 256;
        micAnalyserRef.current = micAnalyser;
        micSource.connect(micAnalyser);

        const aiAnalyser = outCtx.createAnalyser();
        aiAnalyser.fftSize = 256;
        aiAnalyserRef.current = aiAnalyser;

        const aiGain = outCtx.createGain();
        aiGain.gain.value = 1.0;
        aiGainRef.current = aiGain;
        aiGain.connect(aiAnalyser);
        aiAnalyser.connect(outCtx.destination);

        // 5. Connect to Gemini Live WebSocket Endpoint
        const wsUrl = `wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContentConstrained?access_token=${encodeURIComponent(
          ephemeralToken
        )}`;
        const ws = new WebSocket(wsUrl);
        wsRef.current = ws;

        ws.onopen = () => {
          setStatus("connected");

          // Send initial Setup message
          const setupMsg = {
            setup: {
              model: sessionData.model || "models/gemini-2.0-flash-exp",
              generationConfig: {
                responseModalities: ["AUDIO"],
                speechConfig: {
                  voiceConfig: {
                    prebuiltVoiceConfig: {
                      voiceName: sessionData.voice || "Aoede",
                    },
                  },
                },
              },
              systemInstruction: {
                parts: [
                  {
                    text:
                      "Anda adalah Knowly AI Voice Assistant, asisten kecerdasan dokumen dan riset yang ramah, responsif, dan cerdas, dikembangkan oleh Rayyan Fathan Addani. " +
                      "Berbicaralah dalam bahasa Indonesia yang santun, alami, dan tidak terlalu formal. " +
                      "Berikan jawaban yang ringkas, padat, dan langsung ke inti permasalahan karena ini adalah percakapan suara langsung dua arah. " +
                      "Jangan mengarang jawaban jika tidak yakin; katakan secara jujur dan tawarkan bantuan lain seputar Knowly AI.",
                  },
                ],
              },
            },
          };
          ws.send(JSON.stringify(setupMsg));

          // 6. Setup Audio Worklet / ScriptProcessor for 16kHz PCM streaming
          const processor = inputCtx.createScriptProcessor(4096, 1, 1);
          scriptProcessorRef.current = processor;

          processor.onaudioprocess = (e) => {
            if (
              isMutedRef.current ||
              !wsRef.current ||
              wsRef.current.readyState !== WebSocket.OPEN
            ) {
              return;
            }
            const inputData = e.inputBuffer.getChannelData(0);
            const pcm16 = downsampleTo16k(inputData, inputCtx.sampleRate);
            if (pcm16.length === 0) return;

            const base64Data = pcmToBase64(pcm16);
            wsRef.current.send(
              JSON.stringify({
                realtimeInput: {
                  mediaChunks: [
                    {
                      mimeType: "audio/pcm;rate=16000",
                      data: base64Data,
                    },
                  ],
                },
              })
            );
          };

          micSource.connect(processor);
          processor.connect(inputCtx.destination);

          // 7. Start Volume Visualizer Meter
          startVolumeAnalysis(micAnalyser, aiAnalyser);

          // 8. Start 5-minute Countdown Timer (300 seconds)
          let secondsLeft = maxDuration;
          if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
          countdownTimerRef.current = setInterval(() => {
            secondsLeft -= 1;
            setTimeRemaining(secondsLeft);
            if (secondsLeft <= 0) {
              if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
              cleanup();
              setStatus("idle");
              setErrorMessage("Sesi percakapan 5 menit telah berakhir. Silakan mulai sesi baru.");
            }
          }, 1000);
        };

        ws.onmessage = async (event) => {
          try {
            let raw = event.data;
            if (raw instanceof Blob) {
              raw = await raw.text();
            }
            const msg = JSON.parse(raw);
            handleServerMessage(msg);
          } catch (parseErr) {
            console.error("Gemini Live WebSocket parse error:", parseErr);
          }
        };

        ws.onerror = (e) => {
          console.error("Gemini Live WebSocket error:", e);
        };

        ws.onclose = (e) => {
          if (status !== "idle" && status !== "error") {
            if (e.code !== 1000) {
              const friendly = e.reason || "Koneksi Gemini Live ditutup. Silakan mulai ulang percakapan.";
              setErrorMessage(friendly);
              setErrorDetails({
                message: friendly,
                code: `WS_CLOSE_${e.code}`,
                raw: `WebSocket closed with code ${e.code}, reason: ${e.reason || "none"}`,
              });
              setStatus("error");
            } else {
              setStatus("idle");
            }
          }
          cleanup();
        };
      } catch (err: unknown) {
        cleanup();
        setStatus("error");
        const friendlyMsg = getErrorMessage(err);
        const details = getErrorDetails(err);
        setErrorMessage(friendlyMsg);
        setErrorDetails(details);
        console.error("Gemini Voice Assistant Connection Error:", err);
      }
    },
    [cleanup, handleServerMessage, startVolumeAnalysis, status]
  );

  // End conversation cleanly
  const endConversation = useCallback(() => {
    cleanup();
    setStatus("idle");
    setLiveUserText("");
    setLiveAiText("");
  }, [cleanup]);

  // Toggle Mute
  const toggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      if (localStreamRef.current) {
        localStreamRef.current.getAudioTracks().forEach((track) => {
          track.enabled = !next;
        });
      }
      return next;
    });
  }, []);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      cleanup();
    };
  }, [cleanup]);

  return {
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
    clearError: () => {
      setErrorMessage(null);
      setErrorDetails(null);
    },
  };
}
