"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  ArrowLeft,
  Check,
  ChevronRight,
  Clock,
  Copy,
  CreditCard,
  ExternalLink,
  Loader2,
  Lock,
  QrCode,
  Shield,
  ShieldCheck,
  Smartphone,
  Wallet,
  X,
} from "lucide-react";
import { api } from "@/lib/api";
import { SubscriptionInfo } from "@/lib/schemas";

/* ------------------------------------------------------------------ */
/*  Knowly AI — Subscription Plans (Claude-style Dark Pricing Page)   */
/* ------------------------------------------------------------------ */

interface SubscriptionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  initialTier?: string;
}

/* Simple SVG tier icons (matching Claude's line-art style) */
function StarterIcon() {
  return (
    <svg width="48" height="48" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="24" cy="24" r="18" stroke="currentColor" strokeWidth="1.5" opacity="0.5" />
      <circle cx="24" cy="24" r="4" stroke="currentColor" strokeWidth="1.5" />
      <line x1="24" y1="6" x2="24" y2="20" stroke="currentColor" strokeWidth="1.5" />
      <line x1="24" y1="28" x2="24" y2="42" stroke="currentColor" strokeWidth="1.5" />
      <line x1="6" y1="24" x2="20" y2="24" stroke="currentColor" strokeWidth="1.5" />
      <line x1="28" y1="24" x2="42" y2="24" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

function ProIcon() {
  return (
    <svg width="48" height="48" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
      <line x1="24" y1="4" x2="24" y2="44" stroke="currentColor" strokeWidth="1.5" />
      <line x1="24" y1="12" x2="36" y2="12" stroke="currentColor" strokeWidth="1.5" />
      <line x1="24" y1="20" x2="36" y2="20" stroke="currentColor" strokeWidth="1.5" />
      <line x1="24" y1="28" x2="36" y2="28" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="36" cy="12" r="3" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="36" cy="20" r="3" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="36" cy="28" r="3" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="24" cy="4" r="2" fill="currentColor" />
      <circle cx="24" cy="44" r="2" fill="currentColor" />
    </svg>
  );
}

function UnlimitedIcon() {
  return (
    <svg width="48" height="48" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="24" cy="16" r="8" stroke="currentColor" strokeWidth="1.5" />
      <line x1="24" y1="24" x2="24" y2="44" stroke="currentColor" strokeWidth="1.5" />
      <line x1="24" y1="30" x2="14" y2="20" stroke="currentColor" strokeWidth="1.5" />
      <line x1="24" y1="30" x2="34" y2="20" stroke="currentColor" strokeWidth="1.5" />
      <line x1="24" y1="36" x2="16" y2="28" stroke="currentColor" strokeWidth="1.5" />
      <line x1="24" y1="36" x2="32" y2="28" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="24" cy="16" r="3" fill="currentColor" opacity="0.3" />
    </svg>
  );
}

export function SubscriptionModal({
  isOpen,
  onClose,
  onSuccess,
}: SubscriptionModalProps) {
  const [billingCycle, setBillingCycle] = useState<"monthly" | "yearly">("monthly");
  const [subscription, setSubscription] = useState<SubscriptionInfo | null>(null);
  const [loading, setLoading] = useState(false);
  const [upgradingTier, setUpgradingTier] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [showCheckout, setShowCheckout] = useState<"pro" | "unlimited" | null>(null);
  const [selectedPayment, setSelectedPayment] = useState<"qris" | "card" | "ewallet">("qris");
  const [mounted, setMounted] = useState(false);

  // QRIS state
  const [qrisTimer, setQrisTimer] = useState(894);
  const [copiedNmid, setCopiedNmid] = useState(false);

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

  // QRIS timer countdown
  useEffect(() => {
    if (!showCheckout || selectedPayment !== "qris") return;
    const interval = setInterval(() => {
      setQrisTimer((prev) => (prev > 0 ? prev - 1 : 900));
    }, 1000);
    return () => clearInterval(interval);
  }, [showCheckout, selectedPayment]);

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
    setCardHolder("RAYYAN FATHAN");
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
    : "Card";

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) {
      setSuccessMessage(null);
      setErrorMessage(null);
      setShowCheckout(null);
      return;
    }
    let isMounted = true;
    setLoading(true);
    api
      .getSubscription()
      .then((data) => {
        if (isMounted) setSubscription(data);
      })
      .catch(() => {})
      .finally(() => {
        if (isMounted) setLoading(false);
      });
    return () => {
      isMounted = false;
    };
  }, [isOpen]);

  if (!isOpen || !mounted) return null;

  const currentTier = (subscription?.tier || "free").toLowerCase();

  const handleStartUpgrade = (tier: "pro" | "unlimited") => {
    if (tier === currentTier) return;
    setCardFormError(null);
    setEwalletError(null);
    setShowCheckout(tier);
  };

  const handleConfirmUpgrade = async () => {
    if (!showCheckout) return;

    if (selectedPayment === "card") {
      const cleanDigits = cardNumber.replace(/\s/g, "");
      if (cleanDigits.length < 15) {
        setCardFormError("Nomor kartu tidak lengkap (16 digit) atau klik Isi Data Demo.");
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
      await new Promise((resolve) => setTimeout(resolve, 650));
      const res = await api.upgradeSubscription(showCheckout, billingCycle);
      setSubscription(res.subscription);
      setSuccessMessage(res.message);
      setShowCheckout(null);
      window.dispatchEvent(
        new CustomEvent("knowly:subscription-updated", { detail: res.subscription })
      );
      if (onSuccess) onSuccess();
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Gagal memproses langganan. Silakan coba lagi.";
      setErrorMessage(msg);
    } finally {
      setUpgradingTier(null);
    }
  };

  const proMonthly = "Rp 15.000";
  const proYearly = "Rp 11.250";
  const unlimitedMonthly = "Rp 25.000";
  const unlimitedYearly = "Rp 18.750";

  /* ---- Main modal layout ---- */
  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[100] flex items-center justify-center animate-in fade-in duration-200"
    >
      {/* Backdrop */}
      <div className="fixed inset-0 bg-black/80 backdrop-blur-sm" onClick={onClose} />

      {/* Full dark container */}
      <div className="relative z-10 flex w-full max-w-[960px] flex-col overflow-hidden rounded-2xl bg-[#1a1a1a] shadow-2xl mx-3 sm:mx-4 max-h-[95vh] overflow-y-auto">
        {/* Back / Close button */}
        <div className="flex items-center justify-between px-6 pt-5 pb-0">
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full text-zinc-400 hover:bg-zinc-800 hover:text-white transition"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full text-zinc-400 hover:bg-zinc-800 hover:text-white transition"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Title */}
        <div className="px-6 pt-6 pb-2 text-center">
          <h1 className="text-2xl sm:text-3xl font-semibold text-white tracking-tight">
            Paket yang tumbuh bersama Anda
          </h1>
        </div>

        {/* Individual / Tim toggle */}
        <div className="flex justify-center py-4">
          <div className="inline-flex rounded-full border border-zinc-700 p-0.5 text-sm">
            <button
              type="button"
              className="rounded-full bg-white px-5 py-1.5 text-sm font-medium text-zinc-900 transition"
            >
              Individual
            </button>
            <button
              type="button"
              className="rounded-full px-5 py-1.5 text-sm font-medium text-zinc-400 hover:text-white transition"
            >
              Tim & Enterprise
            </button>
          </div>
        </div>

        {/* Success / Error Banners */}
        {successMessage && (
          <div className="mx-6 mb-2 flex items-center gap-2 rounded-xl bg-emerald-900/40 border border-emerald-700/50 p-3 text-xs font-semibold text-emerald-300 animate-in slide-in-from-top-2">
            <Check className="h-4 w-4 text-emerald-400 shrink-0" />
            <span>{successMessage}</span>
          </div>
        )}
        {errorMessage && (
          <div className="mx-6 mb-2 flex items-center gap-2 rounded-xl bg-red-900/40 border border-red-700/50 p-3 text-xs font-semibold text-red-300 animate-in slide-in-from-top-2">
            <X className="h-4 w-4 text-red-400 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* ========== Pricing Cards ========== */}
        <div className="grid grid-cols-1 gap-4 px-6 pb-8 pt-2 sm:grid-cols-3">

          {/* ---- Card 1: Rhea (Free) ---- */}
          <div className="flex flex-col rounded-xl border border-zinc-700/70 bg-[#1a1a1a] p-6">
            {/* Icon */}
            <div className="mb-5 text-zinc-400">
              <StarterIcon />
            </div>

            {/* Title row */}
            <div className="flex items-center gap-2">
              <h3 className="text-lg font-semibold text-white">Rhea</h3>
              {currentTier === "free" && (
                <span className="rounded-md border border-zinc-600 px-2 py-0.5 text-[11px] font-medium text-zinc-400">
                  Free Plan
                </span>
              )}
            </div>
            <p className="mt-1 text-sm text-zinc-500">
              Mulai eksplorasi Knowly AI
            </p>

            {/* Price */}
            <div className="mt-5 flex items-baseline gap-1.5">
              <span className="text-3xl font-bold text-white">Rp 0</span>
            </div>

            {/* Divider */}
            <div className="my-6 border-t border-zinc-700/60" />

            {/* Feature list */}
            <ul className="space-y-3 text-sm text-zinc-400">
              <li className="flex items-start gap-2.5">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-zinc-500" />
                <span>Tanya-jawab dokumen PDF & ringkasan kilat</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-zinc-500" />
                <span>50 Kredit AI per bulan</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-zinc-500" />
                <span>3 unggahan PDF / bulan (10 MB, 50 hal.)</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-zinc-500" />
                <span>Model AI standar (MiniLM & Knowly 2.5)</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-zinc-500" />
                <span>Grounded verifiable page citations</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-zinc-500" />
                <span>Riwayat chat 7 hari</span>
              </li>
            </ul>
          </div>

          {/* ---- Card 2: Athena ---- */}
          <div className="flex flex-col rounded-xl border border-zinc-700/70 bg-[#1a1a1a] p-6">
            {/* Icon */}
            <div className="mb-5 text-zinc-400">
              <ProIcon />
            </div>

            {/* Title row */}
            <div className="flex items-center gap-2">
              <h3 className="text-lg font-semibold text-white">Athena</h3>
              {currentTier === "pro" && (
                <span className="rounded-md border border-zinc-600 px-2 py-0.5 text-[11px] font-medium text-zinc-400">
                  Paket saat ini
                </span>
              )}
            </div>
            <p className="mt-1 text-sm text-zinc-500">
              Riset, coding, dan analisis mendalam
            </p>

            {/* Price + Billing Toggle */}
            <div className="mt-5">
              <div className="flex items-baseline gap-1.5">
                <span className="text-3xl font-bold text-white">
                  {billingCycle === "monthly" ? proMonthly : proYearly}
                </span>
                <span className="text-sm text-zinc-500">
                  / bulan
                </span>
              </div>
              <p className="mt-1 text-xs text-zinc-500">
                {billingCycle === "monthly"
                  ? "USD $4 / month (ditagih bulanan)"
                  : "USD $3 / month · ditagih Rp 135.000 / tahun (Hemat 25%)"}
              </p>
            </div>

            {/* Monthly / Yearly toggle */}
            <div className="mt-3 inline-flex self-start rounded-full border border-zinc-700 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setBillingCycle("monthly")}
                className={`rounded-full px-3.5 py-1 font-medium transition ${
                  billingCycle === "monthly"
                    ? "bg-white text-zinc-900"
                    : "text-zinc-400 hover:text-white"
                }`}
              >
                Bulanan
              </button>
              <button
                type="button"
                onClick={() => setBillingCycle("yearly")}
                className={`flex items-center gap-1.5 rounded-full px-3.5 py-1 font-medium transition ${
                  billingCycle === "yearly"
                    ? "bg-white text-zinc-900"
                    : "text-zinc-400 hover:text-white"
                }`}
              >
                <span>Tahunan</span>
                <span className="text-[10px] font-semibold text-emerald-400">
                  · Hemat 25%
                </span>
              </button>
            </div>

            {/* CTA Button */}
            <button
              type="button"
              onClick={() => handleStartUpgrade("pro")}
              disabled={currentTier === "pro" || loading}
              className={`mt-5 w-full rounded-lg py-2.5 text-sm font-semibold transition active:scale-[0.98] ${
                currentTier === "pro"
                  ? "cursor-default bg-zinc-700 text-zinc-400"
                  : "bg-white text-zinc-900 hover:bg-zinc-200"
              }`}
            >
              {currentTier === "pro" ? "Paket saat ini" : "Dapatkan paket Athena"}
            </button>
            <p className="mt-2 text-center text-[11px] text-zinc-500">
              Tanpa komitmen · Batalkan kapan saja
            </p>

            {/* Divider */}
            <div className="my-5 border-t border-zinc-700/60" />

            {/* Feature list */}
            <p className="mb-3 text-xs font-medium text-zinc-400">
              Semua di Rhea, ditambah:
            </p>
            <ul className="space-y-3 text-sm text-zinc-400">
              <li className="flex items-start gap-2.5">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-zinc-500" />
                <span>500 Kredit AI per bulan</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-zinc-500" />
                <span>30 unggahan PDF / bulan (50 MB, 300 hal.)</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-zinc-500" />
                <span>Multi-PDF workspace (hingga 5 dokumen)</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-zinc-500" />
                <span>Akses model flagship (Q-Jel & GP)</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-zinc-500" />
                <span>Ekspor chat ke Markdown, PDF & JSON</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-zinc-500" />
                <span>Riwayat chat selamanya & memori lintas dokumen</span>
              </li>
            </ul>
          </div>

          {/* ---- Card 3: Prometheus ---- */}
          <div className="flex flex-col rounded-xl border border-zinc-700/70 bg-[#1a1a1a] p-6">
            {/* Icon */}
            <div className="mb-5 text-zinc-400">
              <UnlimitedIcon />
            </div>

            {/* Title row */}
            <div className="flex items-center gap-2">
              <h3 className="text-lg font-semibold text-white">Prometheus</h3>
              {currentTier === "unlimited" && (
                <span className="rounded-md border border-zinc-600 px-2 py-0.5 text-[11px] font-medium text-zinc-400">
                  Paket saat ini
                </span>
              )}
            </div>
            <p className="mt-1 text-sm text-zinc-500">
              Batas lebih tinggi, akses prioritas
            </p>

            {/* Price */}
            <div className="mt-5">
              <div className="flex items-baseline gap-1.5">
                <span className="text-sm font-medium text-zinc-500">Mulai dari</span>
                <span className="text-3xl font-bold text-white">
                  {billingCycle === "monthly" ? unlimitedMonthly : unlimitedYearly}
                </span>
              </div>
              <p className="mt-1 text-xs text-zinc-500">
                {billingCycle === "monthly"
                  ? "USD $15 / month (/ bulan, ditagih bulanan)"
                  : "USD $11.25 / month · / bulan, ditagih Rp 225.000 / tahun (Hemat 25%)"}
              </p>
            </div>

            {/* CTA Button */}
            <button
              type="button"
              onClick={() => handleStartUpgrade("unlimited")}
              disabled={currentTier === "unlimited" || loading}
              className={`mt-5 w-full rounded-lg border py-2.5 text-sm font-semibold transition active:scale-[0.98] ${
                currentTier === "unlimited"
                  ? "cursor-default border-zinc-700 bg-zinc-800 text-zinc-500"
                  : "border-zinc-600 text-white hover:bg-zinc-800"
              }`}
            >
              {currentTier === "unlimited"
                ? "Paket saat ini"
                : "Get Ultra plan"}
            </button>
            <p className="mt-2 text-center text-[11px] text-zinc-500">
              Tanpa komitmen · Batalkan kapan saja
            </p>

            {/* Divider */}
            <div className="my-5 border-t border-zinc-700/60" />

            {/* Feature list */}
            <p className="mb-3 text-xs font-medium text-zinc-400">
              Semua di Athena, ditambah:
            </p>
            <ul className="space-y-3 text-sm text-zinc-400">
              <li className="flex items-start gap-2.5">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                <span>Kueri AI tanpa batas kuota (Unlimited)</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                <span>Unggahan tanpa batas (200 MB, 1.000 hal. per berkas)</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                <span>Multi-dokumen workspace (hingga 20 dokumen)</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                <span>Dedicated high-speed inference node</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                <span>Bandingkan dua dokumen side-by-side</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                <span>Early access ke model Knowly AI generasi terbaru</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                <span>Audit log keamanan & dukungan prioritas 24/7</span>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* ========== Checkout Confirmation Dialog ========== */}
      {showCheckout && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
            onClick={() => setShowCheckout(null)}
          />
          <div className="relative z-10 w-full max-w-md overflow-hidden rounded-2xl border border-zinc-700 bg-[#222] p-6 shadow-2xl animate-in zoom-in-95 duration-150">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-zinc-700/60 pb-3">
              <h3 className="text-sm font-bold text-white">
                Konfirmasi Pembayaran
              </h3>
              <button
                type="button"
                onClick={() => setShowCheckout(null)}
                className="rounded-full p-1 text-zinc-400 hover:bg-zinc-700 hover:text-white transition"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Order Summary */}
            <div className="mt-4 rounded-xl bg-zinc-800/80 border border-zinc-700/60 p-3.5 text-xs text-zinc-300">
              <div className="flex justify-between font-bold">
                <span>Paket yang Dipilih:</span>
                <span className="uppercase text-white">
                  {showCheckout === "pro"
                    ? "Athena (500 Kredit)"
                    : "Prometheus (Unlimited)"}
                </span>
              </div>
              <div className="mt-1.5 flex justify-between text-zinc-400">
                <span>Siklus Penagihan:</span>
                <span className="capitalize">
                  {billingCycle === "monthly" ? "Bulanan" : "Tahunan"}
                </span>
              </div>
              <div className="mt-2 pt-2 border-t border-zinc-700/60 flex justify-between font-extrabold text-sm text-white">
                <span>Total:</span>
                <span className="text-amber-400">
                  {showCheckout === "pro"
                    ? billingCycle === "monthly"
                      ? proMonthly
                      : "Rp 135.000"
                    : billingCycle === "monthly"
                    ? unlimitedMonthly
                    : "Rp 225.000"}
                </span>
              </div>
            </div>

            {/* DOKU Gateway Card */}
            <div className="mt-3 rounded-xl border border-red-500/30 bg-red-950/20 p-3 text-left">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <span className="rounded bg-[#E1251B] px-1.5 py-0.5 text-[10px] font-black tracking-widest text-white">
                    DOKU
                  </span>
                  <span className="text-xs font-bold text-white">
                    Gateway Pembayaran Resmi
                  </span>
                </div>
                <span className="text-[10px] text-zinc-400">by Antom</span>
              </div>
              <p className="mt-1.5 text-[10px] text-zinc-300 leading-relaxed">
                Pembayaran diproses resmi via DOKU. Terima <strong>QRIS, Kartu Kredit, GoPay, OVO, DANA, ShopeePay, dan Transfer Bank</strong>.
              </p>
              <a
                href="https://pay.doku.com/p-link/p/mcgJKRnply"
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 flex items-center justify-center gap-1.5 rounded-lg bg-[#E1251B] py-2 px-3 text-xs font-bold text-white shadow-xs hover:bg-[#c81e15] active:scale-98 transition w-full"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span>Bayar Sekarang via DOKU</span>
              </a>
            </div>

            {/* Payment Method Selector */}
            <div className="mt-4">
              <label className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider">
                Metode Pembayaran
              </label>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {(
                  [
                    { id: "qris" as const, icon: QrCode, label: "QRIS Instan" },
                    { id: "card" as const, icon: CreditCard, label: "Kartu Kredit" },
                    { id: "ewallet" as const, icon: Wallet, label: "E-wallet" },
                  ] as const
                ).map((pm) => {
                  const Icon = pm.icon;
                  return (
                    <button
                      key={pm.id}
                      type="button"
                      onClick={() => setSelectedPayment(pm.id)}
                      className={`flex flex-col items-center gap-1 rounded-xl border p-2.5 text-xs transition ${
                        selectedPayment === pm.id
                          ? "border-amber-500/80 bg-amber-500/15 font-bold text-amber-300 shadow-xs"
                          : "border-zinc-700/80 text-zinc-400 hover:bg-zinc-800"
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      <span>{pm.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* ---------------- Dynamic Payment View ---------------- */}

            {/* 1. QRIS */}
            {selectedPayment === "qris" && (
              <div className="mt-3.5 rounded-xl border border-zinc-700/70 bg-zinc-900/90 p-3.5 text-center flex flex-col items-center">
                <div className="w-full flex items-center justify-between pb-2 border-b border-zinc-800 text-[10px]">
                  <span className="rounded bg-rose-600 px-1.5 py-0.5 font-black tracking-widest text-white">
                    QRIS
                  </span>
                  <div className="flex items-center gap-1 font-bold text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-full border border-amber-500/30">
                    <Clock className="h-3 w-3" />
                    <span>{formatTimer(qrisTimer)}</span>
                  </div>
                </div>

                <div className="my-2.5 rounded-xl border-2 border-white bg-white p-2.5 shadow-md">
                  <svg width="140" height="140" viewBox="0 0 180 180" className="w-32 h-32">
                    <rect width="180" height="180" fill="#ffffff" />
                    <rect x="10" y="10" width="45" height="45" rx="6" fill="#18181b" />
                    <rect x="18" y="18" width="29" height="29" rx="3" fill="#ffffff" />
                    <rect x="24" y="24" width="17" height="17" rx="2" fill="#18181b" />
                    <rect x="125" y="10" width="45" height="45" rx="6" fill="#18181b" />
                    <rect x="133" y="18" width="29" height="29" rx="3" fill="#ffffff" />
                    <rect x="139" y="24" width="17" height="17" rx="2" fill="#18181b" />
                    <rect x="10" y="125" width="45" height="45" rx="6" fill="#18181b" />
                    <rect x="18" y="133" width="29" height="29" rx="3" fill="#ffffff" />
                    <rect x="24" y="139" width="17" height="17" rx="2" fill="#18181b" />
                    <rect x="62" y="12" width="6" height="6" fill="#18181b" />
                    <rect x="86" y="12" width="6" height="6" fill="#18181b" />
                    <rect x="110" y="12" width="6" height="6" fill="#18181b" />
                    <rect x="62" y="62" width="6" height="6" fill="#18181b" />
                    <rect x="98" y="62" width="6" height="6" fill="#18181b" />
                    <rect x="134" y="62" width="6" height="6" fill="#18181b" />
                    <rect x="62" y="125" width="6" height="6" fill="#18181b" />
                    <rect x="104" y="137" width="6" height="6" fill="#18181b" />
                    <rect x="146" y="152" width="6" height="6" fill="#18181b" />
                    <rect x="65" y="65" width="50" height="50" rx="10" fill="#ffffff" stroke="#e4e4e7" strokeWidth="1.5" />
                    <circle cx="90" cy="90" r="16" fill="#f59e0b" fillOpacity="0.15" />
                    <text x="90" y="95" textAnchor="middle" fill="#d97706" fontSize="14" fontWeight="bold">
                      K
                    </text>
                  </svg>
                </div>

                <div className="text-[11px] text-zinc-400">
                  <div className="font-bold text-zinc-200">KNOWLY AI INDONESIA</div>
                  <div className="mt-0.5 flex items-center justify-center gap-1.5 text-zinc-500 text-[10px]">
                    <span>NMID: ID1024889201992</span>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText("ID1024889201992");
                        setCopiedNmid(true);
                        setTimeout(() => setCopiedNmid(false), 2000);
                      }}
                      className="text-amber-400 hover:text-amber-300"
                    >
                      {copiedNmid ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                    </button>
                  </div>
                </div>

                <div className="mt-2.5 w-full rounded-lg bg-zinc-800/80 p-2 text-[10px] text-zinc-400 text-left flex items-start gap-1.5 border border-zinc-700/50">
                  <span className="relative flex h-2 w-2 mt-0.5 shrink-0">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                  </span>
                  <span>Scan via BCA, Mandiri, GoPay, OVO, DANA, atau m-Banking pilihan Anda.</span>
                </div>
              </div>
            )}

            {/* 2. Kartu Kredit */}
            {selectedPayment === "card" && (
              <div className="mt-3.5 rounded-xl border border-zinc-700/70 bg-zinc-900/90 p-3.5 space-y-2.5 text-left">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-zinc-300">Nomor Kartu ({cardBrand})</span>
                  <button
                    type="button"
                    onClick={fillDemoCard}
                    className="text-[10px] font-bold text-amber-400 hover:text-amber-300 underline"
                  >
                    ⚡ Isi Demo
                  </button>
                </div>
                <input
                  type="text"
                  maxLength={19}
                  value={cardNumber}
                  onChange={(e) => handleCardNumberChange(e.target.value)}
                  placeholder="4000 1234 5678 9010"
                  className="w-full rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-1.5 text-xs font-mono text-white focus:border-amber-400 focus:outline-none"
                />

                <div>
                  <span className="text-[11px] font-bold text-zinc-300">Nama Pemegang Kartu</span>
                  <input
                    type="text"
                    value={cardHolder}
                    onChange={(e) => {
                      setCardHolder(e.target.value.toUpperCase());
                      if (cardFormError) setCardFormError(null);
                    }}
                    placeholder="RAYYAN FATHAN"
                    className="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-1.5 text-xs uppercase text-white focus:border-amber-400 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <span className="text-[11px] font-bold text-zinc-300">Masa Berlaku</span>
                    <input
                      type="text"
                      maxLength={5}
                      value={cardExpiry}
                      onChange={(e) => handleExpiryChange(e.target.value)}
                      placeholder="MM/YY"
                      className="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-1.5 text-xs font-mono text-white focus:border-amber-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <span className="text-[11px] font-bold text-zinc-300">CVV / CVC</span>
                    <input
                      type="password"
                      maxLength={4}
                      value={cardCvv}
                      onChange={(e) => handleCvvChange(e.target.value)}
                      placeholder="•••"
                      className="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-1.5 text-xs font-mono text-white focus:border-amber-400 focus:outline-none"
                    />
                  </div>
                </div>

                {cardFormError && (
                  <p className="text-[10px] font-medium text-rose-400">{cardFormError}</p>
                )}

                <div className="flex items-center gap-1.5 text-[10px] text-zinc-500 pt-0.5">
                  <ShieldCheck className="h-3 w-3 text-emerald-400" />
                  <span>Enkripsi 256-bit SSL • 3D Secure Protection</span>
                </div>
              </div>
            )}

            {/* 3. E-wallet */}
            {selectedPayment === "ewallet" && (
              <div className="mt-3.5 rounded-xl border border-zinc-700/70 bg-zinc-900/90 p-3.5 space-y-2.5 text-left">
                <span className="text-[11px] font-bold text-zinc-300">Pilih E-wallet</span>
                <div className="grid grid-cols-4 gap-1.5">
                  {(
                    [
                      { id: "gopay" as const, name: "GoPay" },
                      { id: "ovo" as const, name: "OVO" },
                      { id: "dana" as const, name: "DANA" },
                      { id: "shopeepay" as const, name: "ShopeePay" },
                    ] as const
                  ).map((ew) => (
                    <button
                      key={ew.id}
                      type="button"
                      onClick={() => setSelectedEwallet(ew.id)}
                      className={`rounded-lg border py-2 text-[11px] font-bold transition ${
                        selectedEwallet === ew.id
                          ? "border-amber-500 bg-amber-500/20 text-amber-300"
                          : "border-zinc-700 text-zinc-400 hover:bg-zinc-800"
                      }`}
                    >
                      {ew.name}
                    </button>
                  ))}
                </div>

                <div className="flex items-center justify-between pt-1">
                  <span className="text-[11px] font-bold text-zinc-300">Nomor HP Terdaftar</span>
                  <button
                    type="button"
                    onClick={fillDemoEwallet}
                    className="text-[10px] font-bold text-amber-400 hover:text-amber-300 underline"
                  >
                    ⚡ Isi Demo
                  </button>
                </div>
                <div className="relative">
                  <input
                    type="tel"
                    value={ewalletPhone}
                    onChange={(e) => {
                      setEwalletPhone(e.target.value);
                      if (ewalletError) setEwalletError(null);
                    }}
                    placeholder="0812-3456-7890"
                    className="w-full rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-1.5 text-xs font-mono text-white focus:border-amber-400 focus:outline-none"
                  />
                  <Smartphone className="absolute right-3 top-2 h-3.5 w-3.5 text-zinc-400" />
                </div>

                {ewalletError && (
                  <p className="text-[10px] font-medium text-rose-400">{ewalletError}</p>
                )}

                <div className="rounded-lg bg-zinc-800/80 p-2 text-[10px] text-zinc-400 leading-relaxed border border-zinc-700/50">
                  Tagihan akan dikirimkan ke aplikasi{" "}
                  <strong className="text-zinc-200 capitalize font-bold">
                    {selectedEwallet === "shopeepay" ? "ShopeePay" : selectedEwallet === "gopay" ? "GoPay" : selectedEwallet.toUpperCase()}
                  </strong>
                  . Konfirmasi PIN di ponsel Anda untuk menyelesaikan.
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="mt-5 flex gap-2">
              <button
                type="button"
                onClick={() => setShowCheckout(null)}
                className="flex-1 rounded-xl border border-zinc-700 py-2.5 text-xs font-semibold text-zinc-300 hover:bg-zinc-800 transition"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmUpgrade}
                disabled={Boolean(upgradingTier)}
                className="flex-[2] flex items-center justify-center gap-2 rounded-xl bg-white py-2.5 text-xs font-bold text-zinc-900 hover:bg-zinc-200 active:scale-[0.98] transition disabled:opacity-50"
              >
                {upgradingTier ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>
                      {selectedPayment === "qris"
                        ? "Memverifikasi..."
                        : selectedPayment === "card"
                        ? "Otorisasi Kartu..."
                        : `Menghubungkan ${selectedEwallet.toUpperCase()}...`}
                    </span>
                  </>
                ) : (
                  <>
                    <span>
                      {selectedPayment === "qris"
                        ? "Saya Sudah Membayar"
                        : selectedPayment === "card"
                        ? "Bayar via Kartu"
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
    </div>,
    document.body
  );
}
