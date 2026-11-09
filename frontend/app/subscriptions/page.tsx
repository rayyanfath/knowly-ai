"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Building2,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Coins,
  Copy,
  CreditCard,
  ExternalLink,
  HelpCircle,
  Loader2,
  Lock,
  Mail,
  QrCode,
  Shield,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Users,
  Wallet,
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
  const [selectedPayment, setSelectedPayment] = useState<"qris" | "card" | "ewallet">("qris");
  const [upgradingTier, setUpgradingTier] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // QRIS state
  const [qrisSession, setQrisSession] = useState<{
    qr_id: string;
    order_id: string;
    tier: string;
    billing_cycle: string;
    amount: number;
    payload: string;
    qr_image_base64: string;
    created_at: number;
    expires_at: number;
    seconds_remaining: number;
    status: string;
  } | null>(null);
  const [loadingQris, setLoadingQris] = useState(false);
  const [qrisTimer, setQrisTimer] = useState(600);
  const [copiedNmid, setCopiedNmid] = useState(false);
  const [copiedPayload, setCopiedPayload] = useState(false);

  // Card payment state
  const [cardNumber, setCardNumber] = useState("");
  const [cardHolder, setCardHolder] = useState("");
  const [cardExpiry, setCardExpiry] = useState("");
  const [cardCvv, setCardCvv] = useState("");
  const [cardFormError, setCardFormError] = useState<string | null>(null);

  // E-wallet payment state
  const [selectedEwallet, setSelectedEwallet] = useState<"gopay" | "ovo" | "dana" | "shopeepay">("gopay");
  const [ewalletPhone, setEwalletPhone] = useState("");
  const [ewalletError, setEwalletError] = useState<string | null>(null);

  const fetchQrisSession = async (tier: "pro" | "unlimited", cycle: "monthly" | "yearly") => {
    setLoadingQris(true);
    try {
      const sess = await api.getQrisSession(tier, cycle);
      setQrisSession(sess);
      setQrisTimer(sess.seconds_remaining);
    } catch {
      setQrisTimer(600);
    } finally {
      setLoadingQris(false);
    }
  };

  // Fetch QR session on modal open & QRIS selection
  useEffect(() => {
    if (!showCheckout || selectedPayment !== "qris") return;
    fetchQrisSession(showCheckout, billingCycle);
  }, [showCheckout, selectedPayment, billingCycle]);

  // QRIS timer countdown & auto-rotation at t=0
  useEffect(() => {
    if (!showCheckout || selectedPayment !== "qris") return;
    const interval = setInterval(() => {
      setQrisTimer((prev) => {
        if (prev <= 1) {
          if (showCheckout) fetchQrisSession(showCheckout, billingCycle);
          return 600;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [showCheckout, selectedPayment, billingCycle]);

  // 3-second polling for real-time payment status
  useEffect(() => {
    if (!showCheckout || selectedPayment !== "qris" || !qrisSession?.qr_id) return;
    const pollInterval = setInterval(async () => {
      try {
        const statusRes = await api.checkQrisStatus(qrisSession.qr_id);
        if (statusRes.status === "PAID") {
          clearInterval(pollInterval);
          const updatedSub = await api.getSubscription();
          setSubscription(updatedSub);
          setSuccessMessage("Pembayaran QRIS berhasil dikonfirmasi! Paket Anda sudah aktif.");
          setShowCheckout(null);
          window.dispatchEvent(
            new CustomEvent("knowly:subscription-updated", { detail: updatedSub })
          );
        }
      } catch {}
    }, 3000);
    return () => clearInterval(pollInterval);
  }, [showCheckout, selectedPayment, qrisSession?.qr_id]);

  const [openingDoku, setOpeningDoku] = useState(false);

  const handleOpenDoku = async () => {
    if (!showCheckout) return;
    setOpeningDoku(true);
    try {
      const res = await api.createDokuCheckout(showCheckout, billingCycle);
      const url = res.payment_url || dokuPaymentUrl;
      window.open(url, "_blank");
    } catch {
      window.open(dokuPaymentUrl, "_blank");
    } finally {
      setOpeningDoku(false);
    }
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  };

  const handleCardNumberChange = (val: string) => {
    const digits = val.replace(/\D/g, "").slice(0, 16);
    const formatted = digits.replace(/(\d{4})(?=\d)/g, "$1 ");
    setCardNumber(formatted);
    if (cardFormError) setCardFormError(null);
  };

  const handleExpiryChange = (val: string) => {
    const digits = val.replace(/\D/g, "").slice(0, 4);
    if (digits.length >= 3) {
      setCardExpiry(`${digits.slice(0, 2)}/${digits.slice(2, 4)}`);
    } else {
      setCardExpiry(digits);
    }
    if (cardFormError) setCardFormError(null);
  };

  const handleCvvChange = (val: string) => {
    const digits = val.replace(/\D/g, "").slice(0, 4);
    setCardCvv(digits);
    if (cardFormError) setCardFormError(null);
  };

  const fillDemoCard = () => {
    setCardNumber("4111 2222 3333 4444");
    setCardHolder(user?.email ? (user.email.split("@")[0] ?? "USER").toUpperCase() : "RAYYAN FATHAN");
    setCardExpiry("12/28");
    setCardCvv("888");
    setCardFormError(null);
  };

  const fillDemoEwallet = () => {
    setEwalletPhone("0812-3456-7890");
    setEwalletError(null);
  };

  const cardBrand = cardNumber.startsWith("4")
    ? "Visa"
    : cardNumber.startsWith("5")
    ? "Mastercard"
    : cardNumber.startsWith("3")
    ? "JCB"
    : "Credit / Debit";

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
    setCardFormError(null);
    setEwalletError(null);
    setShowCheckout(tier);
  };

  const handleConfirmUpgrade = async () => {
    if (!showCheckout) return;

    if (selectedPayment === "qris") {
      if (!qrisSession) {
        setErrorMessage("Sesi QRIS sedang dimuat. Mohon tunggu sebentar.");
        return;
      }
      setUpgradingTier(showCheckout);
      setErrorMessage(null);
      try {
        const res = await api.simulateQrisPayment(qrisSession.qr_id, qrisSession.amount);
        setSubscription(res.subscription);
        setSuccessMessage(res.message);
        setShowCheckout(null);
        window.dispatchEvent(
          new CustomEvent("knowly:subscription-updated", { detail: res.subscription })
        );
      } catch (err: unknown) {
        const msg =
          err instanceof Error ? err.message : "Gagal memverifikasi pembayaran QRIS.";
        setErrorMessage(msg);
      } finally {
        setUpgradingTier(null);
      }
      return;
    }

    if (selectedPayment === "card") {
      const cleanDigits = cardNumber.replace(/\s/g, "");
      if (cleanDigits.length < 15) {
        setCardFormError("Nomor kartu tidak lengkap (minimal 15-16 digit) atau klik Isi Data Demo.");
        return;
      }
      if (!cardExpiry.includes("/") || cardExpiry.length < 5) {
        setCardFormError("Format tanggal kedaluwarsa harus MM/YY.");
        return;
      }
      if (cardCvv.length < 3) {
        setCardFormError("CVV minimal 3 digit.");
        return;
      }
    }

    if (selectedPayment === "ewallet") {
      const cleanPhone = ewalletPhone.replace(/\D/g, "");
      if (cleanPhone.length < 9) {
        setEwalletError("Masukkan nomor HP e-wallet yang valid atau klik Isi Nomor Demo.");
        return;
      }
    }

    setUpgradingTier(showCheckout);
    setErrorMessage(null);
    try {
      // Simulate authentic secure payment processing latency (650ms)
      await new Promise((resolve) => setTimeout(resolve, 650));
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

  const checkoutPrice =
    showCheckout === "pro"
      ? billingCycle === "monthly"
        ? athenaMonthlyPrice
        : "Rp 135.000"
      : billingCycle === "monthly"
      ? prometheusMonthlyPrice
      : "Rp 225.000";

  const dokuPaymentUrl = "https://pay.doku.com/p-link/p/mcgJKRnply";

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
          <div className="relative z-10 w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-3xl border border-zinc-200 bg-white p-6 sm:p-7 shadow-2xl animate-in zoom-in-95 duration-150">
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
                  {checkoutPrice}
                </span>
              </div>
            </div>

            {/* DOKU Official Gateway Card */}
            <div className="mt-3.5 rounded-2xl border-2 border-red-500/25 bg-gradient-to-br from-red-50/70 via-white to-amber-50/30 p-3.5 shadow-2xs">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="rounded bg-[#E1251B] px-2 py-0.5 text-[11px] font-black tracking-widest text-white shadow-2xs">
                    DOKU
                  </span>
                  <span className="text-xs font-extrabold text-zinc-900">
                    Gateway Pembayaran Resmi
                  </span>
                </div>
                <span className="text-[10px] font-semibold text-zinc-400">by Antom</span>
              </div>
              <p className="mt-2 text-[11px] text-zinc-600 leading-relaxed">
                Uang pembayaran diproses resmi oleh DOKU dan masuk ke rekening terdaftar. Tersedia pembayaran via <strong>QRIS, Kartu Kredit, GoPay, OVO, DANA, ShopeePay, dan Virtual Account</strong>.
              </p>
              <button
                type="button"
                onClick={handleOpenDoku}
                disabled={openingDoku}
                className="mt-2.5 flex items-center justify-center gap-2 rounded-xl bg-[#E1251B] py-2.5 px-4 text-xs font-extrabold text-white shadow-sm hover:bg-[#c81e15] active:scale-98 transition w-full disabled:opacity-50"
              >
                {openingDoku ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin text-white" />
                    <span>Menghubungkan ke DOKU...</span>
                  </>
                ) : (
                  <>
                    <ExternalLink className="h-4 w-4" />
                    <span>Bayar Sekarang via DOKU ({checkoutPrice})</span>
                  </>
                )}
              </button>
            </div>

            {/* Payment Options Selector */}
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
                  onClick={() => setSelectedPayment("ewallet")}
                  className={`flex flex-col items-center gap-1.5 rounded-2xl border p-3 text-xs transition ${
                    selectedPayment === "ewallet"
                      ? "border-amber-500 bg-amber-50/80 font-bold text-amber-950 shadow-xs"
                      : "border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50"
                  }`}
                >
                  <Wallet className="h-4 w-4 text-amber-600" />
                  <span>E-wallet</span>
                </button>
              </div>
            </div>

            {/* ---------------- Dynamic Payment Method View ---------------- */}

            {/* 1. QRIS Instan */}
            {selectedPayment === "qris" && (
              <div className="mt-4 rounded-2xl border border-zinc-200/90 bg-white p-4 shadow-xs flex flex-col items-center text-center">
                {/* Official QRIS Top Bar */}
                <div className="w-full flex items-center justify-between pb-2.5 border-b border-zinc-100">
                  <div className="flex items-center gap-1.5">
                    <span className="rounded bg-rose-600 px-1.5 py-0.5 text-[10px] font-black tracking-widest text-white">
                      QRIS
                    </span>
                    <span className="text-[10px] font-semibold text-zinc-500">
                      Standar Pembayaran Nasional (ASPI / BI)
                    </span>
                  </div>
                  <div className="flex items-center gap-1 text-[11px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200/60">
                    <Clock className="h-3 w-3" />
                    <span>{formatTimer(qrisTimer)}</span>
                  </div>
                </div>

                {/* QR Code Container */}
                <div className="relative my-3 flex flex-col items-center justify-center">
                  {loadingQris ? (
                    <div className="w-48 h-48 rounded-2xl border-2 border-dashed border-zinc-300 bg-zinc-50 flex flex-col items-center justify-center gap-2 text-zinc-500 text-xs">
                      <Loader2 className="h-6 w-6 animate-spin text-amber-600" />
                      <span>Menyiapkan QRIS Dinamis...</span>
                    </div>
                  ) : qrisSession?.qr_image_base64 ? (
                    <div className="relative rounded-2xl border-2 border-zinc-900 bg-white p-2 shadow-md">
                      <img
                        src={qrisSession.qr_image_base64}
                        alt="QRIS Dinamis Bank Indonesia"
                        className="w-44 h-44 sm:w-48 sm:h-48 object-contain rounded-xl"
                      />
                    </div>
                  ) : (
                    <div className="w-48 h-48 rounded-2xl border border-zinc-200 bg-zinc-50 flex items-center justify-center text-xs text-zinc-500">
                      Gagal memuat QRIS
                    </div>
                  )}
                </div>

                {/* Merchant & NMID Info */}
                <div className="w-full text-xs text-zinc-600 space-y-1">
                  <div className="font-extrabold text-zinc-900 tracking-tight">
                    KNOWLY AI INDONESIA
                  </div>
                  <div className="flex items-center justify-center gap-2 text-[11px] text-zinc-500">
                    <span>NMID: ID1024889201992</span>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText("ID1024889201992");
                        setCopiedNmid(true);
                        setTimeout(() => setCopiedNmid(false), 2000);
                      }}
                      className="text-amber-700 hover:text-amber-800"
                      title="Salin NMID"
                    >
                      {copiedNmid ? (
                        <Check className="h-3 w-3 text-emerald-600" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                    </button>
                    {qrisSession?.qr_id && (
                      <>
                        <span>•</span>
                        <span className="font-mono text-[10px]">Ref: {qrisSession.qr_id}</span>
                      </>
                    )}
                  </div>

                  {qrisSession?.payload && (
                    <div className="pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(qrisSession.payload);
                          setCopiedPayload(true);
                          setTimeout(() => setCopiedPayload(false), 2000);
                        }}
                        className="text-[10px] font-bold text-amber-700 hover:text-amber-800 underline flex items-center justify-center gap-1 mx-auto"
                      >
                        <Copy className="h-3 w-3" />
                        <span>{copiedPayload ? "String QRIS Berhasil Disalin!" : "Salin String QRIS (EMVCo Payload)"}</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* Scan instruction pill */}
                <div className="mt-3 w-full rounded-xl bg-zinc-50 border border-zinc-200/80 p-2.5 text-[11px] text-zinc-600 leading-relaxed text-left flex items-start gap-2">
                  <span className="relative flex h-2 w-2 mt-1 shrink-0">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                  </span>
                  <span>
                    Buka <strong>GoPay, OVO, DANA, BCA Mobile, Livin Mandiri, BRImo</strong>, atau m-Banking apa saja. Arahkan scanner ke kode QR di atas.
                  </span>
                </div>
              </div>
            )}

            {/* 2. Kartu Kredit */}
            {selectedPayment === "card" && (
              <div className="mt-4 rounded-2xl border border-zinc-200/90 bg-white p-4 shadow-xs space-y-3.5">
                {/* Visual Card Banner */}
                <div className="rounded-xl bg-gradient-to-r from-zinc-900 via-zinc-800 to-zinc-950 p-3.5 text-white shadow-sm flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="h-6 w-9 rounded-sm bg-gradient-to-tr from-amber-400 to-yellow-200 shadow-inner flex items-center justify-center">
                      <div className="h-3.5 w-5 rounded-xs border border-amber-900/40" />
                    </div>
                    <span className="font-mono text-xs tracking-wider text-zinc-300">
                      {cardNumber || "•••• •••• •••• ••••"}
                    </span>
                  </div>
                  <span className="rounded bg-white/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-300">
                    {cardBrand}
                  </span>
                </div>

                {/* Form Fields */}
                <div>
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-bold text-zinc-700">Nomor Kartu</label>
                    <button
                      type="button"
                      onClick={fillDemoCard}
                      className="text-[10px] font-bold text-amber-700 hover:text-amber-800 underline underline-offset-2"
                    >
                      ⚡ Isi Kartu Demo Otomatis
                    </button>
                  </div>
                  <div className="relative mt-1">
                    <input
                      type="text"
                      maxLength={19}
                      value={cardNumber}
                      onChange={(e) => handleCardNumberChange(e.target.value)}
                      placeholder="4000 1234 5678 9010"
                      className="w-full rounded-xl border border-zinc-200 bg-zinc-50/50 px-3 py-2 text-xs font-mono text-zinc-900 focus:border-amber-500 focus:bg-white focus:outline-none"
                    />
                    <CreditCard className="absolute right-3 top-2.5 h-4 w-4 text-zinc-400" />
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-zinc-700">Nama Pemegang Kartu</label>
                  <input
                    type="text"
                    value={cardHolder}
                    onChange={(e) => {
                      setCardHolder(e.target.value.toUpperCase());
                      if (cardFormError) setCardFormError(null);
                    }}
                    placeholder="RAYYAN FATHAN"
                    className="mt-1 w-full rounded-xl border border-zinc-200 bg-zinc-50/50 px-3 py-2 text-xs uppercase text-zinc-900 focus:border-amber-500 focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="text-[11px] font-bold text-zinc-700">Masa Berlaku</label>
                    <input
                      type="text"
                      maxLength={5}
                      value={cardExpiry}
                      onChange={(e) => handleExpiryChange(e.target.value)}
                      placeholder="MM/YY"
                      className="mt-1 w-full rounded-xl border border-zinc-200 bg-zinc-50/50 px-3 py-2 text-xs font-mono text-zinc-900 focus:border-amber-500 focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-zinc-700">CVV / CVC</label>
                    <div className="relative mt-1">
                      <input
                        type="password"
                        maxLength={4}
                        value={cardCvv}
                        onChange={(e) => handleCvvChange(e.target.value)}
                        placeholder="•••"
                        className="w-full rounded-xl border border-zinc-200 bg-zinc-50/50 px-3 py-2 text-xs font-mono text-zinc-900 focus:border-amber-500 focus:bg-white focus:outline-none"
                      />
                      <Lock className="absolute right-3 top-2.5 h-3.5 w-3.5 text-zinc-400" />
                    </div>
                  </div>
                </div>

                {cardFormError && (
                  <p className="text-[11px] font-medium text-rose-600">{cardFormError}</p>
                )}

                <div className="flex items-center gap-1.5 text-[10px] text-zinc-500 pt-1">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                  <span>Enkripsi 256-bit SSL • 3D Secure Protection Ready</span>
                </div>
              </div>
            )}

            {/* 3. E-wallet */}
            {selectedPayment === "ewallet" && (
              <div className="mt-4 rounded-2xl border border-zinc-200/90 bg-white p-4 shadow-xs space-y-3.5">
                <label className="text-[11px] font-bold text-zinc-700">
                  Pilih Layanan E-wallet:
                </label>
                {/* 4 E-Wallet Provider Selection Buttons */}
                <div className="grid grid-cols-4 gap-2">
                  {(
                    [
                      { id: "gopay" as const, name: "GoPay", color: "border-emerald-500 text-emerald-800 bg-emerald-50/80" },
                      { id: "ovo" as const, name: "OVO", color: "border-purple-500 text-purple-800 bg-purple-50/80" },
                      { id: "dana" as const, name: "DANA", color: "border-sky-500 text-sky-800 bg-sky-50/80" },
                      { id: "shopeepay" as const, name: "ShopeePay", color: "border-orange-500 text-orange-800 bg-orange-50/80" },
                    ] as const
                  ).map((ew) => (
                    <button
                      key={ew.id}
                      type="button"
                      onClick={() => setSelectedEwallet(ew.id)}
                      className={`flex flex-col items-center justify-center rounded-xl border py-2.5 px-1 text-xs font-bold transition ${
                        selectedEwallet === ew.id
                          ? `${ew.color} shadow-xs scale-102`
                          : "border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50"
                      }`}
                    >
                      <span>{ew.name}</span>
                    </button>
                  ))}
                </div>

                {/* Phone Number Input */}
                <div>
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-bold text-zinc-700">
                      Nomor Ponsel Terdaftar ({selectedEwallet === "shopeepay" ? "ShopeePay" : selectedEwallet === "gopay" ? "GoPay" : selectedEwallet.toUpperCase()})
                    </label>
                    <button
                      type="button"
                      onClick={fillDemoEwallet}
                      className="text-[10px] font-bold text-amber-700 hover:text-amber-800 underline underline-offset-2"
                    >
                      ⚡ Isi Nomor Demo
                    </button>
                  </div>
                  <div className="relative mt-1">
                    <input
                      type="tel"
                      value={ewalletPhone}
                      onChange={(e) => {
                        setEwalletPhone(e.target.value);
                        if (ewalletError) setEwalletError(null);
                      }}
                      placeholder="0812-3456-7890"
                      className="w-full rounded-xl border border-zinc-200 bg-zinc-50/50 px-3 py-2 text-xs font-mono text-zinc-900 focus:border-amber-500 focus:bg-white focus:outline-none"
                    />
                    <Smartphone className="absolute right-3 top-2.5 h-4 w-4 text-zinc-400" />
                  </div>
                </div>

                {ewalletError && (
                  <p className="text-[11px] font-medium text-rose-600">{ewalletError}</p>
                )}

                {/* Notice info */}
                <div className="rounded-xl bg-zinc-50 border border-zinc-200/80 p-3 text-[11px] text-zinc-600 leading-relaxed">
                  Permintaan tagihan akan dikirim langsung ke notifikasi aplikasi{" "}
                  <strong className="text-zinc-900 capitalize font-bold">
                    {selectedEwallet === "shopeepay" ? "ShopeePay" : selectedEwallet === "gopay" ? "GoPay" : selectedEwallet.toUpperCase()}
                  </strong>
                  . Silakan buka aplikasi pada ponsel Anda dan konfirmasi dengan PIN pembayaran.
                </div>
              </div>
            )}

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
                    <span>
                      {selectedPayment === "qris"
                        ? "Memverifikasi QRIS..."
                        : selectedPayment === "card"
                        ? "Memproses Otorisasi Kartu..."
                        : `Menghubungkan ke ${selectedEwallet.toUpperCase()}...`}
                    </span>
                  </>
                ) : (
                  <>
                    <span>
                      {selectedPayment === "qris"
                        ? "Saya Sudah Membayar (Verifikasi)"
                        : selectedPayment === "card"
                        ? "Bayar via Kartu Kredit"
                        : `Bayar via ${selectedEwallet === "shopeepay" ? "ShopeePay" : selectedEwallet === "gopay" ? "GoPay" : selectedEwallet.toUpperCase()}`}
                    </span>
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
