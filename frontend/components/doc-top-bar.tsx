"use client";

import { Bot, Coins, Sparkles, UploadCloud, Zap } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { UploadModal } from "@/components/modals/upload-modal";
import { SubscriptionModal } from "@/components/modals/subscription-modal";
import { LanguageSwitcher } from "@/components/language-switcher";
import { NotchPill } from "@/components/notch-pill";
import { api } from "@/lib/api";
import { SubscriptionInfo } from "@/lib/schemas";
import { useLanguage } from "@/hooks/use-language";

export function DocTopBar({ showModels }: { showModels?: boolean } = {}) {
  const pathname = usePathname();
  const shouldShowModels = showModels ?? (pathname !== "/");
  const [activeModel, setActiveModel] = useState<string>("gpt-6-luna");
  const { t } = useLanguage();
  const [showUpload, setShowUpload] = useState(false);
  const [showSubscription, setShowSubscription] = useState(false);
  const [subInfo, setSubInfo] = useState<SubscriptionInfo | null>(null);

  useEffect(() => {
    let active = true;
    api
      .getSubscription()
      .then((data) => {
        if (active) setSubInfo(data);
      })
      .catch(() => {
        // Unauthenticated or local preview fallback
      });

    const onSubUpdate = (e: Event) => {
      const customEvent = e as CustomEvent<SubscriptionInfo>;
      if (customEvent.detail) setSubInfo(customEvent.detail);
    };
    window.addEventListener("knowly:subscription-updated", onSubUpdate);
    return () => {
      active = false;
      window.removeEventListener("knowly:subscription-updated", onSubUpdate);
    };
  }, []);

  const models = [
    { id: "gpt-6-luna", name: "Knowly-4.3 Q-Jel", icon: Zap },
    { id: "gpt-5.6", name: "Knowly-3.1 GP", icon: Sparkles },
    { id: "claude-3.5", name: "Knowly 2.5", icon: Bot },
    { id: "local-minilm", name: "Knowly MiniLM", icon: Zap },
  ];

  return (
    <header className="relative flex h-14 shrink-0 items-center justify-between border-b border-[#eaecf0] bg-white px-3 sm:px-4 select-none">
      {/* Notch Pill Dynamic Island (Mac notch style) */}
      <NotchPill />

      {/* Left side: Brand Logo */}
      <div className="flex items-center gap-3">
        <Link
          href="/"
          title="Knowly AI - Beranda"
          className="flex items-center gap-2.5 transition-transform hover:scale-105 active:scale-95 shrink-0"
        >
          <img
            src="/knowly-emblem-transparent.png"
            alt="Knowly AI"
            className="h-7 w-7 sm:h-8 sm:w-8 object-contain drop-shadow"
          />
          <span className="font-extrabold text-sm sm:text-base tracking-tight text-zinc-950">
            Knowly AI
          </span>
        </Link>

        {shouldShowModels && (
          <div className="hidden xl:flex items-center rounded-full bg-[#f4f5f8] p-1 border border-[#e4e7ec]">
            {models.map((m) => {
              const Icon = m.icon;
              const isActive = activeModel === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setActiveModel(m.id)}
                  className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-all ${
                    isActive
                      ? "bg-white text-zinc-950 shadow-sm ring-1 ring-zinc-200"
                      : "text-zinc-500 hover:text-zinc-800"
                  }`}
                >
                  <Icon
                    className={`h-3 w-3 ${
                      isActive ? "text-[#f5a623]" : "text-zinc-400"
                    }`}
                  />
                  <span>{m.name}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-2.5">
        {/* Language Switcher (Bilingual ID / EN) */}
        <LanguageSwitcher />

        {/* Credit / Quota Pill (Replaced with 'Upgrade' if not upgraded) */}
        {!subInfo || subInfo.tier === "free" ? (
          <Link
            href="/subscriptions"
            title="Tingkatkan Paket & Kuota AI (Upgrade)"
            className="flex h-8 items-center rounded-lg border border-amber-300/80 bg-gradient-to-r from-amber-50 to-amber-100/90 px-3 text-xs font-bold text-amber-950 shadow-2xs hover:border-amber-400 hover:from-amber-100 hover:to-amber-200 hover:shadow-xs transition-all active:scale-95 group cursor-pointer"
          >
            <span>Upgrade</span>
          </Link>
        ) : (
          <Link
            href="/subscriptions"
            title="Kelola Langganan & Kuota AI"
            className="flex h-8 items-center gap-2 rounded-lg border border-amber-200/80 bg-amber-50/60 px-2.5 text-xs font-medium text-amber-900 cursor-pointer hover:border-amber-400 hover:bg-amber-100 hover:shadow-xs transition-all active:scale-95 group select-none pointer-events-auto"
          >
            <div className="flex items-center gap-1 font-bold pointer-events-none">
              <Coins className="h-3.5 w-3.5 text-amber-500 group-hover:scale-110 transition-transform" />
              <span>
                {subInfo.tier === "unlimited" ? "Unlimited" : subInfo.credits_balance}
              </span>
            </div>
            <span
              className={`pointer-events-none rounded px-1.5 py-0.5 text-[10px] font-semibold text-white shadow-2xs transition-colors ${
                subInfo.tier === "unlimited"
                  ? "bg-black"
                  : "bg-gradient-to-r from-amber-500 to-amber-600"
              }`}
            >
              {subInfo.tier === "unlimited" ? "Prometheus" : "Athena"}
            </span>
          </Link>
        )}
      </div>

      {/* Upload Modal */}
      <UploadModal
        isOpen={showUpload}
        onClose={() => setShowUpload(false)}
        onUploaded={() => {
          setShowUpload(false);
          window.location.reload();
        }}
      />

      {/* Subscription Modal */}
      <SubscriptionModal
        isOpen={showSubscription}
        onClose={() => setShowSubscription(false)}
        onSuccess={() => {
          api.getSubscription().then(setSubInfo).catch(() => {});
        }}
      />
    </header>
  );
}
