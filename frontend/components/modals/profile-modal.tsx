"use client";

import {
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  Crown,
  FileText,
  Key,
  LogOut,
  MessageSquare,
  Settings,
  ShieldCheck,
  User as UserIcon,
} from "lucide-react";
import { useEffect, useState } from "react";
import { SubscriptionModal } from "@/components/modals/subscription-modal";
import { ResponsiveSheet } from "@/components/ui/responsive-sheet";
import { useRequireAuth } from "@/hooks/use-auth";
import { api } from "@/lib/api";

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenSettings?: () => void;
  onOpenApiKeys?: () => void;
  onOpenLogout?: () => void;
}

export function ProfileModal({
  isOpen,
  onClose,
  onOpenSettings,
  onOpenApiKeys,
  onOpenLogout,
}: ProfileModalProps) {
  const { user } = useRequireAuth();
  const [docCount, setDocCount] = useState<number>(0);
  const [sessionCount, setSessionCount] = useState<number>(0);
  const [copiedId, setCopiedId] = useState(false);
  const [showSubscription, setShowSubscription] = useState(false);
  const [confirmingLogout, setConfirmingLogout] = useState(false);

  // Synchronize document & session counts with backend & real-time events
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

  // Reset logout confirmation when modal closes
  useEffect(() => {
    if (!isOpen) {
      setConfirmingLogout(false);
    }
  }, [isOpen]);

  const handleCopyId = () => {
    if (!user?.id) return;
    navigator.clipboard.writeText(user.id);
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 1500);
  };

  const planName =
    user?.tier === "pro"
      ? "Athena"
      : user?.tier === "unlimited"
      ? "Unlimited"
      : "Free";

  const initial = user?.email ? user.email.charAt(0).toUpperCase() : "U";

  // Navigation handlers for tapping the statistics cards
  const handleNavDocs = () => {
    onClose();
    const el = document.getElementById("documents-section");
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    }
  };

  const handleNavSessions = () => {
    onClose();
    const el =
      document.getElementById("recent-activity-section") ||
      document.getElementById("workspace-section");
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    }
  };

  const handleLogoutClick = () => {
    if (confirmingLogout) {
      onOpenLogout?.();
      setConfirmingLogout(false);
    } else {
      setConfirmingLogout(true);
    }
  };

  return (
    <>
      <ResponsiveSheet
        isOpen={isOpen}
        onClose={onClose}
        title="Profil"
        subtitle="Akun, paket, dan penggunaan"
        maxWidth="480px"
        footer={
          <div className="grid grid-cols-2 gap-3 w-full">
            {/* Secondary Button: Pengaturan */}
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenSettings?.();
              }}
              className="flex h-[52px] items-center justify-center gap-2 rounded-full border border-[#E4E4E7] bg-white text-sm font-semibold text-[#111113] hover:bg-[#FAFAFA] transition active:scale-98 shadow-xs"
            >
              <Settings className="h-4 w-4 text-[#6B6B73]" />
              <span>Pengaturan</span>
            </button>

            {/* Destructive Button: Keluar dengan konfirmasi singkat */}
            <button
              type="button"
              onClick={handleLogoutClick}
              className={`flex h-[52px] items-center justify-center gap-2 rounded-full text-sm font-semibold transition active:scale-98 shadow-xs ${
                confirmingLogout
                  ? "bg-[#C4262B] text-white hover:bg-[#A81F24]"
                  : "bg-[#FEF1F1] text-[#C4262B] hover:bg-[#FEE4E2]"
              }`}
            >
              <LogOut className="h-4 w-4" />
              <span>{confirmingLogout ? "Yakin keluar?" : "Keluar"}</span>
            </button>
          </div>
        }
      >
        {!user ? (
          /* Skeleton Loading State */
          <div className="space-y-4 animate-pulse">
            <div className="flex items-center gap-4">
              <div className="h-14 w-14 rounded-full bg-[#E9E9EC]" />
              <div className="space-y-2 flex-1">
                <div className="h-4 w-40 bg-[#E9E9EC] rounded-md" />
                <div className="h-3 w-24 bg-[#E9E9EC] rounded-md" />
              </div>
            </div>
            <div className="h-28 rounded-[20px] bg-[#E9E9EC]" />
            <div className="grid grid-cols-2 gap-3">
              <div className="h-20 rounded-[18px] bg-[#E9E9EC]" />
              <div className="h-20 rounded-[18px] bg-[#E9E9EC]" />
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {/* 1. Identitas Pengguna */}
            <div className="flex items-center gap-4 rounded-[18px] border border-[#E9E9EC] bg-[#FAFAFA] p-3.5 sm:p-4">
              {/* Avatar 56px dengan indikator online */}
              <div className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#111113] text-xl font-bold text-white shadow-xs">
                {initial}
                <span
                  className="absolute bottom-0 right-0 h-3.5 w-3.5 rounded-full bg-emerald-500 ring-2 ring-white"
                  title="Status: Online"
                />
              </div>

              {/* Email & Badges */}
              <div className="min-w-0 flex-1 space-y-1.5">
                <p className="truncate text-[15px] font-semibold text-[#111113]">
                  {user.email}
                </p>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E7F8EF] px-2.5 py-0.5 text-xs font-semibold text-[#067647]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#067647]" />
                    Online
                  </span>
                  <span className="inline-flex items-center rounded-full bg-[#111113] px-2.5 py-0.5 text-xs font-extrabold tracking-wider text-white uppercase">
                    {planName}
                  </span>
                </div>
              </div>
            </div>

            {/* 2. Kartu Paket (Hitam, teks putih, radius 20px) */}
            <div className="rounded-[20px] bg-[#111113] p-5 text-white shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Crown className="h-5 w-5 text-amber-400" />
                  <span className="text-base font-bold text-white">
                    Paket {planName}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowSubscription(true)}
                  className="flex h-8 items-center rounded-full bg-white px-4 text-xs font-bold text-[#111113] hover:bg-zinc-100 transition active:scale-95 shadow-xs"
                >
                  Kelola
                </button>
              </div>

              <div>
                <p className="text-[40px] font-extrabold leading-none tracking-tight text-white">
                  {user.credits_balance ?? 50}
                </p>
                <p className="mt-1 text-xs font-medium text-zinc-400">
                  kredit AI tersisa bulan ini
                </p>
              </div>
            </div>

            {/* 3. Dua Kartu Statistik Berdampingan (Bisa diketuk sebagai tautan) */}
            <div className="grid grid-cols-2 gap-3">
              {/* Kartu Dokumen PDF */}
              <button
                type="button"
                onClick={handleNavDocs}
                className="group flex flex-col justify-between rounded-[18px] border border-[#E9E9EC] bg-white p-4 text-left transition hover:border-[#111113] hover:shadow-xs active:scale-98"
                title="Buka daftar Dokumen PDF"
              >
                <div className="flex items-center justify-between text-[#6B6B73]">
                  <FileText className="h-4 w-4" />
                  <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </div>
                <div className="mt-2.5">
                  <p className="text-xl font-bold tracking-tight text-[#111113]">
                    {docCount} Berkas
                  </p>
                  <p className="text-xs text-[#6B6B73] mt-0.5 font-medium">
                    Tersimpan terenkripsi
                  </p>
                </div>
              </button>

              {/* Kartu Sesi Tanya Jawab */}
              <button
                type="button"
                onClick={handleNavSessions}
                className="group flex flex-col justify-between rounded-[18px] border border-[#E9E9EC] bg-white p-4 text-left transition hover:border-[#111113] hover:shadow-xs active:scale-98"
                title="Buka riwayat Sesi Tanya Jawab"
              >
                <div className="flex items-center justify-between text-[#6B6B73]">
                  <MessageSquare className="h-4 w-4" />
                  <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </div>
                <div className="mt-2.5">
                  <p className="text-xl font-bold tracking-tight text-[#111113]">
                    {sessionCount} Sesi
                  </p>
                  <p className="text-xs text-[#6B6B73] mt-0.5 font-medium">
                    Riwayat dan sitasi tersimpan
                  </p>
                </div>
              </button>
            </div>

            {/* 3b. Developer API Keys shortcut */}
            <button
              type="button"
              onClick={() => {
                onClose();
                if (onOpenApiKeys) {
                  onOpenApiKeys();
                } else {
                  window.dispatchEvent(new Event("knowly:open-embed"));
                }
              }}
              className="group flex w-full items-center justify-between rounded-[18px] border border-[#E9E9EC] bg-white px-4 py-3.5 text-left transition hover:border-[#111113] hover:shadow-xs active:scale-[0.99]"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600 border border-amber-200/70">
                  <Key className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#111113]">
                    Developer API Keys
                  </p>
                  <p className="text-xs text-[#6B6B73] truncate">
                    Buat & kelola API key (<code className="font-mono">knw_live_...</code>) untuk integrasi
                  </p>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-[#6B6B73] transition-transform group-hover:translate-x-0.5" />
            </button>

            {/* 4. Bagian Lipat <details> "Detail akun & status sistem" (tertutup default) */}
            <details className="group rounded-[18px] border border-[#E9E9EC] bg-[#FAFAFA] p-4 [&_summary::-webkit-details-marker]:none">
              <summary className="flex cursor-pointer items-center justify-between text-sm font-semibold text-[#111113] select-none">
                <span>Detail akun & status sistem</span>
                <ChevronDown className="h-4 w-4 text-[#6B6B73] transition-transform duration-200 group-open:rotate-180" />
              </summary>

              <div className="mt-3.5 space-y-3 pt-3 border-t border-[#E9E9EC]">
                {/* ID Akun */}
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span className="text-[11px] font-medium text-[#6B6B73] block">
                      ID Akun
                    </span>
                    <span className="font-mono text-xs text-[#111113] truncate block max-w-[200px] sm:max-w-[240px]">
                      {user.id}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={handleCopyId}
                    className="flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-[#E4E4E7] bg-white px-3 text-xs font-semibold text-[#111113] hover:bg-[#FAFAFA] transition active:scale-95 shadow-2xs"
                  >
                    {copiedId ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                        <span className="text-emerald-700">Tersalin</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5 text-[#6B6B73]" />
                        <span>Salin</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Status Sistem */}
                <div className="flex items-center justify-between rounded-xl border border-[#E9E9EC] bg-white px-3 py-2 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="relative flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                    </span>
                    <span className="text-xs font-medium text-[#111113]">
                      Pencarian dokumen aktif
                    </span>
                  </div>

                  <span className="inline-flex items-center gap-1 rounded-full bg-[#E7F8EF] px-2.5 py-0.5 text-[11px] font-semibold text-[#067647]">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Terproteksi
                  </span>
                </div>
              </div>
            </details>
          </div>
        )}
      </ResponsiveSheet>

      {/* Subscription Modal for Upgrades & Credit Management */}
      <SubscriptionModal
        isOpen={showSubscription}
        onClose={() => setShowSubscription(false)}
        onSuccess={() => {
          // Trigger subscription update event
          window.dispatchEvent(new CustomEvent("knowly:subscription-updated"));
        }}
      />
    </>
  );
}
