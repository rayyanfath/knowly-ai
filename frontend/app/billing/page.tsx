"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  Check,
  Crown,
  FileText,
  Loader2,
  Sparkles,
  TrendingUp,
  Zap,
} from "lucide-react";
import { api, tokenStore } from "@/lib/api";
import { InvoiceItem, SubscriptionInfo, UsageStats } from "@/lib/schemas";
import { useLanguage } from "@/hooks/use-language";
import { LanguageSwitcher } from "@/components/language-switcher";
import { Footer } from "@/components/footer";
import { AsciiLogoShowcase } from "@/components/ascii-logo-showcase";

function tierDisplayName(tier: string): string {
  switch (tier.toLowerCase()) {
    case "pro":
      return "Athena";
    case "unlimited":
      return "Prometheus";
    default:
      return "Rhea";
  }
}

function tierColor(tier: string): string {
  switch (tier.toLowerCase()) {
    case "pro":
      return "text-zinc-950";
    case "unlimited":
      return "text-amber-600";
    default:
      return "text-zinc-600";
  }
}

function tierBadgeBg(tier: string): string {
  switch (tier.toLowerCase()) {
    case "pro":
      return "bg-zinc-900 text-white";
    case "unlimited":
      return "bg-gradient-to-r from-amber-500 to-amber-600 text-white";
    default:
      return "bg-zinc-100 text-zinc-700 border border-zinc-200";
  }
}

function ProgressBar({
  value,
  max,
  color = "bg-zinc-900",
}: {
  value: number;
  max: number;
  color?: string;
}) {
  const pct = max <= 0 ? 0 : Math.min(100, (value / max) * 100);
  return (
    <div className="h-2 w-full rounded-full bg-zinc-100 overflow-hidden">
      <div
        className={`h-full rounded-full transition-all duration-500 ${color}`}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

export default function BillingPage() {
  const router = useRouter();
  const { t, formatDate, formatCurrency } = useLanguage();
  const [subscription, setSubscription] = useState<SubscriptionInfo | null>(null);
  const [usage, setUsage] = useState<UsageStats | null>(null);
  const [invoices, setInvoices] = useState<InvoiceItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = tokenStore.get();
    if (!token) {
      router.push("/login?redirect=/billing");
      return;
    }

    let active = true;
    Promise.all([
      api.getSubscription().catch(() => null),
      api.getUsageStats().catch(() => null),
      api.getInvoices().catch(() => null),
    ])
      .then(([sub, usg, inv]) => {
        if (!active) return;
        if (sub) setSubscription(sub);
        if (usg) setUsage(usg);
        if (inv) setInvoices(inv);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [router]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white">
        <Loader2 className="h-6 w-6 animate-spin text-zinc-400" />
      </div>
    );
  }

  const tier = subscription?.tier || "free";
  const creditsBalance = usage?.credits_balance ?? subscription?.credits_balance ?? 50;
  const creditsTotal = usage?.credits_total ?? subscription?.credits_total ?? 50;
  const isUnlimited = tier === "unlimited";

  const uploadsMonth = usage?.uploads_this_month ?? 0;
  const maxUploads = usage?.limits.max_uploads_per_month ?? 3;
  const maxFileSizeMb = usage?.limits.max_file_size_mb ?? 10;
  const maxPages = usage?.limits.max_pages_per_pdf ?? 50;

  return (
    <div className="min-h-screen w-full bg-gradient-to-b from-white via-[#fafafb] to-[#f4f5f7] text-zinc-900 flex flex-col font-sans antialiased">
      {/* Header */}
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
            <span className="font-extrabold text-sm tracking-tight text-zinc-950">
              Knowly AI
            </span>
            <span className="text-xs text-zinc-400 font-medium">/ Billing</span>
          </div>
        </div>
        <div className="flex items-center gap-2.5">
          <LanguageSwitcher />
          <Link
            href="/subscriptions"
            className="flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3.5 py-1.5 text-xs font-bold text-zinc-800 shadow-2xs hover:bg-zinc-50 hover:text-black transition active:scale-95"
          >
            <Sparkles className="h-3.5 w-3.5 text-amber-500" />
            <span>{t("nav.subscriptions")}</span>
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col items-center px-4 sm:px-6 lg:px-8 pt-8 sm:pt-12 pb-16 w-full max-w-4xl mx-auto">
        {/* Current Plan Card */}
        <div className="w-full rounded-3xl border border-zinc-200/90 bg-white p-6 sm:p-8 shadow-sm">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-bold text-zinc-500 uppercase tracking-wider mb-1.5">
                {t("billing.current_plan")}
              </p>
              <div className="flex items-center gap-3">
                <h2 className={`text-3xl font-black tracking-tight ${tierColor(tier)}`}>
                  {tierDisplayName(tier)}
                </h2>
                <span className={`rounded-full px-3 py-1 text-[11px] font-bold ${tierBadgeBg(tier)}`}>
                  {tier === "free" ? "Free Plan" : tier === "pro" ? "Athena (Pro)" : "Prometheus (Unlimited)"}
                </span>
              </div>
              {subscription?.subscription_period_end && (
                <p className="mt-1.5 flex items-center gap-1.5 text-xs text-zinc-500">
                  <Calendar className="h-3.5 w-3.5" />
                  {t("billing.valid_until")}:{" "}
                  {formatDate(subscription.subscription_period_end)}
                </p>
              )}
            </div>
            {tier === "free" && (
              <Link
                href="/subscriptions"
                className="flex items-center gap-2 rounded-2xl bg-zinc-950 px-5 py-3 text-xs font-bold text-white hover:bg-zinc-800 transition shadow-md active:scale-95"
              >
                <TrendingUp className="h-4 w-4" />
                <span>{t("billing.upgrade_cta")}</span>
              </Link>
            )}
          </div>
        </div>

        {/* Usage Stats Grid */}
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4 w-full">
          {/* Credits */}
          <div className="rounded-2xl border border-zinc-200/90 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2 mb-3">
              <Zap className="h-4 w-4 text-amber-500" />
              <span className="text-xs font-bold text-zinc-700 uppercase tracking-wide">
                {t("billing.ai_credits")}
              </span>
            </div>
            {isUnlimited ? (
              <div>
                <p className="text-2xl font-black text-zinc-950">∞</p>
                <p className="text-xs text-zinc-500 mt-1">{t("billing.unlimited_credits")}</p>
              </div>
            ) : (
              <div>
                <p className="text-2xl font-black text-zinc-950">
                  {creditsBalance}{" "}
                  <span className="text-sm font-bold text-zinc-400">/ {creditsTotal}</span>
                </p>
                <div className="mt-2">
                  <ProgressBar
                    value={creditsBalance}
                    max={creditsTotal}
                    color={creditsBalance < creditsTotal * 0.2 ? "bg-red-500" : "bg-zinc-900"}
                  />
                </div>
                <p className="text-xs text-zinc-500 mt-1.5">{t("billing.remaining_month")}</p>
              </div>
            )}
          </div>

          {/* Uploads This Month */}
          <div className="rounded-2xl border border-zinc-200/90 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2 mb-3">
              <FileText className="h-4 w-4 text-blue-500" />
              <span className="text-xs font-bold text-zinc-700 uppercase tracking-wide">
                {t("billing.uploads_month")}
              </span>
            </div>
            <div>
              <p className="text-2xl font-black text-zinc-950">
                {uploadsMonth}{" "}
                <span className="text-sm font-bold text-zinc-400">
                  / {maxUploads < 0 ? "∞" : maxUploads}
                </span>
              </p>
              {maxUploads > 0 && (
                <div className="mt-2">
                  <ProgressBar
                    value={uploadsMonth}
                    max={maxUploads}
                    color={uploadsMonth >= maxUploads * 0.9 ? "bg-red-500" : "bg-blue-500"}
                  />
                </div>
              )}
              <p className="text-xs text-zinc-500 mt-1.5">
                Maks. {maxFileSizeMb} MB/berkas · {maxPages} hal./PDF
              </p>
            </div>
          </div>

          {/* Tier Features */}
          <div className="rounded-2xl border border-zinc-200/90 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2 mb-3">
              <Crown className="h-4 w-4 text-amber-500" />
              <span className="text-xs font-bold text-zinc-700 uppercase tracking-wide">
                {t("billing.plan_features")}
              </span>
            </div>
            <ul className="space-y-2 text-xs text-zinc-600">
              <li className="flex items-center gap-1.5">
                <Check className="h-3.5 w-3.5 text-zinc-500 shrink-0" />
                <span>Workspace: {usage?.limits.multi_pdf_workspace ?? 1} dokumen</span>
              </li>
              <li className="flex items-center gap-1.5">
                <Check className="h-3.5 w-3.5 text-zinc-500 shrink-0" />
                <span>
                  Chat history:{" "}
                  {(usage?.limits.chat_history_days ?? 7) < 0
                    ? "Selamanya"
                    : `${usage?.limits.chat_history_days ?? 7} hari`}
                </span>
              </li>
              <li className="flex items-center gap-1.5">
                {usage?.limits.can_export ? (
                  <Check className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                ) : (
                  <span className="h-3.5 w-3.5 text-zinc-300 shrink-0">✕</span>
                )}
                <span>Ekspor chat</span>
              </li>
              <li className="flex items-center gap-1.5">
                <span className="text-zinc-400">⚡</span>
                <span>Prioritas: {usage?.limits.priority_level ?? "standard"}</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Invoice History */}
        <div className="mt-8 w-full rounded-3xl border border-zinc-200/90 bg-white p-6 sm:p-8 shadow-sm">
          <h3 className="text-base font-bold text-zinc-950 tracking-tight mb-4">
            {t("billing.invoice_history")}
          </h3>
          {invoices.length === 0 ? (
            <div className="py-8 text-center text-sm text-zinc-400">
              {t("billing.no_invoices")}
            </div>
          ) : (
            <div className="overflow-x-auto -mx-2">
              <table className="w-full text-xs text-zinc-700">
                <thead>
                  <tr className="border-b border-zinc-100">
                    <th className="text-left py-2.5 px-2 font-bold text-zinc-500 uppercase tracking-wider">
                      {t("billing.date")}
                    </th>
                    <th className="text-left py-2.5 px-2 font-bold text-zinc-500 uppercase tracking-wider">
                      {t("billing.package")}
                    </th>
                    <th className="text-left py-2.5 px-2 font-bold text-zinc-500 uppercase tracking-wider">
                      {t("billing.cycle")}
                    </th>
                    <th className="text-right py-2.5 px-2 font-bold text-zinc-500 uppercase tracking-wider">
                      {t("billing.amount")}
                    </th>
                    <th className="text-right py-2.5 px-2 font-bold text-zinc-500 uppercase tracking-wider">
                      {t("billing.status")}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-50">
                  {invoices.map((inv) => (
                    <tr key={inv.id} className="hover:bg-zinc-50/50 transition">
                      <td className="py-3 px-2 text-zinc-600">
                        {formatDate(inv.created_at, {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </td>
                      <td className="py-3 px-2 font-semibold text-zinc-900 capitalize">
                        {inv.tier === "pro"
                          ? "Athena"
                          : inv.tier === "unlimited"
                          ? "Prometheus"
                          : "Rhea"}
                      </td>
                      <td className="py-3 px-2 text-zinc-600 capitalize">
                        {inv.billing_cycle === "monthly" ? t("subscription.monthly") : t("subscription.yearly")}
                      </td>
                      <td className="py-3 px-2 text-right font-bold text-zinc-900">
                        {inv.amount === 0 ? t("billing.free_amount") : formatCurrency(inv.amount)}
                      </td>
                      <td className="py-3 px-2 text-right">
                        <span
                          className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            inv.status === "paid"
                              ? "bg-emerald-50 text-emerald-700"
                              : inv.status === "pending"
                              ? "bg-amber-50 text-amber-700"
                              : "bg-red-50 text-red-700"
                          }`}
                        >
                          {inv.status === "paid"
                            ? t("billing.paid")
                            : inv.status === "pending"
                            ? t("billing.pending")
                            : t("billing.failed")}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>

      <AsciiLogoShowcase />
      <Footer />
    </div>
  );
}
