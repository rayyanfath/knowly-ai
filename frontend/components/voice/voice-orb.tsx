"use client";

import { useEffect, useRef } from "react";
import type { VoiceStatus } from "@/hooks/use-realtime-voice";

interface VoiceOrbProps {
  status: VoiceStatus;
  micVolume: number;
  aiVolume: number;
  size?: number;
}

export function VoiceOrb({ status, micVolume, aiVolume, size = 260 }: VoiceOrbProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const timeRef = useRef<number>(0);
  const smoothedMicRef = useRef<number>(0);
  const smoothedAiRef = useRef<number>(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId: number;
    const dpr = typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.scale(dpr, dpr);

    const render = () => {
      timeRef.current += 0.025;
      const t = timeRef.current;

      // Smooth volume transitions with exponential decay
      smoothedMicRef.current += (micVolume - smoothedMicRef.current) * 0.2;
      smoothedAiRef.current += (aiVolume - smoothedAiRef.current) * 0.25;

      const smMic = smoothedMicRef.current;
      const smAi = smoothedAiRef.current;

      ctx.clearRect(0, 0, size, size);

      const cx = size / 2;
      const cy = size / 2;
      const baseRadius = size * 0.24;

      // --- 1. Outer Glow / Field Halo ---
      const outerGlowRadius = baseRadius * (1.4 + (status === "speaking" ? smAi * 0.9 : smMic * 0.6));
      const outerGrad = ctx.createRadialGradient(cx, cy, baseRadius * 0.4, cx, cy, outerGlowRadius);

      if (status === "speaking") {
        outerGrad.addColorStop(0, "rgba(245, 166, 35, 0.45)"); // Amber
        outerGrad.addColorStop(0.5, "rgba(224, 86, 36, 0.2)");
        outerGrad.addColorStop(1, "rgba(245, 166, 35, 0)");
      } else if (status === "listening") {
        outerGrad.addColorStop(0, "rgba(16, 185, 129, 0.45)"); // Emerald
        outerGrad.addColorStop(0.5, "rgba(59, 130, 246, 0.2)");
        outerGrad.addColorStop(1, "rgba(16, 185, 129, 0)");
      } else if (status === "thinking") {
        outerGrad.addColorStop(0, "rgba(139, 92, 246, 0.4)"); // Purple
        outerGrad.addColorStop(0.6, "rgba(59, 130, 246, 0.15)");
        outerGrad.addColorStop(1, "rgba(139, 92, 246, 0)");
      } else if (status === "connecting") {
        outerGrad.addColorStop(0, "rgba(100, 116, 139, 0.35)");
        outerGrad.addColorStop(1, "rgba(100, 116, 139, 0)");
      } else if (status === "error") {
        outerGrad.addColorStop(0, "rgba(180, 35, 24, 0.15)");
        outerGrad.addColorStop(1, "rgba(180, 35, 24, 0)");
      } else {
        // Idle
        const breathe = Math.sin(t * 1.5) * 0.08;
        outerGrad.addColorStop(0, `rgba(24, 24, 27, ${0.15 + breathe})`);
        outerGrad.addColorStop(1, "rgba(24, 24, 27, 0)");
      }

      ctx.fillStyle = outerGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, outerGlowRadius, 0, Math.PI * 2);
      ctx.fill();

      // --- 2. Dynamic Expanding Harmonic Waves (Speaking & Listening) ---
      if (status === "speaking" || status === "listening") {
        const energy = status === "speaking" ? smAi : smMic;
        const waveCount = 3;

        for (let i = 0; i < waveCount; i++) {
          const wavePhase = (t * 2 + i * 1.8) % (Math.PI * 2);
          const waveRadius = baseRadius + (i + 1) * 16 * (1 + energy * 1.4);
          const alpha = Math.max(0, 0.35 - i * 0.1) * (0.3 + energy * 0.8);

          ctx.beginPath();
          ctx.arc(cx, cy, waveRadius, 0, Math.PI * 2);
          ctx.strokeStyle =
            status === "speaking"
              ? `rgba(245, 166, 35, ${alpha})`
              : `rgba(16, 185, 129, ${alpha})`;
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
      }

      // --- 3. Connecting / Thinking Orbital Rings ---
      if (status === "connecting" || status === "thinking") {
        const ringRadius = baseRadius * 1.35;
        const spinSpeed = status === "thinking" ? 3.5 : 1.5;

        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(t * spinSpeed);

        ctx.beginPath();
        ctx.arc(0, 0, ringRadius, 0, Math.PI * 1.2);
        ctx.strokeStyle =
          status === "thinking"
            ? "rgba(139, 92, 246, 0.85)"
            : "rgba(161, 161, 170, 0.6)";
        ctx.lineWidth = 2.5;
        ctx.lineCap = "round";
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(0, 0, ringRadius * 0.85, Math.PI, Math.PI * 2.2);
        ctx.strokeStyle =
          status === "thinking"
            ? "rgba(59, 130, 246, 0.75)"
            : "rgba(161, 161, 170, 0.4)";
        ctx.lineWidth = 2;
        ctx.lineCap = "round";
        ctx.stroke();

        ctx.restore();
      }

      // --- 4. Main Organic Fluid Orb Core ---
      const vertexCount = 64;
      const r = baseRadius * (1 + (status === "speaking" ? smAi * 0.35 : smMic * 0.25));

      ctx.beginPath();
      for (let i = 0; i <= vertexCount; i++) {
        const angle = (i / vertexCount) * Math.PI * 2;

        let deformation = 0;
        if (status === "speaking") {
          deformation =
            Math.sin(angle * 4 + t * 4) * 8 * smAi +
            Math.cos(angle * 6 - t * 3) * 5 * smAi;
        } else if (status === "listening") {
          deformation =
            Math.sin(angle * 3 + t * 3.5) * 6 * smMic +
            Math.cos(angle * 5 - t * 2) * 4 * smMic;
        } else if (status === "thinking") {
          deformation = Math.sin(angle * 5 + t * 5) * 3;
        } else {
          // Idle gentle organic breathing
          deformation = Math.sin(angle * 3 + t * 1.5) * 2;
        }

        const currentR = r + deformation;
        const vx = cx + Math.cos(angle) * currentR;
        const vy = cy + Math.sin(angle) * currentR;

        if (i === 0) {
          ctx.moveTo(vx, vy);
        } else {
          ctx.lineTo(vx, vy);
        }
      }
      ctx.closePath();

      // Fluid Inner Gradient for Core
      const coreGrad = ctx.createRadialGradient(
        cx - r * 0.25,
        cy - r * 0.3,
        r * 0.1,
        cx,
        cy,
        r
      );

      if (status === "speaking") {
        coreGrad.addColorStop(0, "#FFFBEB"); // Bright creamy highlight
        coreGrad.addColorStop(0.3, "#F59E0B"); // Warm Amber
        coreGrad.addColorStop(0.7, "#D97706"); // Amber Orange
        coreGrad.addColorStop(1, "#18181B"); // Dark border transition
      } else if (status === "listening") {
        coreGrad.addColorStop(0, "#ECFDF5");
        coreGrad.addColorStop(0.3, "#10B981"); // Vibrant Emerald
        coreGrad.addColorStop(0.7, "#059669");
        coreGrad.addColorStop(1, "#18181B");
      } else if (status === "thinking") {
        coreGrad.addColorStop(0, "#F5F3FF");
        coreGrad.addColorStop(0.3, "#8B5CF6"); // Purple
        coreGrad.addColorStop(0.7, "#3B82F6"); // Blue
        coreGrad.addColorStop(1, "#18181B");
      } else if (status === "connecting") {
        coreGrad.addColorStop(0, "#F4F4F5");
        coreGrad.addColorStop(0.4, "#71717A");
        coreGrad.addColorStop(1, "#18181B");
      } else {
        // Idle - Sleek Onyx with Gold Tint
        coreGrad.addColorStop(0, "#3F3F46");
        coreGrad.addColorStop(0.5, "#27272A");
        coreGrad.addColorStop(1, "#18181B");
      }

      ctx.fillStyle = coreGrad;
      ctx.fill();

      // --- 5. Inner Highlight Specular Reflection ---
      const specX = cx - r * 0.3;
      const specY = cy - r * 0.35;
      const specRadius = r * 0.35;
      const specGrad = ctx.createRadialGradient(specX, specY, 0, specX, specY, specRadius);
      specGrad.addColorStop(0, "rgba(255, 255, 255, 0.65)");
      specGrad.addColorStop(0.5, "rgba(255, 255, 255, 0.15)");
      specGrad.addColorStop(1, "rgba(255, 255, 255, 0)");

      ctx.fillStyle = specGrad;
      ctx.beginPath();
      ctx.arc(specX, specY, specRadius, 0, Math.PI * 2);
      ctx.fill();

      animId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animId);
    };
  }, [status, micVolume, aiVolume, size]);

  return (
    <div className="relative flex items-center justify-center select-none" style={{ width: size, height: size }}>
      <canvas ref={canvasRef} style={{ width: size, height: size }} className="transition-transform duration-300" />
    </div>
  );
}
