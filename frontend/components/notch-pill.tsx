"use client";

import { CreditCard, Globe, HelpCircle, LogOut, User, Wrench } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useLanguage } from "@/hooks/use-language";

/**
 * NotchPill Component with Inverted Corners ("Lengkungan Terbalik" ala Mac Notch)
 *
 * Visual & Functional Specifications:
 * - Color: White (#FFFFFF) with black text (text-zinc-950).
 * - Sisi atas rata dengan tepi layar (top: 0), sudut bawah membulat (radius 0 0 22px 22px).
 * - Standby: Logo 3D emblem dan teks "Knowly AI" presisi di tengah (center).
 * - Lengkungan Terbalik (Concave Inverted Corners):
 *   - Kiri: radial-gradient(circle at 0 100%, transparent var(--ear), #fff calc(var(--ear) + 0.5px))
 *   - Kanan: radial-gradient(circle at 100% 100%, transparent var(--ear), #fff calc(var(--ear) + 0.5px))
 *   - Transparan di bagian cekung, sehingga tekstur/video di belakang tetap tembus pandang.
 *   - Desktop: 16px (standby) -> 24px (expanded). Mobile (<640px): 12px (standby) -> 18px (expanded).
 *   - Bergerak sinkron dengan animasi spring pill tanpa celah.
 * - Bayangan: Menggunakan filter: drop-shadow(0 12px 24px rgba(0,0,0,0.18)) pada elemen pembungkus
 *   agar bayangan mengikuti bentuk pill beserta lengkungannya.
 * - Expanded: Melebar secara mulus memunculkan menu navigasi (Language, Upgrade, Tools, Billing, Help, Profile, Logout).
 * - Tanpa titik abu (camera dot dihapus total).
 */
export function NotchPill() {
  const { lang, setLang } = useLanguage();
  const pillRef = useRef<HTMLDivElement>(null);
  const [isExpanded, setIsExpanded] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  // 0. Prefers reduced motion & mobile detection
  useEffect(() => {
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    setPrefersReducedMotion(motionQuery.matches);
    const motionHandler = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    motionQuery.addEventListener("change", motionHandler);

    const checkMobile = () => setIsMobile(window.innerWidth < 640);
    checkMobile();
    window.addEventListener("resize", checkMobile);

    return () => {
      motionQuery.removeEventListener("change", motionHandler);
      window.removeEventListener("resize", checkMobile);
    };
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

  // Ear size (concave inverted corner radius)
  const earSize = isMobile ? (isExpanded ? 10 : 8) : (isExpanded ? 24 : 16);

  return (
    // Outer Wrapper with drop-shadow so the shadow follows the inverted corners
    <div
      style={{
        filter: isExpanded
          ? "drop-shadow(0 14px 28px rgba(0, 0, 0, 0.22))"
          : "drop-shadow(0 8px 18px rgba(0, 0, 0, 0.15))",
        transition: prefersReducedMotion ? "filter 150ms ease" : "filter 350ms ease",
      }}
      className="fixed top-0 left-1/2 -translate-x-1/2 z-50 pointer-events-auto"
    >
      {/* Main Pill Body */}
      <div
        ref={pillRef}
        tabIndex={0}
        role="region"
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
          width: isMobile
            ? (isExpanded ? "min(520px, calc(100vw - 20px))" : "145px")
            : (isExpanded ? "min(520px, calc(100vw - 32px))" : "165px"),
          height: isMobile ? "50px" : "56px",
          borderRadius: isMobile ? "0 0 18px 18px" : "0 0 22px 22px",
          backgroundColor: "#FFFFFF",
          transition: prefersReducedMotion
            ? "width 150ms ease"
            : "width 420ms cubic-bezier(0.34, 1.56, 0.64, 1)",
        }}
        className="relative text-zinc-950 select-none outline-none font-sans cursor-pointer group border-b border-x border-[#e4e7ec]/90"
      >
        {/* Left Inverted Corner (Lengkungan Terbalik Kiri) */}
        <span
          aria-hidden="true"
          style={{
            position: "absolute",
            top: 0,
            right: "100%",
            width: `${earSize}px`,
            height: `${earSize}px`,
            background: `radial-gradient(circle at 0 100%, transparent ${earSize}px, #FFFFFF calc(${earSize}px + 0.5px))`,
            transition: prefersReducedMotion
              ? "none"
              : "width 420ms cubic-bezier(0.34, 1.56, 0.64, 1), height 420ms cubic-bezier(0.34, 1.56, 0.64, 1), background 420ms cubic-bezier(0.34, 1.56, 0.64, 1)",
            pointerEvents: "none",
          }}
        />

        {/* Right Inverted Corner (Lengkungan Terbalik Kanan) */}
        <span
          aria-hidden="true"
          style={{
            position: "absolute",
            top: 0,
            left: "100%",
            width: `${earSize}px`,
            height: `${earSize}px`,
            background: `radial-gradient(circle at 100% 100%, transparent ${earSize}px, #FFFFFF calc(${earSize}px + 0.5px))`,
            transition: prefersReducedMotion
              ? "none"
              : "width 420ms cubic-bezier(0.34, 1.56, 0.64, 1), height 420ms cubic-bezier(0.34, 1.56, 0.64, 1), background 420ms cubic-bezier(0.34, 1.56, 0.64, 1)",
            pointerEvents: "none",
          }}
        />

        {/* Content Container */}
        <div
          className={`flex h-full w-full items-center ${
            isExpanded ? "justify-between px-2 sm:px-3.5" : "justify-center px-2 sm:px-3"
          } gap-1 sm:gap-2 transition-all duration-300 overflow-hidden`}
        >
          {/* Logo & "Knowly AI" (Standby: Dead Center / Expanded: Left Side) */}
          <Link
            href="/"
            onClick={(e) => e.stopPropagation()}
            className="flex items-center justify-center gap-1 sm:gap-2 transition-transform hover:scale-105 active:scale-95 shrink-0"
            title="Knowly AI - Beranda"
          >
            <img
              src="/knowly-emblem-transparent.png"
              alt="Knowly AI"
              className="h-5 w-5 sm:h-6 sm:w-6 object-contain drop-shadow-xs"
            />
            <span className="font-extrabold text-[12px] sm:text-[13.5px] tracking-tight text-zinc-950 whitespace-nowrap">
              Knowly<span className="hidden xs:inline"> AI</span>
            </span>
          </Link>

          {/* Right Actions: Navigation controls revealed on approach/hover */}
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
            className="items-center gap-0.5 sm:gap-1.5 shrink-0 max-w-full overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden py-0.5"
          >
            {/* Language Toggle ID / EN */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setLang(lang === "id" ? "en" : "id");
              }}
              title="Pilih Bahasa"
              className="flex h-6.5 sm:h-7 items-center gap-0.5 sm:gap-1 rounded-lg bg-zinc-100 hover:bg-zinc-200 border border-zinc-200 px-1.5 sm:px-2 text-[9.5px] sm:text-[10.5px] font-bold text-zinc-800 transition shadow-2xs shrink-0"
            >
              <Globe className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-zinc-500" />
              <span>{lang.toUpperCase()}</span>
              <span className="text-[7.5px] sm:text-[8px] text-zinc-400 font-mono hidden xs:inline">▼</span>
            </button>

            {/* Upgrade Button */}
            <Link
              href="/subscriptions"
              onClick={(e) => e.stopPropagation()}
              title="Tingkatkan Paket & Kuota AI (Upgrade)"
              className="flex h-6.5 sm:h-7 items-center rounded-lg border border-amber-300/80 bg-gradient-to-r from-amber-50 to-amber-100/90 px-1.5 sm:px-2.5 text-[9.5px] sm:text-[10.5px] font-extrabold text-amber-950 hover:bg-amber-100 hover:border-amber-400 shadow-2xs transition active:scale-95 shrink-0"
            >
              Upgrade
            </Link>

            {/* Divider */}
            <div className="h-4 sm:h-4.5 w-px bg-zinc-200/90 mx-0.5 shrink-0" aria-hidden="true" />

            {/* Tools (Wrench) */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                window.dispatchEvent(new CustomEvent("knowly:open-tools"));
              }}
              title="Alat & Utilitas Dokumen"
              className="flex h-6.5 w-6.5 sm:h-7 sm:w-7 items-center justify-center rounded-lg text-zinc-600 hover:text-zinc-950 hover:bg-zinc-100 transition shadow-2xs shrink-0"
            >
              <Wrench className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </button>

            {/* Billing / Langganan (CreditCard) */}
            <Link
              href="/billing"
              onClick={(e) => e.stopPropagation()}
              title="Langganan & Kuota AI"
              className="flex h-6.5 w-6.5 sm:h-7 sm:w-7 items-center justify-center rounded-lg text-amber-600 hover:text-amber-700 hover:bg-amber-50 transition shadow-2xs shrink-0"
            >
              <CreditCard className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </Link>

            {/* Help / Bantuan (HelpCircle) */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                window.dispatchEvent(new CustomEvent("knowly:open-help"));
              }}
              title="Bantuan & Panduan Penggunaan"
              className="flex h-6.5 w-6.5 sm:h-7 sm:w-7 items-center justify-center rounded-lg text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 transition shadow-2xs shrink-0"
            >
              <HelpCircle className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </button>

            {/* Profile Avatar with Active Green Dot */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                window.dispatchEvent(new CustomEvent("knowly:open-profile"));
              }}
              title="Profil Pengguna"
              className="relative flex h-6.5 w-6.5 sm:h-7 sm:w-7 items-center justify-center rounded-full bg-zinc-100 hover:bg-zinc-200 border border-zinc-200 text-zinc-700 transition shadow-2xs shrink-0"
            >
              <User className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
              <span className="absolute bottom-0 right-0 h-1.5 w-1.5 sm:h-2 sm:w-2 rounded-full bg-emerald-500 ring-1 sm:ring-1.5 ring-white" />
            </button>

            {/* Logout (LogOut in red) */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                window.dispatchEvent(new CustomEvent("knowly:open-logout"));
              }}
              title="Keluar dari Akun"
              className="flex h-6.5 w-6.5 sm:h-7 sm:w-7 items-center justify-center rounded-lg text-red-500 hover:text-red-600 hover:bg-red-50 transition shadow-2xs shrink-0"
            >
              <LogOut className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
