"use client";

import { useEffect, useState } from "react";

const STORAGE_KEY = "knowly_blog_bookmarks";

export function getStoredBookmarks(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function toggleStoredBookmark(slug: string): boolean {
  if (typeof window === "undefined") return false;
  try {
    const current = getStoredBookmarks();
    let updated: string[];
    let isNowSaved = false;
    if (current.includes(slug)) {
      updated = current.filter((s) => s !== slug);
      isNowSaved = false;
    } else {
      updated = [...current, slug];
      isNowSaved = true;
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    window.dispatchEvent(new Event("knowly_bookmarks_updated"));
    return isNowSaved;
  } catch {
    return false;
  }
}

export function useBlogBookmarks() {
  const [bookmarks, setBookmarks] = useState<string[]>([]);

  useEffect(() => {
    setBookmarks(getStoredBookmarks());

    const handleUpdate = () => {
      setBookmarks(getStoredBookmarks());
    };

    window.addEventListener("knowly_bookmarks_updated", handleUpdate);
    window.addEventListener("storage", handleUpdate);
    return () => {
      window.removeEventListener("knowly_bookmarks_updated", handleUpdate);
      window.removeEventListener("storage", handleUpdate);
    };
  }, []);

  const isBookmarked = (slug: string) => bookmarks.includes(slug);

  const toggle = (slug: string) => {
    return toggleStoredBookmark(slug);
  };

  return { bookmarks, isBookmarked, toggle };
}
