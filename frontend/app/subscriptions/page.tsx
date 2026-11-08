"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Building2,
  Check,
  ChevronRight,
  Coins,
  CreditCard,
  HelpCircle,
  Loader2,
  Lock,
  Mail,
  QrCode,
  Shield,
  Sparkles,
  Users,
  X,
  Zap,
} from "lucide-react";
import { api, tokenStore } from "@/lib/api";
import { SubscriptionInfo, User } from "@/lib/schemas";
import { useLanguage } from "@/hooks/use-language";
import { LanguageSwitcher } from "@/components/language-switcher";
import { Footer } from "@/components/footer";
import { AsciiLogoShowcase } from "@/components/ascii-logo-showcase";

/* ------------------------------------------------------------------ */
/*  Line-Art Tier Icons (Claude.ai Aesthetic - Refined for Light Theme)*/
/* ------------------------------------------------------------------ */

function FreeTreeIcon() {
  return (
    <svg width="44" height="44" viewBox="0 0 48 48" fill="none" className="text-zinc-700">
      <circle cx="24" cy="24" r="17" stroke="currentColor" strokeWidth="1.5" strokeOpacity="0.25" />
      <circle cx="24" cy="24" r="4" stroke="currentColor" strokeWidth="1.5" />
      <line x1="24" y1="7" x2="24" y2="20" stroke="currentColor" strokeWidth="1.5" />
      <line x1="24" y1="28" x2="24" y2="41" stroke="currentColor" strokeWidth="1.5" />
      <line x1="7" y1="24" x2="20" y2="24" stroke="currentColor" strokeWidth="1.5" />
      <line x1="28" y1="24" x2="41" y2="24" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="24" cy="7" r="2" fill="currentColor" fillOpacity="0.8" />
      <circle cx="24" cy="41" r="2" fill="currentColor" fillOpacity="0.8" />
      <circle cx="7" cy="24" r="2" fill="currentColor" fillOpacity="0.8" />
      <circle cx="41" cy="24" r="2" fill="currentColor" fillOpacity="0.8" />
    </svg>
  );
}

function ProTreeIcon() {
  return (
    <svg width="44" height="44" viewBox="0 0 48 48" fill="none" className="text-zinc-950">
      <line x1="24" y1="5" x2="24" y2="43" stroke="currentColor" strokeWidth="1.5" />
      <line x1="24" y1="13" x2="35" y2="13" stroke="currentColor" strokeWidth="1.5" />
      <line x1="24" y1="21" x2="35" y2="21" stroke="currentColor" strokeWidth="1.5" />
      <line x1="24" y1="29" x2="35" y2="29" stroke="currentColor" strokeWidth="1.5" />
      <line x1="24" y1="17" x2="13" y2="17" stroke="currentColor" strokeWidth="1.5" />
      <line x1="24" y1="25" x2="13" y2="25" stroke="currentColor" strokeWidth="1.5" />
      <line x1="24" y1="33" x2="13" y2="33" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="35" cy="13" r="2.5" stroke="currentColor" strokeWidth="1.5" fill="currentColor" fillOpacity="0.15" />
      <circle cx="35" cy="21" r="2.5" stroke="currentColor" strokeWidth="1.5" fill="currentColor" fillOpacity="0.15" />
      <circle cx="35" cy="29" r="2.5" stroke="currentColor" strokeWidth="1.5" fill="currentColor" fillOpacity="0.15" />
      <circle cx="13" cy="17" r="2.5" stroke="currentColor" strokeWidth="1.5" fill="currentColor" fillOpacity="0.15" />
      <circle cx="13" cy="25" r="2.5" stroke="currentColor" strokeWidth="1.5" fill="currentColor" fillOpacity="0.15" />
      <circle cx="13" cy="33" r="2.5" stroke="currentColor" strokeWidth="1.5" fill="currentColor" fillOpacity="0.15" />
      <circle cx="24" cy="5" r="2" fill="currentColor" />
      <circle cx="24" cy="43" r="2" fill="currentColor" />
    </svg>
  );
}

function UltraTreeIcon() {
  return (
    <svg width="44" height="44" viewBox="0 0 48 48" fill="none" className="text-amber-500">
      <circle cx="24" cy="16" r="8" stroke="currentColor" strokeWidth="1.5" />
      <line x1="24" y1="24" x2="24" y2="44" stroke="currentColor" strokeWidth="1.5" />
      <line x1="24" y1="29" x2="14" y2="19" stroke="currentColor" strokeWidth="1.5" />
      <line x1="24" y1="29" x2="34" y2="19" stroke="currentColor" strokeWidth="1.5" />
      <line x1="24" y1="36" x2="15" y2="27" stroke="currentColor" strokeWidth="1.5" />
      <line x1="24" y1="36" x2="33" y2="27" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="24" cy="16" r="3.5" fill="currentColor" fillOpacity="0.25" stroke="currentColor" strokeWidth="1" />
      <circle cx="14" cy="19" r="2" fill="currentColor" />
      <circle cx="34" cy="19" r="2" fill="currentColor" />
      <circle cx="15" cy="27" r="2" fill="currentColor" />
      <circle cx="33" cy="27" r="2" fill="currentColor" />
      <circle cx="24" cy="44" r="2" fill="currentColor" />
    </svg>
  );
}

export default function SubscriptionsPage() {
  const router = useRouter();
  const { t, lang } = useLanguage();

  const [mainTab, setMainTab] = useState<"individual" | "enterprise">("individual");
  const [billingCycle, setBillingCycle] = useState<"monthly" | "yearly">("monthly");
  const [user, setUser] = useState<User | null>(null);
  const [subscription, setSubscription] = useState<SubscriptionInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [showCheckout, setShowCheckout] = useState<"pro" | "unlimited" | null>(null);
  const [selectedPayment, setSelectedPayment] = useState<"qris" | "card" | "va">("qris");
  const [upgradingTier, setUpgradingTier] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const token = tokenStore.get();
    if (token) {
      Promise.all([api.me().catch(() => null), api.getSubscription().catch(() => null)])
        .then(([userData, subData]) => {
          if (!active) return;
          if (userData) setUser(userData);
          if (subData) setSubscription(subData);
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    } else {
      setLoading(false);
    }
    return () => {
      active = false;
    };
  }, []);

  const currentTier = (subscription?.tier || user?.tier || "free").toLowerCase();

  const handleStartUpgrade = (tier: "pro" | "unlimited") => {
    if (!tokenStore.get()) {
      router.push("/login?redirect=/subscriptions");
      return;
    }
    if (tier === currentTier) return;
    setShowCheckout(tier);
  };

  const handleConfirmUpgrade = async () => {
    if (!showCheckout) return;
    setUpgradingTier(showCheckout);
    setErrorMessage(null);
    try {
      const res = await api.upgradeSubscription(showCheckout, billingCycle);
      setSubscription(res.subscription);
      setSuccessMessage(res.message);
      setShowCheckout(null);
      window.dispatchEvent(
        new CustomEvent("knowly:subscription-updated", { detail: res.subscription })
      );
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Gagal memproses langganan. Silakan coba lagi.";
      setErrorMessage(msg);
    } finally {
      setUpgradingTier(null);
    }
  };

  const athenaMonthlyPrice = "Rp 15.000";
  const athenaYearlyPrice = "Rp 11.250";
  const prometheusMonthlyPrice = "Rp 25.000";
  const prometheusYearlyPrice = "Rp 18.750";

  return (
    <div className="min-h-screen w-full max-w-[100vw] overflow-x-hidden bg-gradient-to-b from-white via-[#fafafb] to-[#f4f5f7] text-zinc-900 flex flex-col font-sans selection:bg-amber-100 selection:text-amber-950 antialiased relative">
      {/* Subtle ambient lighting on top */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-[800px] h-[320px] bg-gradient-to-b from-amber-100/40 via-amber-50/20 to-transparent blur-3xl pointer-events-none" />

      {/* ---------------- Top Sticky Header ---------------- */}
      <header className="sticky top-0 z-40 flex h-14 w-full items-center justify-between border-b border-zinc-200/80 bg-white/85 px-4 sm:px-8 backdrop-blur-md shadow-2xs">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            title="Kembali ke Beranda"
            className="flex h-9 w-9 items-center justify-center rounded-xl text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950 transition-all active:scale-95"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <div className="flex items-center gap-2.5">
            <img
              src="/knowly-emblem-transparent.png"
              alt="Knowly AI"
              className="h-6 w-6 object-contain drop-shadow-2xs"
            />
            <span className="font-extrabold text-sm tracking-tight text-zinc-950 inline-block">
              Knowly AI
            </span>
          </div>
        </div>

        {/* Right side: Language Switcher + Package badge */}
        <div className="flex items-center gap-3">
          <LanguageSwitcher />
          {user ? (
            <span className="rounded-full bg-zinc-100 border border-zinc-200/90 px-3 py-1 text-xs font-bold text-zinc-800 capitalize shadow-2xs">
              Paket: {currentTier === "unlimited" ? "Prometheus" : currentTier === "pro" ? "Athena" : "Rhea (Free Plan)"}
            </span>
          ) : (
            <Link
              href="/login?redirect=/subscriptions"
              className="rounded-xl border border-zinc-200 bg-white px-3.5 py-1.5 text-xs font-bold text-zinc-800 shadow-2xs hover:bg-zinc-50 hover:text-black transition active:scale-95"
            >
              Masuk
            </Link>
          )}
        </div>
      </header>

      {/* ---------------- Main Content ---------------- */}
      <main className="flex-1 flex flex-col items-center justify-start px-4 sm:px-6 lg:px-8 pt-8 sm:pt-14 pb-20 w-full max-w-7xl mx-auto z-10 overflow-x-hidden">
        {/* Title & Tagline */}
        <div className="text-center max-w-2xl mx-auto">
          <h1 className="font-serif text-3xl sm:text-5xl md:text-6xl font-normal tracking-tight text-zinc-950 leading-[1.12]">
            Plans that grow with you
          </h1>
          <p className="mt-3.5 text-sm sm:text-base text-zinc-600 font-normal leading-relaxed">
            Tingkatkan kecerdasan analisis dokumen PDF dan coding dengan kuota yang fleksibel.
          </p>
        </div>

        {/* Tab Toggle: Individual / Team and Enterprise */}
        <div className="mt-8 sm:mt-10 flex justify-center">
          <div className="inline-flex rounded-full border border-zinc-200 bg-zinc-100/90 p-1 text-xs sm:text-sm shadow-inner">
            <button
              type="button"
              onClick={() => setMainTab("individual")}
              className={`rounded-full px-5 py-2 font-medium transition-all ${
                mainTab === "individual"
                  ? "bg-white text-zinc-950 shadow-sm font-bold"
                  : "text-zinc-600 hover:text-zinc-950"
              }`}
            >
              Individual
            </button>
            <button
              type="button"
              onClick={() => setMainTab("enterprise")}
              className={`rounded-full px-5 py-2 font-medium transition-all ${
                mainTab === "enterprise"
                  ? "bg-white text-zinc-950 shadow-sm font-bold"
                  : "text-zinc-600 hover:text-zinc-950"
              }`}
            >
              Team and Enterprise
            </button>
          </div>
        </div>

        {/* Success / Error Banners */}
        {successMessage && (
          <div className="mt-6 w-full max-w-4xl flex items-center gap-2.5 rounded-2xl bg-emerald-50 border border-emerald-200 p-4 text-xs sm:text-sm font-semibold text-emerald-900 shadow-sm animate-in slide-in-from-top-2">
            <Check className="h-5 w-5 text-emerald-600 shrink-0" />
            <span>{successMessage}</span>
          </div>
        )}
        {errorMessage && (
          <div className="mt-6 w-full max-w-4xl flex items-center gap-2.5 rounded-2xl bg-red-50 border border-red-200 p-4 text-xs sm:text-sm font-semibold text-red-900 shadow-sm animate-in slide-in-from-top-2">
            <X className="h-5 w-5 text-red-600 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* ================= TAB 1: INDIVIDUAL PLANS (WHITE THEME) ================= */}
        {mainTab === "individual" && (
          <div className="mt-8 sm:mt-12 grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8 w-full items-stretch">
            {/* ---------------- Card 1: Rhea (Free) ---------------- */}
            <div className="flex flex-col justify-between rounded-3xl border border-zinc-200/90 bg-white p-6 sm:p-8 shadow-sm hover:shadow-md transition-all">
              <div>
                {/* Icon */}
                <div className="mb-6">
                  <FreeTreeIcon />
                </div>

                {/* Name & Tag */}
                <div className="flex items-center gap-2">
                  <h2 className="text-2xl font-bold text-zinc-950 tracking-tight">Rhea</h2>
                  {currentTier === "free" && (
                    <span className="rounded-full border border-zinc-200 bg-zinc-100 px-2.5 py-0.5 text-[11px] font-bold text-zinc-700">
                      Free Plan
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs sm:text-sm text-zinc-500">
                  Meet Knowly
                </p>

                {/* Price */}
                <div className="mt-6 flex items-baseline gap-1">
                  <span className="text-4xl font-black text-zinc-950">Rp 0</span>
                  <span className="text-xs text-zinc-500 ml-1">/ bulan</span>
                </div>

                {/* CTA Button */}
                <div className="mt-6">
                  <button
                    type="button"
                    disabled
                    className="w-full rounded-2xl border border-zinc-200 bg-zinc-50 py-3.5 text-xs sm:text-sm font-bold text-zinc-400 cursor-default"
                  >
                    Free Plan
                  </button>
                  <p className="mt-2 text-center text-[11px] text-zinc-500 font-medium">
                    Gratis selamanya · Tanpa kartu kredit
                  </p>
                </div>

                {/* Divider */}
                <div className="my-7 border-t border-zinc-100" />

                {/* Feature Checklist */}
                <ul className="space-y-3.5 text-xs sm:text-sm text-zinc-600">
                  <li className="flex items-start gap-2.5">
                    <Check className="h-4 w-4 text-zinc-700 shrink-0 mt-0.5" />
                    <span>Tanya-jawab dokumen PDF & ringkasan kilat</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="h-4 w-4 text-zinc-700 shrink-0 mt-0.5" />
                    <span>50 Kredit AI per bulan</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="h-4 w-4 text-zinc-700 shrink-0 mt-0.5" />
                    <span>3 unggahan PDF / bulan (10 MB, 50 hal. per berkas)</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="h-4 w-4 text-zinc-700 shrink-0 mt-0.5" />
                    <span>Model AI standar (MiniLM & Knowly 2.5)</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="h-4 w-4 text-zinc-700 shrink-0 mt-0.5" />
                    <span>Grounded verifiable page citations</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="h-4 w-4 text-zinc-700 shrink-0 mt-0.5" />
                    <span>Riwayat chat 7 hari</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="h-4 w-4 text-zinc-700 shrink-0 mt-0.5" />
                    <span>Akses via web, mobile, dan desktop</span>
                  </li>
                </ul>
              </div>
            </div>

            {/* ---------------- Card 2: Athena (Paling Populer) ---------------- */}
            <div className="relative flex flex-col justify-between rounded-3xl border border-zinc-300 bg-white p-6 sm:p-8 shadow-md ring-1 ring-zinc-200/80 hover:border-zinc-400 transition-all">
              {/* Highlight ribbon (no emoji) */}
              <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 rounded-full bg-zinc-900 px-4 py-1 text-[11px] font-bold tracking-wide text-white shadow-sm">
                Paling Populer
              </span>

              <div>
                {/* Icon & Billing cycle switcher */}
                <div className="mb-6 flex items-center justify-between">
                  <ProTreeIcon />
                  {/* Monthly / Yearly cycle selector */}
                  <div className="inline-flex rounded-full border border-zinc-200 bg-zinc-100 p-0.5 text-[11px]">
                    <button
                      type="button"
                      onClick={() => setBillingCycle("monthly")}
                      className={`rounded-full px-2.5 py-1 font-semibold transition ${
                        billingCycle === "monthly"
                          ? "bg-zinc-950 text-white shadow-xs"
                          : "text-zinc-600 hover:text-zinc-950"
                      }`}
                    >
                      Monthly
                    </button>
                    <button
                      type="button"
                      onClick={() => setBillingCycle("yearly")}
                      className={`flex items-center gap-1 rounded-full px-2.5 py-1 font-semibold transition ${
                        billingCycle === "yearly"
                          ? "bg-zinc-950 text-white shadow-xs"
                          : "text-zinc-600 hover:text-zinc-950"
                      }`}
                    >
                      <span>Yearly</span>
                      <span className="text-[9px] font-bold text-amber-500">
                        -25%
                      </span>
                    </button>
                  </div>
                </div>

                {/* Name & Tag */}
                <div className="flex items-center gap-2">
                  <h2 className="text-2xl font-bold text-zinc-950 tracking-tight">Athena</h2>
                  {currentTier === "pro" && (
                    <span className="rounded-full border border-zinc-200 bg-zinc-100 px-2.5 py-0.5 text-[11px] font-bold text-zinc-700">
                      Current plan
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs sm:text-sm text-zinc-600">
                  Research, code, and organize
                </p>

                {/* Price */}
                <div className="mt-6">
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-4xl font-black text-zinc-950">
                      {billingCycle === "monthly" ? athenaMonthlyPrice : athenaYearlyPrice}
                    </span>
                    <span className="text-xs text-zinc-600">/ bulan</span>
                  </div>
                  <p className="mt-1 text-[11px] text-zinc-500 font-medium">
                    {billingCycle === "monthly"
                      ? "USD $4 / month billed monthly"
                      : "USD $3 / month billed yearly · Ditagih Rp 135.000 / tahun (Hemat 25%)"}
                  </p>
                </div>

                {/* CTA Button */}
                <div className="mt-6">
                  <button
                    type="button"
                    onClick={() => handleStartUpgrade("pro")}
                    disabled={currentTier === "pro"}
                    className={`w-full rounded-2xl py-3.5 text-xs sm:text-sm font-bold transition-all active:scale-[0.99] shadow-md ${
                      currentTier === "pro"
                        ? "cursor-default bg-zinc-100 text-zinc-400 border border-zinc-200"
                        : "bg-zinc-950 text-white hover:bg-zinc-800 hover:shadow-lg"
                    }`}
                  >
                    {currentTier === "pro" ? "Current plan" : "Get Athena plan"}
                  </button>
                  <p className="mt-2 text-center text-[11px] text-zinc-500 font-medium">
                    No commitment · Cancel anytime
                  </p>
                </div>

                {/* Divider */}
                <div className="my-7 border-t border-zinc-100" />

                {/* Feature Checklist */}
                <p className="text-xs font-bold text-zinc-900 mb-3.5">
                  Everything in Rhea, and:
                </p>
                <ul className="space-y-3.5 text-xs sm:text-sm text-zinc-700">
                  <li className="flex items-start gap-2.5 font-medium text-zinc-950">
                    <Check className="h-4 w-4 text-zinc-950 shrink-0 mt-0.5" />
                    <span>500 Kredit AI per bulan</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="h-4 w-4 text-zinc-950 shrink-0 mt-0.5" />
                    <span>30 unggahan PDF / bulan (50 MB, 300 hal. per berkas)</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="h-4 w-4 text-zinc-950 shrink-0 mt-0.5" />
                    <span>Multi-PDF workspace (hingga 5 dokumen)</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="h-4 w-4 text-zinc-950 shrink-0 mt-0.5" />
                    <span>Akses model flagship (Knowly-4.3 Q-Jel & 3.1 GP)</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="h-4 w-4 text-zinc-950 shrink-0 mt-0.5" />
                    <span>High-speed vector ingestion & deep search</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="h-4 w-4 text-zinc-950 shrink-0 mt-0.5" />
                    <span>Ekspor sesi chat ke Markdown, PDF & JSON</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="h-4 w-4 text-zinc-950 shrink-0 mt-0.5" />
                    <span>Riwayat chat selamanya & memori lintas dokumen</span>
                  </li>
                </ul>
              </div>
            </div>

            {/* ---------------- Card 3: Prometheus (Elite Luxury) ---------------- */}
            <div className="relative flex flex-col justify-between rounded-3xl border-2 border-amber-400 bg-gradient-to-b from-[#fffdf8] via-white to-amber-50/30 p-6 sm:p-8 shadow-xl ring-4 ring-amber-300/30 hover:border-amber-500 hover:ring-amber-400/50 transition-all">
              {/* Highlight ribbon (no emoji) */}
              <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 rounded-full bg-gradient-to-r from-amber-500 to-amber-600 px-4 py-1 text-[11px] font-bold tracking-wide text-white shadow-md">
                Akses Prioritas
              </span>

              <div>
                {/* Icon */}
                <div className="mb-6">
                  <UltraTreeIcon />
                </div>

                {/* Name & Tag */}
                <div className="flex items-center gap-2">
                  <h2 className="text-2xl font-bold text-zinc-950 tracking-tight">Prometheus</h2>
                  {currentTier === "unlimited" && (
                    <span className="rounded-full border border-amber-300 bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-900">
                      Current plan
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs sm:text-sm text-zinc-600">
                  Higher limits, priority access
                </p>

                {/* Price */}
                <div className="mt-6">
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-xs sm:text-sm text-zinc-500 font-medium">From</span>
                    <span className="text-4xl font-black text-zinc-950">
                      {billingCycle === "monthly" ? prometheusMonthlyPrice : prometheusYearlyPrice}
                    </span>
                    <span className="text-xs text-zinc-600">/ bln</span>
                  </div>
                  <p className="mt-1 text-[11px] text-zinc-500 font-medium">
                    {billingCycle === "monthly"
                      ? "USD $15 / month billed monthly"
                      : "USD $11.25 / month billed yearly · Ditagih Rp 225.000 / tahun (Hemat 25%)"}
                  </p>
                </div>

                {/* CTA Button */}
                <div className="mt-6">
                  <button
                    type="button"
                    onClick={() => handleStartUpgrade("unlimited")}
                    disabled={currentTier === "unlimited"}
                    className={`w-full rounded-2xl py-3.5 text-xs sm:text-sm font-bold transition-all active:scale-[0.99] shadow-md ${
                      currentTier === "unlimited"
                        ? "cursor-default border border-zinc-200 bg-zinc-100 text-zinc-400"
                        : "bg-gradient-to-r from-amber-500 to-amber-600 text-white hover:from-amber-600 hover:to-amber-700 hover:shadow-lg"
                    }`}
                  >
                    {currentTier === "unlimited" ? "Current plan" : "Get Ultra plan"}
                  </button>
                  <p className="mt-2 text-center text-[11px] text-zinc-500 font-medium">
                    No commitment · Cancel anytime
                  </p>
                </div>

                {/* Divider */}
                <div className="my-7 border-t border-zinc-100" />

                {/* Feature Checklist */}
                <p className="text-xs font-bold text-zinc-900 mb-3.5">
                  Everything in Athena, plus:
                </p>
                <ul className="space-y-3.5 text-xs sm:text-sm text-zinc-800">
                  <li className="flex items-start gap-2.5 font-bold text-amber-950">
                    <Check className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                    <span>Kueri AI tanpa batas kuota (Unlimited)</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                    <span>Unggahan tanpa batas (200 MB, 1.000 hal. per berkas)</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                    <span>Multi-dokumen workspace (hingga 20 dokumen)</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                    <span>Dedicated high-speed inference node</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                    <span>Bandingkan dua dokumen side-by-side</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                    <span>Early access ke model Knowly AI generasi terbaru</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                    <span>Audit log keamanan & dukungan prioritas 24/7</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        )}

        {/* ================= TAB 2: TEAM & ENTERPRISE ================= */}
        {mainTab === "enterprise" && (
          <div className="mt-8 sm:mt-12 w-full max-w-4xl mx-auto rounded-3xl border border-zinc-200/90 bg-white p-8 sm:p-12 shadow-xl">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 border-b border-zinc-100 pb-8">
              <div>
                <div className="flex items-center gap-2.5">
                  <Building2 className="h-6 w-6 text-amber-500" />
                  <h2 className="text-2xl font-bold text-zinc-950 tracking-tight">Knowly Enterprise</h2>
                </div>
                <p className="mt-2 text-sm text-zinc-600 max-w-lg leading-relaxed">
                  Dirancang untuk perusahaan, firma riset, lembaga hukum, dan institusi pendidikan yang membutuhkan keamanan data privat dan SLA terjamin.
                </p>
              </div>
              <a
                href="mailto:enterprise@knowly-ai.my.id?subject=Inquiry%20Knowly%20AI%20Enterprise"
                className="inline-flex items-center gap-2 rounded-2xl bg-zinc-950 px-5 py-3.5 text-xs sm:text-sm font-bold text-white hover:bg-zinc-800 transition shadow-md"
              >
                <Mail className="h-4 w-4" />
                <span>Hubungi Tim Sales</span>
              </a>
            </div>

            <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm text-zinc-700">
              <div className="flex items-start gap-3">
                <Users className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-bold text-zinc-950">Centralized Team Management</h3>
                  <p className="text-xs text-zinc-500 mt-0.5">Kelola lisensi kursi tim, izin dokumen per departemen, dan shared knowledge vaults.</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Shield className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-bold text-zinc-950">Custom SSO & Security (SAML / Okta)</h3>
                  <p className="text-xs text-zinc-500 mt-0.5">Integrasikan dengan direktori perusahaan untuk autentikasi yang aman dan terpadu.</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Lock className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-bold text-zinc-950">Zero Data Training Guarantee</h3>
                  <p className="text-xs text-zinc-500 mt-0.5">Dokumen dan percakapan rahasia Anda dienkripsi end-to-end dan tidak digunakan melatih model publik.</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Zap className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-bold text-zinc-950">99.9% Uptime SLA & Dedicated Support</h3>
                  <p className="text-xs text-zinc-500 mt-0.5">Dukungan teknis prioritas via channel privat Slack / WhatsApp 24 jam.</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Bottom Trust & Security Note */}
        <div className="mt-16 flex flex-wrap items-center justify-center gap-6 text-xs text-zinc-500 text-center font-medium">
          <div className="flex items-center gap-1.5">
            <Lock className="h-3.5 w-3.5 text-zinc-600" />
            <span>Enkripsi 256-bit SSL</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Shield className="h-3.5 w-3.5 text-zinc-600" />
            <span>Privasi Dokumen Terjamin</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-amber-600" />
            <span>Bilingual Support (ID/EN)</span>
          </div>
        </div>
      </main>

      {/* ---------------- ASCII Logo + Footer (Request 2) ---------------- */}
      <AsciiLogoShowcase />
      <Footer />

      {/* ---------------- Checkout Dialog / Modal (White Luxury Theme) ---------------- */}
      {showCheckout && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => setShowCheckout(null)}
          />
          <div className="relative z-10 w-full max-w-md overflow-hidden rounded-3xl border border-zinc-200 bg-white p-6 sm:p-7 shadow-2xl animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-zinc-100 pb-3.5">
              <h2 className="text-base font-bold text-zinc-950 tracking-tight">
                Konfirmasi Pembayaran
              </h2>
              <button
                type="button"
                onClick={() => setShowCheckout(null)}
                className="rounded-full p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 transition"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Plan Info Strip */}
            <div className="mt-4 rounded-2xl bg-zinc-50 border border-zinc-200/80 p-4 text-xs text-zinc-700">
              <div className="flex justify-between font-bold text-zinc-900">
                <span>Paket:</span>
                <span className="uppercase text-amber-700 font-extrabold">
                  {showCheckout === "pro" ? "Athena (500 Kredit)" : "Prometheus (Unlimited)"}
                </span>
              </div>
              <div className="mt-2 flex justify-between text-zinc-600">
                <span>Siklus Penagihan:</span>
                <span className="capitalize font-semibold">{billingCycle === "monthly" ? "Bulanan" : "Tahunan"}</span>
              </div>
              <div className="mt-3 pt-3 border-t border-zinc-200/80 flex justify-between font-black text-base text-zinc-950">
                <span>Total Biaya:</span>
                <span className="text-amber-600">
                  {showCheckout === "pro"
                    ? billingCycle === "monthly"
                      ? athenaMonthlyPrice
                      : "Rp 135.000"
                    : billingCycle === "monthly"
                    ? prometheusMonthlyPrice
                    : "Rp 225.000"}
                </span>
              </div>
            </div>

            {/* Payment Options */}
            <div className="mt-4">
              <label className="text-[11px] font-bold text-zinc-600 uppercase tracking-wider">
                Pilih Metode Pembayaran:
              </label>
              <div className="mt-2 grid grid-cols-3 gap-2.5">
                <button
                  type="button"
                  onClick={() => setSelectedPayment("qris")}
                  className={`flex flex-col items-center gap-1.5 rounded-2xl border p-3 text-xs transition ${
                    selectedPayment === "qris"
                      ? "border-amber-500 bg-amber-50/80 font-bold text-amber-950 shadow-xs"
                      : "border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50"
                  }`}
                >
                  <QrCode className="h-4 w-4 text-amber-600" />
                  <span>QRIS Instan</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedPayment("card")}
                  className={`flex flex-col items-center gap-1.5 rounded-2xl border p-3 text-xs transition ${
                    selectedPayment === "card"
                      ? "border-amber-500 bg-amber-50/80 font-bold text-amber-950 shadow-xs"
                      : "border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50"
                  }`}
                >
                  <CreditCard className="h-4 w-4 text-amber-600" />
                  <span>Kartu Kredit</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedPayment("va")}
                  className={`flex flex-col items-center gap-1.5 rounded-2xl border p-3 text-xs transition ${
                    selectedPayment === "va"
                      ? "border-amber-500 bg-amber-50/80 font-bold text-amber-950 shadow-xs"
                      : "border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50"
                  }`}
                >
                  <Shield className="h-4 w-4 text-amber-600" />
                  <span>Virtual Acc</span>
                </button>
              </div>
            </div>

            {/* Actions */}
            <div className="mt-6 flex gap-2.5">
              <button
                type="button"
                onClick={() => setShowCheckout(null)}
                className="flex-1 rounded-2xl border border-zinc-200 py-3 text-xs font-bold text-zinc-700 hover:bg-zinc-50 transition"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmUpgrade}
                disabled={Boolean(upgradingTier)}
                className="flex-[2] flex items-center justify-center gap-2 rounded-2xl bg-zinc-950 py-3 text-xs font-bold text-white shadow-md hover:bg-zinc-800 active:scale-95 transition disabled:opacity-50"
              >
                {upgradingTier ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin text-white" />
                    <span>Memproses Transaksi...</span>
                  </>
                ) : (
                  <>
                    <span>Bayar & Aktifkan Paket</span>
                    <ChevronRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
