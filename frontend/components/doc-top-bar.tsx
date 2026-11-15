"use client";

import { useEffect, useState } from "react";
import { UploadModal } from "@/components/modals/upload-modal";
import { SubscriptionModal } from "@/components/modals/subscription-modal";
import { NotchPill } from "@/components/notch-pill";
import { api } from "@/lib/api";
import { SubscriptionInfo } from "@/lib/schemas";

export function DocTopBar({ showModels }: { showModels?: boolean } = {}) {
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

  return (
    <header className="relative flex h-14 shrink-0 items-center justify-center border-b border-[#eaecf0] bg-white px-3 sm:px-4 select-none">
      {/* Notch Pill Dynamic Island: Mengintegrasikan elemen Gambar di Atas (Logo Knowly AI, Sensor, ID, Upgrade) */}
      <NotchPill />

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
