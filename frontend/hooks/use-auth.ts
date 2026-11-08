"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { api, ApiError, tokenStore, UNAUTHORIZED_EVENT } from "@/lib/api";
import type { User } from "@/lib/schemas";

export function useRequireAuth() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const toLogin = () => router.replace("/login");
    window.addEventListener(UNAUTHORIZED_EVENT, toLogin);

    if (!tokenStore.get()) {
      toLogin();
      return () => window.removeEventListener(UNAUTHORIZED_EVENT, toLogin);
    }
    const controller = new AbortController();
    api
      .me(controller.signal)
      .then(setUser)
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        if (err instanceof ApiError && err.status === 401) return; // handled by the event above
        setError(err instanceof ApiError ? err.message : "Tidak dapat memuat sesi Anda.");
      });
    return () => {
      controller.abort();
      window.removeEventListener(UNAUTHORIZED_EVENT, toLogin);
    };
  }, [router]);

  const logout = useCallback(async () => {
    try {
      await api.logout();
    } catch {
      /* the local token is cleared either way */
    }
    router.replace("/login");
  }, [router]);

  return { user, error, logout };
}
