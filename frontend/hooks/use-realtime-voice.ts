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

export function useRealtimeVoice() {
  const [status, setStatus] = useState<VoiceStatus>("idle");
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [micVolume, setMicVolume] = useState<number>(0);
  const [aiVolume, setAiVolume] = useState<number>(0);
  const [messages, setMessages] = useState<VoiceMessage[]>([]);
  const [liveUserText, setLiveUserText] = useState<string>("");
  const [liveAiText, setLiveAiText] = useState<string>("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // References for WebRTC and Audio objects
  const peerConnectionRef = useRef<RTCPeerConnection | null>(null);
  const dataChannelRef = useRef<RTCDataChannel | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const remoteAudioRef = useRef<HTMLAudioElement | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const micAnalyserRef = useRef<AnalyserNode | null>(null);
  const aiAnalyserRef = useRef<AnalyserNode | null>(null);
  const animFrameRef = useRef<number | null>(null);

  // Active assistant response tracker for barge-in / interruption
  const isAiSpeakingRef = useRef<boolean>(false);

  // Audio frequency / volume meter loop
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
      const normalizedMic = Math.min(1, micRms * 4.5);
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

  // Comprehensive resource cleanup
  const cleanup = useCallback(() => {
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }

    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => track.stop());
      localStreamRef.current = null;
    }

    if (dataChannelRef.current) {
      dataChannelRef.current.close();
      dataChannelRef.current = null;
    }

    if (peerConnectionRef.current) {
      peerConnectionRef.current.close();
      peerConnectionRef.current = null;
    }

    if (remoteAudioRef.current) {
      remoteAudioRef.current.pause();
      remoteAudioRef.current.srcObject = null;
      remoteAudioRef.current.remove();
      remoteAudioRef.current = null;
    }

    if (audioContextRef.current && audioContextRef.current.state !== "closed") {
      audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }

    setMicVolume(0);
    setAiVolume(0);
    isAiSpeakingRef.current = false;
  }, []);

  // Toggle Mute
  const toggleMute = useCallback(() => {
    if (localStreamRef.current) {
      const audioTracks = localStreamRef.current.getAudioTracks();
      const firstTrack = audioTracks[0];
      if (firstTrack) {
        const nextState = !firstTrack.enabled;
        firstTrack.enabled = nextState;
        setIsMuted(!nextState);
      }
    }
  }, []);

  // Handle OpenAI Realtime Server Events
  const handleServerEvent = useCallback((event: Record<string, unknown>) => {
    const type = event.type as string;

    switch (type) {
      // 1. User starts speaking (Detected by server-side VAD)
      case "input_audio_buffer.speech_started": {
        setStatus("listening");
        // BARGE-IN / INTERRUPTION:
        // When user speaks while AI is answering, immediately silence local AI audio
        if (remoteAudioRef.current && isAiSpeakingRef.current) {
          remoteAudioRef.current.pause();
          remoteAudioRef.current.currentTime = 0;
        }
        isAiSpeakingRef.current = false;
        break;
      }

      // 2. User stops speaking
      case "input_audio_buffer.speech_stopped": {
        setStatus("thinking");
        break;
      }

      // 3. User speech transcript completed
      case "conversation.item.input_audio_transcription.completed": {
        const transcript = (event.transcript as string) || "";
        if (transcript.trim()) {
          setMessages((prev) => [
            ...prev,
            {
              id: "user-" + Date.now() + "-" + Math.random().toString(36).slice(2, 6),
              sender: "user",
              text: transcript.trim(),
              timestamp: Date.now(),
            },
          ]);
          setLiveUserText("");
        }
        break;
      }

      // 4. AI streaming text delta
      case "response.audio_transcript.delta": {
        const delta = (event.delta as string) || "";
        setLiveAiText((prev) => prev + delta);
        break;
      }

      // 5. AI streaming audio delta -> AI is actively speaking
      case "response.audio.delta": {
        if (!isAiSpeakingRef.current) {
          isAiSpeakingRef.current = true;
          if (remoteAudioRef.current && remoteAudioRef.current.paused) {
            remoteAudioRef.current.play().catch(() => {});
          }
        }
        setStatus("speaking");
        break;
      }

      // 6. AI finished current utterance
      case "response.audio_transcript.done": {
        const transcript = (event.transcript as string) || "";
        if (transcript.trim()) {
          setMessages((prev) => [
            ...prev,
            {
              id: "ai-" + Date.now() + "-" + Math.random().toString(36).slice(2, 6),
              sender: "assistant",
              text: transcript.trim(),
              timestamp: Date.now(),
            },
          ]);
        }
        setLiveAiText("");
        break;
      }

      // 7. Full response cycle finished
      case "response.done": {
        isAiSpeakingRef.current = false;
        setStatus("connected");
        break;
      }

      // 8. Error from OpenAI
      case "error": {
        const errObj = event.error as Record<string, unknown> | undefined;
        const msg = (errObj?.message as string) || "Terjadi kendala pada OpenAI Realtime.";
        console.error("OpenAI Realtime error event:", event);
        setErrorMessage(msg);
        break;
      }

      default:
        break;
    }
  }, []);

  // Start Realtime WebRTC Conversation
  const startConversation = useCallback(async (customApiKey?: string) => {
    cleanup();
    setErrorMessage(null);
    setStatus("connecting");

    try {
      // 1. Verify Browser Support
      if (typeof window === "undefined" || !navigator?.mediaDevices?.getUserMedia) {
        throw new Error("Browser Anda belum mendukung WebRTC atau akses mikrofon.");
      }

      // 2. Request Microphone Access
      let localStream: MediaStream;
      try {
        localStream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        });
        localStreamRef.current = localStream;
      } catch (micErr: unknown) {
        const errName = (micErr as Error)?.name || "";
        if (errName === "NotAllowedError" || errName === "PermissionDeniedError") {
          throw new Error("Izin mikrofon ditolak. Berikan izin mikrofon pada browser Anda untuk berbicara dengan AI.");
        }
        if (errName === "NotFoundError" || errName === "DevicesNotFoundError") {
          throw new Error("Mikrofon tidak ditemukan pada perangkat Anda. Sambungkan mikrofon dan coba lagi.");
        }
        throw new Error("Gagal mengakses mikrofon: " + ((micErr as Error)?.message || ""));
      }

      // 3. Request Ephemeral Client Secret from Backend
      const userKey =
        customApiKey?.trim() ||
        (typeof window !== "undefined" ? localStorage.getItem("knowly_openai_api_key") || "" : "");

      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (userKey) {
        headers["x-openai-api-key"] = userKey;
      }

      let sessionRes = await fetch("/api/v1/voice/session", {
        method: "POST",
        headers,
        body: JSON.stringify(userKey ? { apiKey: userKey } : {}),
      });

      if (!sessionRes.ok) {
        let errorMsg = `Gagal memulai sesi suara (${sessionRes.status}).`;
        try {
          const errJson = await sessionRes.json();
          if (typeof errJson.error === "string") {
            errorMsg = errJson.error;
          } else if (errJson.error && typeof errJson.error.message === "string") {
            errorMsg = errJson.error.message;
          } else if (typeof errJson.detail === "string") {
            errorMsg = errJson.detail;
          } else if (errJson.detail && typeof errJson.detail.message === "string") {
            errorMsg = errJson.detail.message;
          } else if (Array.isArray(errJson.detail)) {
            errorMsg = errJson.detail.map((d: any) => d.msg || JSON.stringify(d)).join(", ");
          } else if (typeof errJson.message === "string") {
            errorMsg = errJson.message;
          }
        } catch {
          const errText = await sessionRes.text().catch(() => "");
          if (errText) errorMsg = errText;
        }
        throw new Error(errorMsg);
      }

      const sessionData = await sessionRes.json();
      const ephemeralKey = sessionData.client_secret;
      const model = sessionData.model || "gpt-4o-realtime-preview-2024-12-17";

      if (!ephemeralKey) {
        throw new Error("Server tidak mengembalikan ephemeral client secret.");
      }

      // 4. Create WebRTC PeerConnection
      const pc = new RTCPeerConnection();
      peerConnectionRef.current = pc;

      // 5. Setup AudioContext and Audio Nodes for Visualization
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const audioCtx = new AudioCtx();
      audioContextRef.current = audioCtx;

      const micSource = audioCtx.createMediaStreamSource(localStream);
      const micAnalyser = audioCtx.createAnalyser();
      micAnalyser.fftSize = 256;
      micSource.connect(micAnalyser);
      micAnalyserRef.current = micAnalyser;

      const aiAnalyser = audioCtx.createAnalyser();
      aiAnalyser.fftSize = 256;
      aiAnalyserRef.current = aiAnalyser;

      // 6. Setup Remote Audio Output
      const remoteAudio = document.createElement("audio");
      remoteAudio.autoplay = true;
      remoteAudioRef.current = remoteAudio;

      pc.ontrack = (event) => {
        const remoteStream = event.streams[0];
        if (!remoteStream) return;
        remoteAudio.srcObject = remoteStream;

        // Connect remote stream to AI audio analyzer for visualizer
        try {
          const aiSource = audioCtx.createMediaStreamSource(remoteStream);
          aiSource.connect(aiAnalyser);
        } catch (e) {
          console.warn("Could not connect remote stream to analyser:", e);
        }
      };

      // 7. Add local audio tracks to peer connection
      localStream.getAudioTracks().forEach((track) => pc.addTrack(track, localStream));

      // 8. Create Data Channel for Realtime Events
      const dc = pc.createDataChannel("oai-events");
      dataChannelRef.current = dc;

      dc.onopen = () => {
        setStatus("connected");
      };

      dc.onclose = () => {
        setStatus("idle");
      };

      dc.onerror = (e) => {
        console.error("Data channel error:", e);
      };

      dc.onmessage = (e) => {
        try {
          const parsed = JSON.parse(e.data);
          handleServerEvent(parsed);
        } catch (parseErr) {
          console.error("Failed to parse realtime event:", parseErr);
        }
      };

      // 9. PeerConnection Connection State Listener
      pc.onconnectionstatechange = () => {
        if (pc.connectionState === "connected") {
          setStatus("connected");
        } else if (pc.connectionState === "failed" || pc.connectionState === "disconnected") {
          setErrorMessage("Koneksi audio terputus. Silakan mulai ulang percakapan.");
          cleanup();
          setStatus("error");
        }
      };

      // 10. Create WebRTC SDP Offer
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);

      // 11. Send Offer to OpenAI Realtime Endpoint
      const sdpRes = await fetch(`https://api.openai.com/v1/realtime?model=${model}`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${ephemeralKey}`,
          "Content-Type": "application/sdp",
        },
        body: offer.sdp,
      });

      if (!sdpRes.ok) {
        const sdpErr = await sdpRes.text().catch(() => "");
        console.error("OpenAI WebRTC SDP Answer Error:", sdpRes.status, sdpErr);
        throw new Error(`OpenAI WebRTC handshake gagal (${sdpRes.status}).`);
      }

      const answerSdp = await sdpRes.text();
      await pc.setRemoteDescription({ type: "answer", sdp: answerSdp });

      // 12. Start audio visualizer animation loop
      startVolumeAnalysis(micAnalyser, aiAnalyser);
    } catch (err: unknown) {
      cleanup();
      setStatus("error");
      let msg = "Gagal menghubungkan ke Voice Assistant.";
      if (err instanceof Error) {
        msg = err.message;
      } else if (typeof err === "string") {
        msg = err;
      } else if (err && typeof err === "object") {
        msg = (err as Record<string, unknown>).message as string || (err as Record<string, unknown>).error as string || JSON.stringify(err);
      }
      if (msg === "[object Object]" || !msg || !msg.trim()) {
        msg = "OPENAI_API_KEY belum dikonfigurasi di server. Silakan masukkan OpenAI API Key Anda untuk memulai.";
      }
      setErrorMessage(msg);
      console.error("Voice Assistant Connection Error:", err);
    }
  }, [cleanup, handleServerEvent, startVolumeAnalysis]);

  // End conversation cleanly
  const endConversation = useCallback(() => {
    cleanup();
    setStatus("idle");
    setLiveUserText("");
    setLiveAiText("");
  }, [cleanup]);

  // Clean on unmount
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
    startConversation,
    endConversation,
    toggleMute,
    clearError: () => setErrorMessage(null),
  };
}
