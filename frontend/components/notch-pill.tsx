"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

/**
 * NotchPill Component
 * Dynamic Island / NotchNook style pill for Knowly AI landing page.
 *
 * Distance Detection & Animation logic:
 * - Monitors window mousemove to calculate Euclidean distance to pill bounding box.
 * - Expands when distance < 80px (horizontal expansion precedes height expansion).
 * - Collapses when distance > 120px (hysteresis prevents flickering).
 * - Spring-like cubic-bezier(0.34, 1.56, 0.64, 1) transition.
 * - Content fades in with 120ms delay and blur-to-sharp filter (blur 6px -> 0).
 */
export function NotchPill() {
  const pillRef = useRef<HTMLDivElement>(null);
  const [isExpanded, setIsExpanded] = useState(false);
  const [activeTab, setActiveTab] = useState<"tanya" | "dokumen">("tanya");
  const [isFocused, setIsFocused] = useState(false);
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  // 0. Prefers reduced motion detection
  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    setPrefersReducedMotion(mediaQuery.matches);
    const handler = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mediaQuery.addEventListener("change", handler);
    return () => mediaQuery.removeEventListener("change", handler);
  }, []);

  // 1. Distance Detection (Hysteresis: expand < 80px, collapse > 120px)
  useEffect(() => {
    // Detect touch device to bypass mouse distance detection
    const handleTouchStart = () => setIsTouchDevice(true);
    window.addEventListener("touchstart", handleTouchStart, { once: true });

    const handleMouseMove = (e: MouseEvent) => {
      if (isTouchDevice || isFocused) return;
      if (!pillRef.current) return;

      const rect = pillRef.current.getBoundingClientRect();
      const dx = Math.max(rect.left - e.clientX, 0, e.clientX - rect.right);
      const dy = Math.max(rect.top - e.clientY, 0, e.clientY - rect.bottom);
      const distance = Math.hypot(dx, dy);

      if (!isExpanded && distance < 80) {
        setIsExpanded(true);
      } else if (isExpanded && distance > 120) {
        setIsExpanded(false);
      }
    };

    window.addEventListener("mousemove", handleMouseMove, { passive: true });
    return () => {
      window.removeEventListener("touchstart", handleTouchStart);
      window.removeEventListener("mousemove", handleMouseMove);
    };
  }, [isExpanded, isFocused, isTouchDevice]);

  // 2. Keyboard & Touch Outside Handlers
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsExpanded(false);
        setIsFocused(false);
        pillRef.current?.blur();
      }
    };

    const handleClickOutside = (e: MouseEvent) => {
      if (pillRef.current && !pillRef.current.contains(e.target as Node)) {
        setIsExpanded(false);
        setIsFocused(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("click", handleClickOutside);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("click", handleClickOutside);
    };
  }, []);

  return (
    <div
      ref={pillRef}
      tabIndex={0}
      role="button"
      aria-expanded={isExpanded}
      aria-label="Knowly Dynamic Island Notch"
      onFocus={() => {
        setIsFocused(true);
        setIsExpanded(true);
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) {
          setIsFocused(false);
          setIsExpanded(false);
        }
      }}
      onClick={() => {
        if (isTouchDevice && !isExpanded) {
          setIsExpanded(true);
        }
      }}
      style={{
        fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
        width: isExpanded ? "min(640px, calc(100vw - 24px))" : "160px",
        height: isExpanded ? "150px" : "32px",
        borderRadius: isExpanded ? "0 0 28px 28px" : "0 0 22px 22px",
        backgroundColor: "#0B0B0D",
        boxShadow: isExpanded
          ? "0 12px 40px rgba(0, 0, 0, 0.25)"
          : "0 4px 12px rgba(0, 0, 0, 0.15)",
        // Two-phase spring transition (or 150ms simple fade when prefers-reduced-motion is active)
        transition: prefersReducedMotion
          ? "opacity 150ms ease"
          : isExpanded
          ? "width 420ms cubic-bezier(0.34, 1.56, 0.64, 1), height 450ms cubic-bezier(0.34, 1.56, 0.64, 1) 70ms, border-radius 350ms ease, box-shadow 350ms ease"
          : "height 320ms cubic-bezier(0.34, 1.56, 0.64, 1), width 380ms cubic-bezier(0.34, 1.56, 0.64, 1) 60ms, border-radius 300ms ease, box-shadow 300ms ease",
      }}
      className="fixed top-0 left-1/2 -translate-x-1/2 z-50 text-white overflow-hidden select-none outline-none font-sans cursor-pointer group"
    >
      {/* 1. Collapsed View: Camera Dot & Brand Label */}
      <div
        style={{
          opacity: isExpanded ? 0 : 1,
          transition: "opacity 160ms ease",
          pointerEvents: isExpanded ? "none" : "auto",
        }}
        className="absolute inset-0 flex items-center justify-center gap-2.5 px-3"
      >
        {/* Subtle camera lens dot */}
        <span
          className="h-2 w-2 rounded-full bg-[#1A1A22] ring-1 ring-[#2C2C36] shrink-0"
          aria-hidden="true"
        />
        <span className="text-xs font-semibold tracking-wide text-zinc-300">
          Knowly
        </span>
      </div>

      {/* 2. Expanded View: Tabs, Question, Answer with Blue Citation Chip, Coba Gratis CTA */}
      <div
        role="region"
        aria-label="Contoh Tanya Jawab Dokumen"
        style={{
          opacity: isExpanded ? 1 : 0,
          filter: isExpanded ? "blur(0px)" : "blur(6px)",
          transition: isExpanded
            ? "opacity 240ms ease 120ms, filter 240ms ease 120ms"
            : "opacity 100ms ease, filter 100ms ease",
          pointerEvents: isExpanded ? "auto" : "none",
        }}
        className="flex flex-col justify-between h-full p-4"
      >
        {/* Top Header inside Expanded Pill */}
        <div className="flex items-center justify-between gap-3">
          {/* Two Tabs: Tanya and Dokumen */}
          <div className="flex items-center gap-1 rounded-lg bg-[#18181D] p-0.5 border border-[#22222A]">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setActiveTab("tanya");
              }}
              className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-all ${
                activeTab === "tanya"
                  ? "bg-[#2A2A30] text-white shadow-2xs"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              Tanya
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setActiveTab("dokumen");
              }}
              className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-all ${
                activeTab === "dokumen"
                  ? "bg-[#2A2A30] text-white shadow-2xs"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              Dokumen
            </button>
          </div>

          {/* Right Action: Coba Gratis Link to Login */}
          <Link
            href="/login"
            onClick={(e) => e.stopPropagation()}
            className="rounded-lg bg-[#22222A] hover:bg-[#2E2E38] border border-[#2E2E38] px-3 py-1 text-[11px] font-semibold text-zinc-200 hover:text-white transition-all shadow-2xs"
          >
            Coba gratis
          </Link>
        </div>

        {/* Content Body: Left Question & Right Answer with Citation */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
          {/* Panel Kiri: Pertanyaan Contoh */}
          <div className="flex flex-col justify-center rounded-xl bg-[#141418] border border-[#1E1E24] px-3 py-2.5">
            <span className="text-[10px] font-medium text-zinc-400 uppercase tracking-wider">
              {activeTab === "tanya" ? "Pertanyaan" : "Konteks RAG"}
            </span>
            <p className="mt-1 text-xs font-semibold text-zinc-100 leading-snug">
              {activeTab === "tanya"
                ? '"Kapan pembayaran jatuh tempo?"'
                : "Kontrak Kerja Sama.pdf"}
            </p>
          </div>

          {/* Panel Kanan: Jawaban Singkat & Chip Sitasi #3B5BDB */}
          <div className="flex flex-col justify-center rounded-xl bg-[#141418] border border-[#1E1E24] px-3 py-2.5">
            <span className="text-[10px] font-medium text-zinc-400 uppercase tracking-wider">
              Jawaban Tervalidasi
            </span>
            <p className="mt-1 text-xs text-zinc-200 leading-snug">
              Paling lambat 30 hari setelah faktur diterima.
            </p>
            <div className="mt-1.5 flex items-center gap-1.5">
              <span
                style={{ backgroundColor: "#3B5BDB" }}
                className="inline-flex items-center rounded-md px-2 py-0.5 text-[10px] font-bold text-white shadow-2xs"
              >
                hlm. 12
              </span>
              <span className="text-[10px] text-zinc-500">
                Sitasi akurat terverifikasi
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
