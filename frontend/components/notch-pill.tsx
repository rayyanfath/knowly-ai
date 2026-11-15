"use client";

import { Globe } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useLanguage } from "@/hooks/use-language";

/**
 * NotchPill Component
 * Dynamic Island / NotchNook style pill for Knowly AI.
 *
 * User Requirements:
 * - Background: Pure white (#FFFFFF) with subtle border and modern shadow.
 * - Text color: Black (text-zinc-950).
 * - Position in standby: Both logo and "Knowly AI" are centered inside the pill.
 * - Standby: Clean compact white pill (width ~165px, height 56px) flush with top edge.
 * - Hover / approach (< 80px): Expands horizontally to 385px to reveal language and Upgrade controls.
 * - Distance detection with hysteresis (expand < 80px, collapse > 120px).
 * - Spring-like cubic-bezier(0.34, 1.56, 0.64, 1) transition.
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
        width: isExpanded ? "min(385px, calc(100vw - 24px))" : "165px",
        height: "56px",
        borderRadius: "0 0 22px 22px",
        backgroundColor: "#FFFFFF", // Background putih sesuai permintaan
        boxShadow: isExpanded
          ? "0 16px 40px rgba(0, 0, 0, 0.14), 0 2px 10px rgba(0, 0, 0, 0.06)"
          : "0 8px 24px rgba(0, 0, 0, 0.08), 0 1px 4px rgba(0, 0, 0, 0.04)",
        transition: prefersReducedMotion
          ? "width 150ms ease, box-shadow 150ms ease"
          : "width 400ms cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 300ms ease",
      }}
      className="fixed top-0 left-1/2 -translate-x-1/2 z-50 text-zinc-950 overflow-hidden select-none outline-none font-sans cursor-pointer group border-b border-x border-[#e4e7ec] shadow-sm"
    >
      <div
        className={`flex h-full w-full items-center ${
          isExpanded ? "justify-between px-4" : "justify-center px-3"
        } gap-2.5 transition-all duration-300`}
      >
        {/* Center in Standby: Logo Emblem & Teks "Knowly AI" Warna Hitam */}
        <Link
          href="/"
          onClick={(e) => e.stopPropagation()}
          className="flex items-center justify-center gap-2 transition-transform hover:scale-105 active:scale-95 shrink-0"
          title="Knowly AI - Beranda"
        >
          <img
            src="/knowly-emblem-transparent.png"
            alt="Knowly AI"
            className="h-6 w-6 object-contain drop-shadow-xs"
          />
          <span className="font-extrabold text-[13.5px] tracking-tight text-zinc-950 whitespace-nowrap">
            Knowly AI
          </span>
        </Link>

        {/* Center: Camera sensor dot (hanya saat expanded) */}
        {isExpanded && (
          <span
            style={{
              opacity: isExpanded ? 1 : 0,
              transform: isExpanded ? "scale(1)" : "scale(0.5)",
              transition: "opacity 200ms ease, transform 200ms ease",
            }}
            className="h-2 w-2 rounded-full bg-zinc-300 ring-1 ring-zinc-400/40 shrink-0 pointer-events-none"
            aria-hidden="true"
          />
        )}

        {/* Right: Actions (Language & Upgrade) saat kursor mendekat / hover */}
        <div
          style={{
            opacity: isExpanded ? 1 : 0,
            display: isExpanded ? "flex" : "none",
            transform: isExpanded ? "translateX(0)" : "translateX(10px)",
            pointerEvents: isExpanded ? "auto" : "none",
            transition: isExpanded
              ? "opacity 220ms ease 100ms, transform 220ms ease 100ms"
              : "opacity 120ms ease, transform 120ms ease",
          }}
          className="items-center gap-1.5 shrink-0"
        >
          {/* Language Toggle ID / EN */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setLang(lang === "id" ? "en" : "id");
            }}
            title="Pilih Bahasa"
            className="flex h-7 items-center gap-1 rounded-lg bg-zinc-100 hover:bg-zinc-200 border border-zinc-200 px-2 text-[10.5px] font-bold text-zinc-800 transition shadow-2xs"
          >
            <Globe className="h-3.5 w-3.5 text-zinc-500" />
            <span>{lang.toUpperCase()}</span>
            <span className="text-[8px] text-zinc-400 font-mono">▼</span>
          </button>

          {/* Upgrade Button */}
          <Link
            href="/subscriptions"
            onClick={(e) => e.stopPropagation()}
            title="Tingkatkan Paket & Kuota AI (Upgrade)"
            className="flex h-7 items-center rounded-lg border border-amber-300/80 bg-gradient-to-r from-amber-50 to-amber-100/90 px-2.5 text-[10.5px] font-extrabold text-amber-950 hover:bg-amber-100 hover:border-amber-400 shadow-2xs transition active:scale-95 shrink-0"
          >
            Upgrade
          </Link>
        </div>
      </div>
    </div>
  );
}
