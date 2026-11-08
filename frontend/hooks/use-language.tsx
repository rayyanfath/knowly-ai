"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import idLocale from "@/locales/id.json";
import enLocale from "@/locales/en.json";

export type Language = "id" | "en";

interface LanguageContextType {
  lang: Language;
  setLang: (lang: Language) => void;
  toggleLang: () => void;
  t: (key: string, params?: Record<string, string | number>) => string;
  formatDate: (date: Date | string, options?: Intl.DateTimeFormatOptions) => string;
  formatNumber: (num: number) => string;
  formatCurrency: (amount: number) => string;
}

const STORAGE_KEY = "knowly_lang";
const COOKIE_NAME = "lang";
const SUPPORTED_LANGS: Language[] = ["id", "en"];
const DEFAULT_LANG: Language = "id";

type LocaleDict = typeof idLocale;

const locales: Record<Language, LocaleDict> = {
  id: idLocale,
  en: enLocale,
};

function getNestedValue(obj: unknown, path: string): string | undefined {
  if (!obj || typeof obj !== "object") return undefined;
  const parts = path.split(".");
  let curr: unknown = obj;
  for (const part of parts) {
    if (curr && typeof curr === "object" && part in curr) {
      curr = (curr as Record<string, unknown>)[part];
    } else {
      return undefined;
    }
  }
  return typeof curr === "string" ? curr : undefined;
}

function getCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(new RegExp("(^|;\\s*)" + name + "=([^;]*)"));
  return match && match[2] !== undefined ? decodeURIComponent(match[2]) : null;
}

function setCookie(name: string, value: string, days = 365) {
  if (typeof document === "undefined") return;
  const maxAge = days * 24 * 60 * 60;
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=${maxAge}; SameSite=Lax`;
}

function resolveInitialLanguage(): Language {
  if (typeof window === "undefined") return DEFAULT_LANG;

  // 1. URL search parameter (?lang=en or ?lang=id)
  try {
    const params = new URLSearchParams(window.location.search);
    const urlLang = params.get("lang")?.toLowerCase() as Language | undefined;
    if (urlLang && SUPPORTED_LANGS.includes(urlLang)) {
      return urlLang;
    }
  } catch {
    // ignore
  }

  // 2. Cookie preference
  const cookieLang = getCookie(COOKIE_NAME)?.toLowerCase() as Language | undefined;
  if (cookieLang && SUPPORTED_LANGS.includes(cookieLang)) {
    return cookieLang;
  }

  // 3. LocalStorage preference
  try {
    const saved = localStorage.getItem(STORAGE_KEY)?.toLowerCase() as Language | undefined;
    if (saved && SUPPORTED_LANGS.includes(saved)) {
      return saved;
    }
  } catch {
    // ignore
  }

  // 4. Browser Accept-Language / navigator.language
  if (typeof navigator !== "undefined" && navigator.language) {
    const browserCode = navigator.language.slice(0, 2).toLowerCase() as Language;
    if (SUPPORTED_LANGS.includes(browserCode)) {
      return browserCode;
    }
  }

  return DEFAULT_LANG;
}

const LanguageContext = createContext<LanguageContextType>({
  lang: DEFAULT_LANG,
  setLang: () => {},
  toggleLang: () => {},
  t: (key) => key,
  formatDate: (date) => String(date),
  formatNumber: (num) => String(num),
  formatCurrency: (amount) => `Rp ${amount.toLocaleString()}`,
});

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Language>(DEFAULT_LANG);

  useEffect(() => {
    const initial = resolveInitialLanguage();
    setLangState(initial);
    document.documentElement.lang = initial;
    setCookie(COOKIE_NAME, initial);
  }, []);

  const setLang = useCallback((newLang: Language) => {
    if (!SUPPORTED_LANGS.includes(newLang)) return;
    setLangState(newLang);
    try {
      localStorage.setItem(STORAGE_KEY, newLang);
      setCookie(COOKIE_NAME, newLang);
      document.documentElement.lang = newLang;
      window.dispatchEvent(new CustomEvent("knowly:language-changed", { detail: newLang }));
    } catch {
      // ignore
    }
  }, []);

  const toggleLang = useCallback(() => {
    setLang(lang === "id" ? "en" : "id");
  }, [lang, setLang]);

  const t = useCallback(
    (key: string, params?: Record<string, string | number>): string => {
      // Primary language lookup
      let val = getNestedValue(locales[lang], key);
      // Fallback to default (Indonesian)
      if (val === undefined) {
        val = getNestedValue(locales.id, key);
      }
      // Ultimate fallback: return raw key
      if (val === undefined) {
        return key;
      }

      // Parameter replacement {variable}
      if (params) {
        return Object.entries(params).reduce((str, [k, v]) => {
          return str.replaceAll(`{${k}}`, String(v));
        }, val);
      }

      return val;
    },
    [lang]
  );

  const formatDate = useCallback(
    (date: Date | string, options?: Intl.DateTimeFormatOptions): string => {
      try {
        const d = typeof date === "string" ? new Date(date) : date;
        const locale = lang === "id" ? "id-ID" : "en-US";
        return new Intl.DateTimeFormat(
          locale,
          options ?? { dateStyle: "long" }
        ).format(d);
      } catch {
        return String(date);
      }
    },
    [lang]
  );

  const formatNumber = useCallback(
    (num: number): string => {
      const locale = lang === "id" ? "id-ID" : "en-US";
      return new Intl.NumberFormat(locale).format(num);
    },
    [lang]
  );

  const formatCurrency = useCallback(
    (amount: number): string => {
      return new Intl.NumberFormat("id-ID", {
        style: "currency",
        currency: "IDR",
        maximumFractionDigits: 0,
      }).format(amount);
    },
    []
  );

  return (
    <LanguageContext.Provider
      value={{
        lang,
        setLang,
        toggleLang,
        t,
        formatDate,
        formatNumber,
        formatCurrency,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
