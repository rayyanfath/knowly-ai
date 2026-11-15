"use client";

import {
  CreditCard,
  FileText,
  HelpCircle,
  Home,
  LogOut,
  User as UserIcon,
  Wrench,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { DocTopBar } from "@/components/doc-top-bar";
import { EmbedModal } from "@/components/modals/embed-modal";
import { HelpModal } from "@/components/modals/help-modal";
import { LogoutConfirmModal } from "@/components/modals/logout-confirm-modal";
import { ProfileModal } from "@/components/modals/profile-modal";
import { SettingsModal } from "@/components/modals/settings-modal";
import { ToolsModal } from "@/components/modals/tools-modal";
import { UploadModal } from "@/components/modals/upload-modal";
import { useRequireAuth } from "@/hooks/use-auth";
import { useLanguage } from "@/hooks/use-language";

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, error, logout } = useRequireAuth();
  const { t } = useLanguage();
  const pathname = usePathname();
  const [showUpload, setShowUpload] = useState(false);
  const [showTools, setShowTools] = useState(false);
  const [showEmbed, setShowEmbed] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  useEffect(() => {
    const onTools = () => setShowTools(true);
    const onHelp = () => setShowHelp(true);
    const onProfile = () => setShowProfile(true);
    const onLogout = () => setShowLogoutConfirm(true);

    window.addEventListener("knowly:open-tools", onTools);
    window.addEventListener("knowly:open-help", onHelp);
    window.addEventListener("knowly:open-profile", onProfile);
    window.addEventListener("knowly:open-logout", onLogout);

    return () => {
      window.removeEventListener("knowly:open-tools", onTools);
      window.removeEventListener("knowly:open-help", onHelp);
      window.removeEventListener("knowly:open-profile", onProfile);
      window.removeEventListener("knowly:open-logout", onLogout);
    };
  }, []);

  if (error) {
    return (
      <div role="alert" className="mx-auto mt-24 max-w-md rounded-xl border border-border bg-danger-soft p-5 text-sm text-danger shadow-sm">
        {error}
      </div>
    );
  }
  if (!user) {
    return (
      <div role="status" className="grid h-full place-items-center text-sm text-muted">
        Memuat…
      </div>
    );
  }

  return (
    <div className="relative flex h-screen w-screen overflow-hidden bg-white">
      {/* Main Content Area with Fixed Top Bar */}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-white">
        <DocTopBar />
        <main className="flex min-h-0 min-w-0 flex-1 overflow-hidden bg-white pb-14 md:pb-0">
          {children}
        </main>
      </div>

      {/* Fixed Spacer so content is not under the collapsed 56px right sidebar on desktop */}
      <div className="hidden md:block w-14 shrink-0 bg-white" aria-hidden="true" />

      {/* Expandable White Sidebar Rail on the Right (Desktop Only) */}
      <aside
        aria-label="Sidebar Navigasi"
        className="hidden md:flex group/sidebar fixed right-0 top-0 bottom-0 z-40 w-14 hover:w-60 flex-col justify-between border-l border-[#eaecf0] bg-white py-3.5 text-zinc-600 select-none transition-[width,box-shadow] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] hover:shadow-[-8px_0_36px_rgba(0,0,0,0.08)] will-change-[width,box-shadow] overflow-hidden"
      >
        {/* Top Section */}
        <div className="flex flex-col gap-3 px-2">
          {/* Navigation Items */}
          <nav aria-label="Navigasi cepat" className="flex flex-col gap-1.5 pt-1">
            {/* Tools button */}
            <button
              type="button"
              title="Alat & Utilitas Dokumen"
              onClick={() => setShowTools(true)}
              className={`flex flex-row-reverse items-center justify-start gap-3 rounded-xl p-2 transition-colors duration-200 ${
                showTools
                  ? "text-zinc-950 font-bold hover:bg-zinc-50"
                  : "text-zinc-600 hover:text-zinc-950 hover:bg-zinc-50"
              }`}
            >
              <div className="flex h-8 w-8 shrink-0 items-center justify-center">
                <Wrench className="h-4.5 w-4.5" />
              </div>
              <div className="flex flex-col text-right whitespace-nowrap overflow-hidden transition-all duration-300 ease-out opacity-0 translate-x-2 group-hover/sidebar:opacity-100 group-hover/sidebar:translate-x-0 group-hover/sidebar:delay-75">
                <span className="text-xs font-bold text-zinc-900 leading-tight">{t("nav.tools")}</span>
                <span className="text-[10px] text-zinc-600 font-normal">Utilitas & ekspor PDF</span>
              </div>
            </button>
          </nav>
        </div>

        {/* Bottom Section */}
        <div className="flex flex-col gap-1.5 px-2">
          {/* Subscription / Billing button */}
          <Link
            href="/billing"
            title="Langganan & Kuota AI"
            className="flex flex-row-reverse items-center justify-start gap-3 rounded-xl p-2 transition-colors duration-200 text-zinc-600 hover:text-zinc-950 hover:bg-zinc-50"
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center">
              <CreditCard className="h-4.5 w-4.5 text-amber-600" />
            </div>
            <div className="flex flex-col text-right whitespace-nowrap overflow-hidden transition-all duration-300 ease-out opacity-0 translate-x-2 group-hover/sidebar:opacity-100 group-hover/sidebar:translate-x-0 group-hover/sidebar:delay-75">
              <span className="text-xs font-bold text-zinc-900 leading-tight">Langganan</span>
              <span className="text-[10px] text-zinc-600">
                {user.tier === "unlimited" ? "Prometheus" : user.tier === "pro" ? "Athena" : "Rhea (Free)"}
              </span>
            </div>
          </Link>

          {/* Help button */}
          <button
            type="button"
            title="Bantuan & Panduan Penggunaan"
            onClick={() => setShowHelp(true)}
            className={`flex flex-row-reverse items-center justify-start gap-3 rounded-xl p-2 transition-colors duration-200 ${
              showHelp
                ? "text-zinc-950 font-bold hover:bg-zinc-50"
                : "text-zinc-500 hover:text-zinc-900 hover:bg-zinc-50"
            }`}
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center">
              <HelpCircle className="h-4.5 w-4.5" />
            </div>
            <div className="flex flex-col text-right whitespace-nowrap overflow-hidden transition-all duration-300 ease-out opacity-0 translate-x-2 group-hover/sidebar:opacity-100 group-hover/sidebar:translate-x-0 group-hover/sidebar:delay-75">
              <span className="text-xs font-semibold text-zinc-800 leading-tight">{t("nav.help")}</span>
              <span className="text-[10px] text-zinc-600">Panduan penggunaan</span>
            </div>
          </button>

          {/* User profile avatar button */}
          <button
            type="button"
            onClick={() => setShowProfile(true)}
            title={`Profil Pengguna: ${user.email}`}
            aria-label="Buka profil pengguna"
            className={`relative flex flex-row-reverse items-center justify-start gap-3 rounded-xl p-2 transition-colors duration-200 ${
              showProfile ? "text-zinc-950 font-bold hover:bg-zinc-50" : "hover:bg-zinc-50"
            }`}
          >
            <div className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-zinc-200 text-zinc-700 font-semibold text-xs shadow-2xs">
              <UserIcon className="h-4 w-4" />
              <span className="absolute bottom-0 right-0 h-2 w-2 rounded-full bg-emerald-500 ring-2 ring-white" />
            </div>
            <div className="flex flex-col text-right whitespace-nowrap overflow-hidden transition-all duration-300 ease-out opacity-0 translate-x-2 group-hover/sidebar:opacity-100 group-hover/sidebar:translate-x-0 group-hover/sidebar:delay-75">
              <span className="text-xs font-bold text-zinc-900 leading-tight">{t("nav.profile")}</span>
              <span className="text-[10px] text-zinc-600 truncate max-w-[140px]">{user.email}</span>
            </div>
          </button>

          {/* Logout button */}
          <button
            type="button"
            onClick={() => setShowLogoutConfirm(true)}
            title={`Keluar (${user.email})`}
            aria-label="Keluar dari akun"
            className="flex flex-row-reverse items-center justify-start gap-3 rounded-xl p-2 text-zinc-500 transition-colors duration-200 hover:bg-red-50 hover:text-red-600"
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center">
              <LogOut className="h-4.5 w-4.5 text-red-500" />
            </div>
            <div className="flex flex-col text-right whitespace-nowrap overflow-hidden transition-all duration-300 ease-out opacity-0 translate-x-2 group-hover/sidebar:opacity-100 group-hover/sidebar:translate-x-0 group-hover/sidebar:delay-75">
              <span className="text-xs font-bold text-red-600 leading-tight">{t("nav.logout")}</span>
              <span className="text-[10px] text-zinc-600">Akhiri sesi aktif</span>
            </div>
          </button>
        </div>
      </aside>

      {/* Mobile Friendly Bottom Navigation Bar */}
      <nav
        aria-label="Navigasi Bawah Mobile"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 flex h-14 items-center justify-around border-t border-[#eaecf0] bg-white/95 px-2 backdrop-blur-md text-zinc-600 select-none shadow-[0_-4px_16px_rgba(0,0,0,0.04)]"
      >
        <Link
          href="/"
          className={`flex flex-col items-center justify-center gap-0.5 py-1 px-3 text-[10px] font-semibold transition-colors ${
            pathname === "/" ? "text-zinc-950 font-bold" : "text-zinc-500 hover:text-zinc-900"
          }`}
        >
          <Home className="h-4 w-4" />
          <span>{t("nav.home")}</span>
        </Link>

        <button
          type="button"
          onClick={() => setShowTools(true)}
          className={`flex flex-col items-center justify-center gap-0.5 py-1 px-3 text-[10px] font-semibold transition-colors ${
            showTools ? "text-zinc-950 font-bold" : "text-zinc-500 hover:text-zinc-900"
          }`}
        >
          <Wrench className="h-4 w-4" />
          <span>{t("nav.tools")}</span>
        </button>

        <button
          type="button"
          onClick={() => setShowHelp(true)}
          className={`flex flex-col items-center justify-center gap-0.5 py-1 px-3 text-[10px] font-semibold transition-colors ${
            showHelp ? "text-zinc-950 font-bold" : "text-zinc-500 hover:text-zinc-900"
          }`}
        >
          <HelpCircle className="h-4 w-4" />
          <span>{t("nav.help")}</span>
        </button>

        <button
          type="button"
          onClick={() => setShowProfile(true)}
          className={`flex flex-col items-center justify-center gap-0.5 py-1 px-3 text-[10px] font-semibold transition-colors ${
            showProfile ? "text-zinc-950 font-bold" : "text-zinc-500 hover:text-zinc-900"
          }`}
        >
          <div className="relative">
            <UserIcon className="h-4 w-4" />
            <span className="absolute -top-0.5 -right-0.5 h-1.5 w-1.5 rounded-full bg-emerald-500" />
          </div>
          <span>{t("nav.profile")}</span>
        </button>
      </nav>

      {/* Modals for rail actions */}
      <UploadModal
        isOpen={showUpload}
        onClose={() => setShowUpload(false)}
        onUploaded={() => {
          if (pathname === "/") {
            window.location.reload();
          }
        }}
      />
      <ToolsModal isOpen={showTools} onClose={() => setShowTools(false)} />
      <EmbedModal isOpen={showEmbed} onClose={() => setShowEmbed(false)} />
      <HelpModal isOpen={showHelp} onClose={() => setShowHelp(false)} />
      <SettingsModal isOpen={showSettings} onClose={() => setShowSettings(false)} />
      <ProfileModal
        isOpen={showProfile}
        onClose={() => setShowProfile(false)}
        onOpenSettings={() => setShowSettings(true)}
        onOpenLogout={() => setShowLogoutConfirm(true)}
      />
      <LogoutConfirmModal
        isOpen={showLogoutConfirm}
        onClose={() => setShowLogoutConfirm(false)}
        onConfirm={logout}
        userEmail={user.email}
      />
    </div>
  );
}
