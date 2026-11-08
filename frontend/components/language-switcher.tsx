"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Globe } from "lucide-react";
import { useLanguage } from "@/hooks/use-language";

interface LanguageSwitcherProps {
  variant?: "pill" | "inline" | "dropdown";
  className?: string;
}

export function LanguageSwitcher({
  variant = "dropdown",
  className = "",
}: LanguageSwitcherProps) {
  const { lang, setLang, t } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      return () => document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [isOpen]);

  if (variant === "inline") {
    return (
      <nav
        aria-label="Language switcher"
        className={`inline-flex items-center gap-1 rounded-full border border-zinc-200 bg-zinc-50 p-0.5 text-xs font-semibold ${className}`}
      >
        <button
          type="button"
          onClick={() => setLang("id")}
          lang="id"
          aria-current={lang === "id"}
          className={`rounded-full px-2.5 py-1 transition-all ${
            lang === "id"
              ? "bg-zinc-950 text-white shadow-xs"
              : "text-zinc-600 hover:text-zinc-950"
          }`}
        >
          ID
        </button>
        <span className="text-zinc-300" aria-hidden="true">
          |
        </span>
        <button
          type="button"
          onClick={() => setLang("en")}
          lang="en"
          aria-current={lang === "en"}
          className={`rounded-full px-2.5 py-1 transition-all ${
            lang === "en"
              ? "bg-zinc-950 text-white shadow-xs"
              : "text-zinc-600 hover:text-zinc-950"
          }`}
        >
          EN
        </button>
      </nav>
    );
  }

  return (
    <div ref={containerRef} className={`relative inline-block ${className}`}>
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        title={lang === "id" ? "Pilih Bahasa (ID / EN)" : "Select Language (ID / EN)"}
        aria-label={t("nav.language")}
        aria-expanded={isOpen}
        className="flex h-8 items-center gap-1.5 rounded-xl border border-zinc-200/90 bg-white px-2.5 text-xs font-semibold text-zinc-700 shadow-2xs hover:bg-zinc-50 hover:text-zinc-950 active:scale-95 transition-all"
      >
        <Globe className="h-3.5 w-3.5 text-zinc-400" />
        <span className="font-bold text-zinc-900 tracking-tight">
          {lang.toUpperCase()}
        </span>
        <span className="text-[10px] text-zinc-400 font-bold">
          {isOpen ? "▲" : "▼"}
        </span>
      </button>

      {isOpen && (
        <div className="absolute right-0 top-full mt-1.5 z-50 w-44 rounded-2xl border border-zinc-200 bg-white p-1.5 shadow-xl animate-in fade-in zoom-in-95 duration-100">
          <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-zinc-400">
            {t("nav.language")}
          </div>

          <button
            type="button"
            onClick={() => {
              setLang("id");
              setIsOpen(false);
            }}
            lang="id"
            aria-current={lang === "id"}
            className={`flex w-full items-center justify-between rounded-xl px-2.5 py-1.5 text-xs font-medium transition-colors ${
              lang === "id"
                ? "bg-amber-50 text-amber-950 font-bold"
                : "text-zinc-700 hover:bg-zinc-100 hover:text-zinc-950"
            }`}
          >
            <div className="flex items-center gap-2">
              <span className="text-sm">🇮🇩</span>
              <span>Bahasa Indonesia</span>
            </div>
            {lang === "id" && <Check className="h-3.5 w-3.5 text-amber-600" />}
          </button>

          <button
            type="button"
            onClick={() => {
              setLang("en");
              setIsOpen(false);
            }}
            lang="en"
            aria-current={lang === "en"}
            className={`flex w-full items-center justify-between rounded-xl px-2.5 py-1.5 text-xs font-medium transition-colors ${
              lang === "en"
                ? "bg-amber-50 text-amber-950 font-bold"
                : "text-zinc-700 hover:bg-zinc-100 hover:text-zinc-950"
            }`}
          >
            <div className="flex items-center gap-2">
              <span className="text-sm">🇬🇧</span>
              <span>English</span>
            </div>
            {lang === "en" && <Check className="h-3.5 w-3.5 text-amber-600" />}
          </button>
        </div>
      )}
    </div>
  );
}
