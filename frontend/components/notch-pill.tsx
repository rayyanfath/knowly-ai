"use client";

import { Globe } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useLanguage } from "@/hooks/use-language";

/**
 * NotchPill Component
 * Dynamic Island / NotchNook style pill for Knowly AI landing page.
 *
 * Integrated with Top Bar (Gambar di Atas):
 * - Collapsed state houses Logo Knowly AI, center camera sensor, language switcher, and Upgrade button.
 * - Distance Detection & Hysteresis: expands when cursor < 80px, collapses when cursor > 120px.
 * - Spring-like cubic-bezier(0.34, 1.56, 0.64, 1) transition.
 * - Content fades in with 120ms delay and blur-to-sharp filter (blur 6px -> 0).
 * - Prefers-reduced-motion: 150ms simple fade without spring physics.
 */
export function NotchPill() {
  const { lang, setLang } = useLanguage();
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
        width: isExpanded ? "min(640px, calc(100vw - 24px))" : "min(340px, calc(100vw - 16px))",
        height: isExpanded ? "152px" : "34px",
        borderRadius: isExpanded ? "0 0 28px 28px" : "0 0 22px 22px",
        backgroundColor: "#0B0B0D",
        boxShadow: isExpanded
          ? "0 14px 44px rgba(0, 0, 0, 0.35)"
          : "0 4px 16px rgba(0, 0, 0, 0.2)",
        // Two-phase spring transition (or 150ms simple fade when prefers-reduced-motion is active)
        transition: prefersReducedMotion
          ? "opacity 150ms ease"
          : isExpanded
          ? "width 420ms cubic-bezier(0.34, 1.56, 0.64, 1), height 450ms cubic-bezier(0.34, 1.56, 0.64, 1) 70ms, border-radius 350ms ease, box-shadow 350ms ease"
          : "height 320ms cubic-bezier(0.34, 1.56, 0.64, 1), width 380ms cubic-bezier(0.34, 1.56, 0.64, 1) 60ms, border-radius 300ms ease, box-shadow 300ms ease",
      }}
      className="fixed top-0 left-1/2 -translate-x-1/2 z-50 text-white overflow-hidden select-none outline-none font-sans cursor-pointer group border-b border-x border-[#1E1E26]"
    >
      {/* 1. Collapsed View: Gambar di Atas (Logo Knowly AI, Camera Sensor Dot, Language ID, Upgrade) */}
      <div
        style={{
          opacity: isExpanded ? 0 : 1,
          transition: "opacity 160ms ease",
          pointerEvents: isExpanded ? "none" : "auto",
        }}
        className="absolute inset-0 flex items-center justify-between px-3 gap-2"
      >
        {/* Left: Brand Logo dari Gambar di Atas */}
        <Link
          href="/"
          onClick={(e) => e.stopPropagation()}
          className="flex items-center gap-1.5 transition-transform hover:scale-105 active:scale-95 shrink-0"
          title="Knowly AI - Beranda"
        >
          <img
            src="/knowly-emblem-transparent.png"
            alt="Knowly AI"
            className="h-4.5 w-4.5 object-contain drop-shadow"
          />
          <span className="font-extrabold text-[11.5px] tracking-tight text-white">
            Knowly AI
          </span>
        </Link>

        {/* Center: Camera lens sensor dot */}
        <span
          className="h-2 w-2 rounded-full bg-[#1A1A22] ring-1 ring-[#2C2C36] shrink-0"
          aria-hidden="true"
        />

        {/* Right: Language ID & Upgrade Button dari Gambar di Atas */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setLang(lang === "id" ? "en" : "id");
            }}
            title="Pilih Bahasa"
            className="flex h-5.5 items-center gap-1 rounded-md bg-[#18181D] hover:bg-[#24242C] border border-[#262630] px-1.5 text-[10px] font-bold text-zinc-300 hover:text-white transition"
          >
            <Globe className="h-3 w-3 text-zinc-400" />
            <span>{lang.toUpperCase()}</span>
            <span className="text-[8px] text-zinc-500 font-mono">▼</span>
          </button>

          <Link
            href="/subscriptions"
            onClick={(e) => e.stopPropagation()}
            title="Tingkatkan Paket & Kuota AI (Upgrade)"
            className="flex h-5.5 items-center rounded-md border border-amber-300/40 bg-gradient-to-r from-amber-400/20 to-amber-500/30 px-2 text-[10px] font-extrabold text-amber-200 hover:text-white hover:border-amber-300 shadow-2xs transition active:scale-95 shrink-0"
          >
            Upgrade
          </Link>
        </div>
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
        className="flex flex-col justify-between h-full p-3.5"
      >
        {/* Top Header inside Expanded Pill */}
        <div className="flex items-center justify-between gap-3">
          {/* Left: Brand + Two Tabs (Tanya & Dokumen) */}
          <div className="flex items-center gap-3">
            <Link
              href="/"
              onClick={(e) => e.stopPropagation()}
              className="flex items-center gap-1.5 transition-transform hover:scale-105 active:scale-95 shrink-0"
            >
              <img
                src="/knowly-emblem-transparent.png"
                alt="Knowly AI"
                className="h-5 w-5 object-contain drop-shadow"
              />
              <span className="font-extrabold text-xs tracking-tight text-white hidden sm:inline">
                Knowly AI
              </span>
            </Link>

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
          </div>

          {/* Right: Language Switcher + Coba gratis CTA */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setLang(lang === "id" ? "en" : "id");
              }}
              title="Pilih Bahasa"
              className="flex h-7 items-center gap-1 rounded-lg bg-[#18181D] hover:bg-[#24242C] border border-[#262630] px-2 text-[11px] font-bold text-zinc-300 hover:text-white transition"
            >
              <Globe className="h-3 w-3 text-zinc-400" />
              <span>{lang.toUpperCase()}</span>
              <span className="text-[9px] text-zinc-500">▼</span>
            </button>

            <Link
              href="/login"
              onClick={(e) => e.stopPropagation()}
              className="rounded-lg bg-[#22222A] hover:bg-[#2E2E38] border border-[#2E2E38] px-3 py-1 text-[11px] font-semibold text-zinc-200 hover:text-white transition-all shadow-2xs"
            >
              Coba gratis
            </Link>
          </div>
        </div>

        {/* Content Body: Left Question & Right Answer with Citation */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
          {/* Panel Kiri: Pertanyaan Contoh */}
          <div className="flex flex-col justify-center rounded-xl bg-[#141418] border border-[#1E1E24] px-3 py-2">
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
          <div className="flex flex-col justify-center rounded-xl bg-[#141418] border border-[#1E1E24] px-3 py-2">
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
