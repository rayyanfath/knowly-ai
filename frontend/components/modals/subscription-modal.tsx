"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  ArrowLeft,
  Check,
  ChevronRight,
  CreditCard,
  Loader2,
  QrCode,
  Shield,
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
  const [selectedPayment, setSelectedPayment] = useState<"qris" | "card" | "va">("qris");
  const [mounted, setMounted] = useState(false);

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

            {/* Payment Method */}
            <div className="mt-4">
              <label className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider">
                Metode Pembayaran
              </label>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {(
                  [
                    { id: "qris" as const, icon: QrCode, label: "QRIS" },
                    { id: "card" as const, icon: CreditCard, label: "Kartu" },
                    { id: "va" as const, icon: Shield, label: "Virtual Acc" },
                  ] as const
                ).map((pm) => {
                  const Icon = pm.icon;
                  return (
                    <button
                      key={pm.id}
                      type="button"
                      onClick={() => setSelectedPayment(pm.id)}
                      className={`flex flex-col items-center gap-1 rounded-lg border p-2.5 text-xs transition ${
                        selectedPayment === pm.id
                          ? "border-amber-500/70 bg-amber-500/10 font-bold text-amber-300"
                          : "border-zinc-700 text-zinc-400 hover:bg-zinc-800"
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      <span>{pm.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="mt-6 flex gap-2">
              <button
                type="button"
                onClick={() => setShowCheckout(null)}
                className="flex-1 rounded-lg border border-zinc-700 py-2.5 text-xs font-semibold text-zinc-300 hover:bg-zinc-800 transition"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmUpgrade}
                disabled={Boolean(upgradingTier)}
                className="flex-[2] flex items-center justify-center gap-2 rounded-lg bg-white py-2.5 text-xs font-bold text-zinc-900 hover:bg-zinc-200 active:scale-[0.98] transition disabled:opacity-50"
              >
                {upgradingTier ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Memproses...</span>
                  </>
                ) : (
                  <>
                    <span>Bayar & Aktifkan</span>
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
