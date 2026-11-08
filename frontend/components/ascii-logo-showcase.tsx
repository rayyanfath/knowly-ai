"use client";

import { useEffect, useRef } from "react";
import { ASCII_CELLS, CELL_HEIGHT, CELL_WIDTH } from "./ascii-logo-cells";

const GLYPHS =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789@#$%&*!?=+-~<>{}[]";

function getRandomGlyph(): string {
  return GLYPHS[Math.floor(Math.random() * GLYPHS.length)] ?? "K";
}

// Scale factor to make the ASCII logo larger and more prominent
const LOGO_SCALE = 1.35;

export function AsciiLogoShowcase() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mouseRef = useRef<{ x: number; y: number; active: boolean }>({
    x: -9999,
    y: -9999,
    active: false,
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Calculate content bounding box with enlarged scale
    const minX = Math.min(...ASCII_CELLS.map((c) => c[0]));
    const maxX = Math.max(...ASCII_CELLS.map((c) => c[0]));
    const minY = Math.min(...ASCII_CELLS.map((c) => c[1]));
    const maxY = Math.max(...ASCII_CELLS.map((c) => c[1]));

    const contentW = (maxX - minX + CELL_WIDTH) * LOGO_SCALE;
    const contentH = (maxY - minY + CELL_HEIGHT) * LOGO_SCALE;

    // Canvas internal logical size with padding
    const paddingX = 48;
    const paddingY = 36;
    const logicalW = Math.round(contentW + paddingX * 2);
    const logicalH = Math.round(contentH + paddingY * 2);

    // Set high-DPI resolution for razor-sharp rendering
    const dpr = Math.min(window.devicePixelRatio || 2, 2.5);
    canvas.width = Math.round(logicalW * dpr);
    canvas.height = Math.round(logicalH * dpr);
    canvas.style.width = "100%";
    canvas.style.maxWidth = `${logicalW}px`;
    canvas.style.height = "auto";
    canvas.style.aspectRatio = `${logicalW} / ${logicalH}`;

    // Array holding current character for each cell
    const currentChars: string[] = ASCII_CELLS.map(() => getRandomGlyph());

    let animationFrameId: number;
    let lastTick = performance.now();
    const scrambleInterval = 1000 / 20; // 20 fps scramble rate

    const fontSize = Math.round(11 * LOGO_SCALE); // ~15px bold characters
    const fontString = `bold ${fontSize}px Consolas, Monaco, 'Courier New', monospace`;

    const render = (now: number) => {
      const elapsed = now - lastTick;
      const shouldScramble = elapsed >= scrambleInterval;

      if (shouldScramble) {
        lastTick = now;

        // Scramble ~16% of cells randomly on every tick
        const scrambleCount = Math.floor(ASCII_CELLS.length * 0.16);
        for (let i = 0; i < scrambleCount; i++) {
          const idx = Math.floor(Math.random() * ASCII_CELLS.length);
          if (idx >= 0 && idx < currentChars.length) {
            currentChars[idx] = getRandomGlyph();
          }
        }
      }

      // Check mouse interaction: scramble cells near cursor
      const mouse = mouseRef.current;
      if (mouse.active) {
        const rect = canvas.getBoundingClientRect();
        const scaleX = logicalW / rect.width;
        const scaleY = logicalH / rect.height;
        const canvasMouseX = (mouse.x - rect.left) * scaleX;
        const canvasMouseY = (mouse.y - rect.top) * scaleY;

        for (let i = 0; i < ASCII_CELLS.length; i++) {
          const cell = ASCII_CELLS[i];
          if (!cell) continue;
          const [cx, cy] = cell;
          const drawX = (cx - minX) * LOGO_SCALE + paddingX;
          const drawY = (cy - minY) * LOGO_SCALE + paddingY;
          const dist = Math.hypot(canvasMouseX - drawX, canvasMouseY - drawY);
          if (dist < 85) {
            currentChars[i] = getRandomGlyph();
          }
        }
      }

      // Draw canvas
      ctx.save();
      ctx.scale(dpr, dpr);

      // Clear with white background
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, logicalW, logicalH);

      // Render crisp black monospace characters
      ctx.font = fontString;
      ctx.textBaseline = "top";

      for (let i = 0; i < ASCII_CELLS.length; i++) {
        const cell = ASCII_CELLS[i];
        if (!cell) continue;
        const [cx, cy] = cell;
        const drawX = (cx - minX) * LOGO_SCALE + paddingX;
        const drawY = (cy - minY) * LOGO_SCALE + paddingY;

        // Interactive cursor highlight
        if (mouse.active) {
          const rect = canvas.getBoundingClientRect();
          const scaleX = logicalW / rect.width;
          const scaleY = logicalH / rect.height;
          const canvasMouseX = (mouse.x - rect.left) * scaleX;
          const canvasMouseY = (mouse.y - rect.top) * scaleY;
          const dist = Math.hypot(canvasMouseX - drawX, canvasMouseY - drawY);

          if (dist < 60) {
            ctx.fillStyle = "#d97706"; // Amber glow near cursor
          } else {
            ctx.fillStyle = "#09090b"; // Deep black
          }
        } else {
          ctx.fillStyle = "#09090b"; // Deep black
        }

        const ch = currentChars[i] ?? "K";
        ctx.fillText(ch, drawX, drawY);
      }

      ctx.restore();

      animationFrameId = requestAnimationFrame(render);
    };

    animationFrameId = requestAnimationFrame(render);

    const handleMouseMove = (e: MouseEvent) => {
      mouseRef.current = {
        x: e.clientX,
        y: e.clientY,
        active: true,
      };
    };

    const handleMouseLeave = () => {
      mouseRef.current.active = false;
    };

    window.addEventListener("mousemove", handleMouseMove);
    canvas.addEventListener("mouseleave", handleMouseLeave);

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener("mousemove", handleMouseMove);
      canvas.removeEventListener("mouseleave", handleMouseLeave);
    };
  }, []);

  return (
    <section
      aria-label="Knowly AI ASCII Logo Showcase"
      className="relative flex w-full shrink-0 items-center justify-center bg-white py-16 sm:py-24 lg:py-28 px-6 overflow-hidden select-none border-t border-[#eaecf0]"
    >
      <div className="relative flex w-full max-w-[1400px] items-center justify-center">
        <canvas
          ref={canvasRef}
          className="w-full h-auto cursor-default"
        />
        <span className="sr-only">Knowly AI ASCII Art Animated Logo</span>
      </div>
    </section>
  );
}
