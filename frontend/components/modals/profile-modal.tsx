"use client";

import {
  Check,
  ChevronRight,
  Copy,
  Crown,
  Database,
  FileText,
  LogOut,
  MessageSquare,
  Settings,
  Shield,
  ShieldCheck,
  Sparkles,
  User,
  X,
  Zap,
} from "lucide-react";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRequireAuth } from "@/hooks/use-auth";
import { api } from "@/lib/api";
import { SubscriptionModal } from "@/components/modals/subscription-modal";

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenSettings?: () => void;
  onOpenLogout?: () => void;
}

export function ProfileModal({
  isOpen,
  onClose,
  onOpenSettings,
  onOpenLogout,
}: ProfileModalProps) {
  const { user } = useRequireAuth();
  const [docCount, setDocCount] = useState<number>(0);
  const [sessionCount, setSessionCount] = useState<number>(0);
  const [copiedId, setCopiedId] = useState(false);
  const [showSubscription, setShowSubscription] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    const controller = new AbortController();

    const fetchStats = () => {
      api
        .listDocuments({ limit: 1 }, controller.signal)
        .then((data) => setDocCount(data.total))
        .catch(() => {});

      api
        .listSessions(undefined, controller.signal)
        .then((sessions) => setSessionCount(sessions.length))
        .catch(() => {});
    };

    fetchStats();

    window.addEventListener("knowly:sessions-updated", fetchStats);
    window.addEventListener("knowly:documents-updated", fetchStats);

    return () => {
      controller.abort();
      window.removeEventListener("knowly:sessions-updated", fetchStats);
      window.removeEventListener("knowly:documents-updated", fetchStats);
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  const copyId = () => {
    if (!user?.id) return;
    navigator.clipboard.writeText(user.id);
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 2000);
  };

  if (!isOpen || !user) return null;

  const initial = (user.email.charAt(0) || "U").toUpperCase();
  const tierName =
    user.tier === "unlimited"
      ? "Prometheus"
      : user.tier === "pro"
      ? "Athena"
      : "Rhea (Free Plan)";

  const isFree = !user.tier || user.tier === "free" || user.tier === "starter";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 animate-in fade-in duration-150 select-text selection:bg-blue-600 selection:text-white">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Modal Dialog */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Profil Pengguna"
        className="relative z-10 w-full max-w-md rounded-2xl border border-zinc-200/90 bg-white p-6 shadow-2xl animate-in zoom-in-95 duration-150"
      >
        {/* Header */}
        <div className="flex items-start justify-between border-b border-zinc-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-zinc-950 text-white shadow-xs">
              <User className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold tracking-tight text-zinc-950">Profil Pengguna</h2>
              <p className="text-xs text-zinc-500">Informasi akun, paket aktif, dan telemetri data</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 transition active:scale-95"
            title="Tutup dialog"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* User Card */}
        <div className="mt-5 flex items-center gap-3.5 rounded-2xl border border-zinc-200/80 bg-zinc-50/80 p-4">
          <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-zinc-900 to-zinc-700 text-lg font-bold text-white shadow-xs ring-2 ring-zinc-200">
            {initial}
            <span className="absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full bg-emerald-500 ring-2 ring-white" />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="truncate text-sm font-bold text-zinc-950">{user.email}</span>
            </div>
            <div className="mt-1 flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 ring-1 ring-emerald-200/60">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Aktif (Online)
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold tracking-wide uppercase ${
                  user.tier === "unlimited"
                    ? "bg-amber-100/80 text-amber-900 ring-1 ring-amber-300"
                    : user.tier === "pro"
                    ? "bg-zinc-900 text-white shadow-xs"
                    : "bg-zinc-200/80 text-zinc-800"
                }`}
              >
                {user.tier === "unlimited" && <Sparkles className="h-2.5 w-2.5 text-amber-600" />}
                {user.tier === "pro" && <Zap className="h-2.5 w-2.5 text-amber-400" />}
                {user.tier === "unlimited" ? "Prometheus" : user.tier === "pro" ? "Athena" : "Rhea"}
              </span>
            </div>
          </div>
        </div>

        {/* Subscription / Plan Card */}
        <div className="mt-3.5 rounded-xl border border-zinc-200/90 bg-gradient-to-b from-white to-zinc-50/80 p-3.5 shadow-xs">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div
                className={`flex h-8 w-8 items-center justify-center rounded-lg shadow-xs ${
                  user.tier === "unlimited"
                    ? "bg-amber-500 text-white"
                    : user.tier === "pro"
                    ? "bg-zinc-900 text-white"
                    : "bg-zinc-100 text-zinc-800 border border-zinc-200"
                }`}
              >
                <Crown className="h-4 w-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-zinc-950">
                  Paket {tierName}
                </p>
                <p className="text-[11px] text-zinc-500">
                  {user.tier === "unlimited"
                    ? "Kueri AI & Dokumen Tanpa Batas (Unlimited)"
                    : `${user.credits_balance ?? 50} Kredit AI Tersisa Bulan Ini`}
                </p>
              </div>
            </div>

            <Link
              href={isFree ? "/subscriptions" : "/billing"}
              onClick={onClose}
              className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-[11px] font-bold transition shadow-xs active:scale-95 ${
                isFree
                  ? "bg-zinc-950 text-white hover:bg-zinc-800"
                  : "bg-white text-zinc-900 border border-zinc-200 hover:bg-zinc-50"
              }`}
            >
              <span>{isFree ? "Upgrade" : "Kelola"}</span>
              <ChevronRight className="h-3 w-3" />
            </Link>
          </div>
        </div>

        {/* User ID copy row */}
        <div className="mt-3 flex items-center justify-between rounded-xl border border-zinc-200/70 bg-zinc-50/70 px-3.5 py-2 text-xs">
          <div className="flex items-center gap-2 text-zinc-500 truncate max-w-[270px]">
            <Shield className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
            <span className="text-[10px] uppercase font-bold text-zinc-400 tracking-wider">ID</span>
            <span className="font-mono text-[11px] text-zinc-700 truncate">{user.id}</span>
          </div>
          <button
            type="button"
            onClick={copyId}
            className="flex items-center gap-1.5 rounded-lg border border-zinc-200/80 bg-white px-2 py-1 text-[11px] font-semibold text-zinc-700 shadow-2xs hover:bg-zinc-50 hover:text-black transition active:scale-95"
            title="Salin ID Akun"
          >
            {copiedId ? (
              <>
                <Check className="h-3 w-3 text-emerald-600" />
                <span className="text-emerald-700 font-bold">Tersalin!</span>
              </>
            ) : (
              <>
                <Copy className="h-3 w-3 text-zinc-400" />
                <span>Salin ID</span>
              </>
            )}
          </button>
        </div>

        {/* Statistics Grid */}
        <div className="mt-3.5 grid grid-cols-2 gap-2.5">
          <div className="rounded-xl border border-zinc-200/80 bg-white p-3.5 shadow-2xs">
            <div className="flex items-center gap-2 text-zinc-600 text-xs font-medium">
              <div className="flex h-6 w-6 items-center justify-center rounded-md bg-zinc-100 text-zinc-700">
                <FileText className="h-3.5 w-3.5" />
              </div>
              <span>Dokumen PDF</span>
            </div>
            <p className="mt-2 text-xl font-bold tracking-tight text-zinc-950">{docCount} Berkas</p>
            <p className="mt-0.5 text-[10px] text-zinc-400 font-medium">Penyimpanan Terenkripsi</p>
          </div>

          <div className="rounded-xl border border-zinc-200/80 bg-white p-3.5 shadow-2xs">
            <div className="flex items-center gap-2 text-zinc-600 text-xs font-medium">
              <div className="flex h-6 w-6 items-center justify-center rounded-md bg-zinc-100 text-zinc-700">
                <MessageSquare className="h-3.5 w-3.5" />
              </div>
              <span>Sesi Tanya Jawab</span>
            </div>
            <p className="mt-2 text-xl font-bold tracking-tight text-zinc-950">{sessionCount} Sesi</p>
            <p className="mt-0.5 text-[10px] text-zinc-400 font-medium">Riwayat RAG & Sitasi Aktif</p>
          </div>
        </div>

        {/* System & Vector Engine Status Banner */}
        <div className="mt-3.5 flex items-center justify-between rounded-xl border border-zinc-200/80 bg-zinc-50/80 px-3.5 py-2.5 text-xs text-zinc-700">
          <div className="flex items-center gap-2">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
            </span>
            <span className="text-[11px] font-medium text-zinc-700">Mesin Pencarian pgvector & RAG Aktif</span>
          </div>
          <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 border border-emerald-200/60">
            <ShieldCheck className="h-3 w-3" />
            Terproteksi
          </span>
        </div>

        {/* Action Buttons */}
        <div className="mt-5 flex gap-2 border-t border-zinc-100 pt-4">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenSettings?.();
            }}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-zinc-200 bg-white py-2.5 text-xs font-semibold text-zinc-800 shadow-2xs hover:bg-zinc-50 hover:border-zinc-300 transition active:scale-95"
          >
            <Settings className="h-3.5 w-3.5 text-zinc-500" />
            <span>Pengaturan RAG</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenLogout?.();
            }}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-zinc-200 bg-white py-2.5 text-xs font-semibold text-zinc-600 hover:text-rose-600 hover:border-rose-200 hover:bg-rose-50/60 transition active:scale-95"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Keluar Akun</span>
          </button>
        </div>
      </div>

      <SubscriptionModal
        isOpen={showSubscription}
        onClose={() => setShowSubscription(false)}
      />
    </div>
  );
}
