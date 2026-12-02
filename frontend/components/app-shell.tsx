"use client";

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
import { UserProvider } from "@/contexts/user-context";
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
    const onEmbed = () => setShowEmbed(true);
    const onHelp = () => setShowHelp(true);
    const onProfile = () => setShowProfile(true);
    const onLogout = () => setShowLogoutConfirm(true);

    window.addEventListener("knowly:open-tools", onTools);
    window.addEventListener("knowly:open-embed", onEmbed);
    window.addEventListener("knowly:open-help", onHelp);
    window.addEventListener("knowly:open-profile", onProfile);
    window.addEventListener("knowly:open-logout", onLogout);

    return () => {
      window.removeEventListener("knowly:open-tools", onTools);
      window.removeEventListener("knowly:open-embed", onEmbed);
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
      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-white w-full">
        <DocTopBar />
        <main className="flex min-h-0 min-w-0 flex-1 overflow-hidden bg-white w-full">
          <UserProvider user={user}>
            {children}
          </UserProvider>
        </main>
      </div>

      {/* Modals for actions triggered via Notch Pill */}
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
        onOpenApiKeys={() => setShowEmbed(true)}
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
