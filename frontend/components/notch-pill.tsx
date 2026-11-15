"use client";

import { CreditCard, Globe, HelpCircle, LogOut, User, Wrench } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useLanguage } from "@/hooks/use-language";

/**
 * NotchPill Component
 * Dynamic Island / NotchNook style pill for Knowly AI.
 *
 * Requirements:
 * - Background: Pure white (#FFFFFF) with subtle modern border and shadow.
 * - Text color: Black (text-zinc-950).
 * - Standby: Both logo and "Knowly AI" are centered inside the compact 165px pill.
 * - Expanded (hover / mouse approach < 80px): Expands horizontally to reveal all controls from Gambar 1
 *   (Wrench/Tools, CreditCard/Billing, HelpCircle, User avatar with green dot, Logout) + Language toggle & Upgrade.
 * - Titik abu (camera dot) dari Gambar 2 dihapus total.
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
        width: isExpanded ? "min(490px, calc(100vw - 20px))" : "165px",
        height: "56px",
        borderRadius: "0 0 22px 22px",
        backgroundColor: "#FFFFFF", // Pure white background
        boxShadow: isExpanded
          ? "0 16px 40px rgba(0, 0, 0, 0.14), 0 2px 10px rgba(0, 0, 0, 0.06)"
          : "0 8px 24px rgba(0, 0, 0, 0.08), 0 1px 4px rgba(0, 0, 0, 0.04)",
        transition: prefersReducedMotion
          ? "width 150ms ease, box-shadow 150ms ease"
          : "width 420ms cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 300ms ease",
      }}
      className="fixed top-0 left-1/2 -translate-x-1/2 z-50 text-zinc-950 overflow-hidden select-none outline-none font-sans cursor-pointer group border-b border-x border-[#e4e7ec] shadow-sm"
    >
      <div
        className={`flex h-full w-full items-center ${
          isExpanded ? "justify-between px-3.5" : "justify-center px-3"
        } gap-2 transition-all duration-300`}
      >
        {/* Left (Standby: Dead Center / Expanded: Left side): Logo & "Knowly AI" in Black */}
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

        {/* Right Actions: Gambar 1 Navigation items + Language & Upgrade (Revealed smoothly on hover/approach) */}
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

          {/* Divider */}
          <div className="h-4.5 w-px bg-zinc-200/90 mx-0.5 shrink-0" aria-hidden="true" />

          {/* Gambar 1 Action 1: Tools (Wrench) */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              window.dispatchEvent(new CustomEvent("knowly:open-tools"));
            }}
            title="Alat & Utilitas Dokumen"
            className="flex h-7 w-7 items-center justify-center rounded-lg text-zinc-600 hover:text-zinc-950 hover:bg-zinc-100 transition shadow-2xs shrink-0"
          >
            <Wrench className="h-4 w-4" />
          </button>

          {/* Gambar 1 Action 2: Billing / Langganan (CreditCard) */}
          <Link
            href="/billing"
            onClick={(e) => e.stopPropagation()}
            title="Langganan & Kuota AI"
            className="flex h-7 w-7 items-center justify-center rounded-lg text-amber-600 hover:text-amber-700 hover:bg-amber-50 transition shadow-2xs shrink-0"
          >
            <CreditCard className="h-4 w-4" />
          </Link>

          {/* Gambar 1 Action 3: Help / Bantuan (HelpCircle) */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              window.dispatchEvent(new CustomEvent("knowly:open-help"));
            }}
            title="Bantuan & Panduan Penggunaan"
            className="flex h-7 w-7 items-center justify-center rounded-lg text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 transition shadow-2xs shrink-0"
          >
            <HelpCircle className="h-4 w-4" />
          </button>

          {/* Gambar 1 Action 4: Profile Avatar with Active Green Dot */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              window.dispatchEvent(new CustomEvent("knowly:open-profile"));
            }}
            title="Profil Pengguna"
            className="relative flex h-7 w-7 items-center justify-center rounded-full bg-zinc-100 hover:bg-zinc-200 border border-zinc-200 text-zinc-700 transition shadow-2xs shrink-0"
          >
            <User className="h-3.5 w-3.5" />
            <span className="absolute bottom-0 right-0 h-2 w-2 rounded-full bg-emerald-500 ring-1.5 ring-white" />
          </button>

          {/* Gambar 1 Action 5: Logout (LogOut in red) */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              window.dispatchEvent(new CustomEvent("knowly:open-logout"));
            }}
            title="Keluar dari Akun"
            className="flex h-7 w-7 items-center justify-center rounded-lg text-red-500 hover:text-red-600 hover:bg-red-50 transition shadow-2xs shrink-0"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
