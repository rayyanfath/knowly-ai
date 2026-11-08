"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { api, ApiError } from "@/lib/api";
import type { DocumentItem, DocumentStatus } from "@/lib/schemas";

const POLL_MS = 3000;
const isPending = (d: DocumentItem) => d.status === "uploading" || d.status === "processing";

function messageOf(err: unknown): string {
  return err instanceof ApiError ? err.message : "Terjadi kesalahan. Coba lagi.";
}

/** Document list with debounced search, status filter, and polling while any document is processing. */
export function useDocuments(query: string, status: DocumentStatus | "") {
  const [items, setItems] = useState<DocumentItem[] | null>(null);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const refresh = useCallback(() => setTick((n) => n + 1), []);

  useEffect(() => {
    const controller = new AbortController();
    const delay = tick === 0 ? 300 : 0; // debounce typing; refreshes run immediately
    const handle = setTimeout(async () => {
      try {
        const page = await api.listDocuments({ q: query.trim(), status }, controller.signal);
        setItems(page.items);
        setTotal(page.total);
        setError(null);
        if (page.items.some(isPending)) {
          timer.current = setTimeout(() => setTick((n) => n + 1), POLL_MS);
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setError(messageOf(err));
      }
    }, delay);
    return () => {
      controller.abort();
      clearTimeout(handle);
      clearTimeout(timer.current);
    };
  }, [query, status, tick]);

  return { items, total, error, loading: items === null && error === null, refresh };
}

export function useDocument(id: string) {
  const [doc, setDoc] = useState<DocumentItem | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    api
      .getDocument(id, controller.signal)
      .then((d) => {
        setDoc(d);
        setError(null);
        if (isPending(d)) timer = setTimeout(() => setTick((n) => n + 1), POLL_MS);
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setError(err instanceof ApiError && err.status === 404 ? "Dokumen tidak ditemukan." : messageOf(err));
      });
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [id, tick]);

  return { doc, error };
}
