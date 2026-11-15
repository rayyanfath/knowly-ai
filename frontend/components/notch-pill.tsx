"use client";

import { Globe } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useLanguage } from "@/hooks/use-language";

/**
 * NotchPill Component
 * Dynamic Island / NotchNook style pill for Knowly AI.
 *
 * Requirements:
 * - Standby (no mouse pointing at it): Only displays Logo emblem and "Knowly AI".
 * - Height: Extended downwards to 56px (reaching the boundary of the former white bar).
 * - Sisi atas rata dengan tepi layar (top: 0), sudut bawah membulat (radius 0 0 22px 22px).
 * - When mouse approaches (< 80px) or hovers: Smoothly expands horizontally from 165px to 385px.
 * - Reveals: Center camera sensor dot, Language Switcher (ID/EN), and Upgrade button.
 * - Q&A panel and Tabs removed.
 * - Distance detection with hysteresis (expand < 80px, collapse > 120px).
 * - Spring-like cubic-bezier(0.34, 1.56, 0.64, 1) transition.
 * - Respects prefers-reduced-motion (150ms fade).
 */
export function NotchPill() {
  const { lang, setLang } = useLanguage();
  const pillRef = useRef<HTMLDivElement>(null);
  const [isExpanded, setIsExpanded] = useState(false);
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
      role="region"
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
        // Standby is compact (165px) showing only Logo and Knowly AI.
        // Expanded smoothly widens to 385px revealing language and Upgrade.
        width: isExpanded ? "min(385px, calc(100vw - 24px))" : "165px",
        height: "56px", // Luas ke bawah sampai batas bg putih sebelumnya (56px)
        borderRadius: "0 0 22px 22px",
        backgroundColor: "#0B0B0D",
        boxShadow: isExpanded
          ? "0 16px 44px rgba(0, 0, 0, 0.5)"
          : "0 8px 24px rgba(0, 0, 0, 0.35)",
        transition: prefersReducedMotion
          ? "width 150ms ease, box-shadow 150ms ease"
          : "width 400ms cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 300ms ease",
      }}
      className="fixed top-0 left-1/2 -translate-x-1/2 z-50 text-white overflow-hidden select-none outline-none font-sans cursor-pointer group border-b border-x border-[#1E1E26]"
    >
      <div className="flex h-full w-full items-center justify-between px-3.5 gap-2.5">
        {/* Left: Always Visible Logo & "Knowly AI" (Standby & Expanded) */}
        <Link
          href="/"
          onClick={(e) => e.stopPropagation()}
          className="flex items-center gap-2 transition-transform hover:scale-105 active:scale-95 shrink-0"
          title="Knowly AI - Beranda"
        >
          <img
            src="/knowly-emblem-transparent.png"
            alt="Knowly AI"
            className="h-6 w-6 object-contain drop-shadow"
          />
          <span className="font-extrabold text-[13px] tracking-tight text-white whitespace-nowrap">
            Knowly AI
          </span>
        </Link>

        {/* Center: Camera sensor dot (revealed when expanding) */}
        <span
          style={{
            opacity: isExpanded ? 1 : 0,
            transform: isExpanded ? "scale(1)" : "scale(0.5)",
            transition: "opacity 200ms ease, transform 200ms ease",
          }}
          className="h-2 w-2 rounded-full bg-[#1A1A22] ring-1 ring-[#2C2C36] shrink-0 pointer-events-none"
          aria-hidden="true"
        />

        {/* Right: Actions (Language & Upgrade) - Revealed smoothly when mouse approaches/hovers */}
        <div
          style={{
            opacity: isExpanded ? 1 : 0,
            transform: isExpanded ? "translateX(0)" : "translateX(10px)",
            pointerEvents: isExpanded ? "auto" : "none",
            transition: isExpanded
              ? "opacity 220ms ease 100ms, transform 220ms ease 100ms"
              : "opacity 120ms ease, transform 120ms ease",
          }}
          className="flex items-center gap-1.5 shrink-0"
        >
          {/* Language Toggle ID / EN */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setLang(lang === "id" ? "en" : "id");
            }}
            title="Pilih Bahasa"
            className="flex h-7 items-center gap-1 rounded-lg bg-[#18181D] hover:bg-[#24242C] border border-[#262630] px-2 text-[10.5px] font-bold text-zinc-300 hover:text-white transition shadow-2xs"
          >
            <Globe className="h-3.5 w-3.5 text-zinc-400" />
            <span>{lang.toUpperCase()}</span>
            <span className="text-[8px] text-zinc-500 font-mono">▼</span>
          </button>

          {/* Upgrade Button */}
          <Link
            href="/subscriptions"
            onClick={(e) => e.stopPropagation()}
            title="Tingkatkan Paket & Kuota AI (Upgrade)"
            className="flex h-7 items-center rounded-lg border border-amber-300/40 bg-gradient-to-r from-amber-400/20 to-amber-500/30 px-2.5 text-[10.5px] font-extrabold text-amber-200 hover:text-white hover:border-amber-300 shadow-2xs transition active:scale-95 shrink-0"
          >
            Upgrade
          </Link>
        </div>
      </div>
    </div>
  );
}
