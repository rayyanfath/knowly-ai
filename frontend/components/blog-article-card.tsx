"use client";

import {
  Bookmark,
  BookmarkCheck,
  Check,
  Clock,
  Eye,
  Share2,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useBlogBookmarks } from "@/lib/blog-bookmarks";
import { getCategoryBySlug } from "@/lib/blog-config";
import type { BlogPost } from "@/lib/blog-data";

interface BlogArticleCardProps {
  post: BlogPost;
  lang: "id" | "en";
  className?: string;
  showCategoryLink?: boolean;
}

export function BlogArticleCard({
  post,
  lang,
  className = "",
  showCategoryLink = true,
}: BlogArticleCardProps) {
  const { isBookmarked, toggle } = useBlogBookmarks();
  const bookmarked = isBookmarked(post.slug);
  const [copied, setCopied] = useState(false);

  const catConfig = getCategoryBySlug(post.category);
  const accentColor = catConfig?.warnaAksen || "#92400E";
  const pillBg = catConfig?.warnaLatarPill || "#FEF3C7";
  const pillBorder = catConfig?.warnaBorderPill || "#FDE68A";

  const handleShare = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const shareUrl = typeof window !== "undefined" ? `${window.location.origin}/blog/${post.slug}` : "";
    const title = lang === "en" ? post.titleEn : post.titleId;

    if (navigator.share) {
      try {
        await navigator.share({
          title,
          text: lang === "en" ? post.excerptEn : post.excerptId,
          url: shareUrl,
        });
        return;
      } catch {
        // Fallback to clipboard
      }
    }

    if (typeof window !== "undefined") {
      navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleBookmark = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggle(post.slug);
  };

  // Check if article is newer than 7 days
  const isRecent = (() => {
    if (post.isNew) return true;
    if (!post.publishedAt) return false;
    const pubDate = new Date(post.publishedAt).getTime();
    const now = new Date().getTime();
    const diffDays = (now - pubDate) / (1000 * 60 * 60 * 24);
    return diffDays <= 7;
  })();

  return (
    <article
      className={`group relative flex flex-col justify-between rounded-2xl sm:rounded-3xl border border-zinc-200/90 bg-white p-4 sm:p-6 shadow-xs hover:shadow-md hover:border-zinc-300 transition-all duration-200 active:scale-[0.99] ${className}`}
    >
      <div className="space-y-3">
        {/* Top Meta: Category Pill + Badge on Left, Clock on Right (Strictly single row, no wrap!) */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0 overflow-hidden">
            {showCategoryLink ? (
              <Link
                href={`/blog/kategori/${post.category}`}
                onClick={(e) => e.stopPropagation()}
                style={{
                  color: accentColor,
                  backgroundColor: pillBg,
                  borderColor: pillBorder,
                }}
                className="inline-flex items-center gap-1 rounded-full text-[10px] sm:text-[11px] font-bold px-2.5 py-0.5 border transition hover:opacity-80 shrink-0"
              >
                <span>{lang === "en" ? post.categoryLabelEn : post.categoryLabelId}</span>
              </Link>
            ) : (
              <span
                style={{
                  color: accentColor,
                  backgroundColor: pillBg,
                  borderColor: pillBorder,
                }}
                className="inline-flex items-center gap-1 rounded-full text-[10px] sm:text-[11px] font-bold px-2.5 py-0.5 border shrink-0"
              >
                {lang === "en" ? post.categoryLabelEn : post.categoryLabelId}
              </span>
            )}

            {isRecent && (
              <span className="rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold px-2 py-0.5 border border-emerald-200/70 shrink-0">
                {lang === "en" ? "New" : "Baru"}
              </span>
            )}

            {post.isTrending && (
              <span className="rounded-full bg-rose-50 text-rose-700 text-[10px] font-bold px-2 py-0.5 border border-rose-200/70 shrink-0">
                Trending
              </span>
            )}
          </div>

          <div className="flex items-center gap-1 text-[11px] font-semibold text-zinc-400 shrink-0">
            <Clock className="h-3.5 w-3.5" />
            <span>{post.readTime}</span>
          </div>
        </div>

        {/* Title (Always deep black font-extrabold matching style Gambar 4, never turns orange) */}
        <Link href={`/blog/${post.slug}`} className="block focus:outline-none">
          <h3 className="text-sm sm:text-base font-extrabold text-zinc-950 hover:text-zinc-700 transition-colors line-clamp-3 leading-snug">
            {lang === "en" ? post.titleEn : post.titleId}
          </h3>
        </Link>

        {/* Excerpt */}
        <p className="text-xs text-zinc-500 line-clamp-2 sm:line-clamp-3 leading-relaxed">
          {lang === "en" ? post.excerptEn : post.excerptId}
        </p>

        {post.subtopik && (
          <div className="pt-1">
            <span className="inline-block text-[10px] font-medium text-zinc-500 bg-zinc-50 border border-zinc-200/80 rounded px-2 py-0.5">
              #{post.subtopik}
            </span>
          </div>
        )}
      </div>

      {/* Card Footer: Author + Actions (Share, Bookmark, Baca in solid black) */}
      <div className="pt-3.5 mt-3 border-t border-zinc-100 flex items-center justify-between text-xs gap-2">
        <div className="min-w-0 flex-1">
          <p className="font-bold text-zinc-900 truncate text-[11px] sm:text-xs">{post.author}</p>
          <div className="flex items-center gap-1.5 text-[10px] text-zinc-400 whitespace-nowrap overflow-hidden">
            <span>{post.date}</span>
            <span>•</span>
            <span className="flex items-center gap-0.5">
              <Eye className="h-2.5 w-2.5" />
              {post.views}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={handleShare}
            aria-label="Bagikan artikel"
            title={copied ? "Link Tersalin!" : "Bagikan"}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-500 hover:text-black hover:bg-zinc-100 active:scale-95 transition"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-emerald-600" />
            ) : (
              <Share2 className="h-3.5 w-3.5" />
            )}
          </button>

          <button
            type="button"
            onClick={handleBookmark}
            aria-label={bookmarked ? "Hapus dari simpanan" : "Simpan artikel"}
            title={bookmarked ? "Tersimpan" : "Simpan"}
            className={`flex h-8 w-8 items-center justify-center rounded-lg active:scale-95 transition ${
              bookmarked
                ? "bg-amber-50 text-amber-700 border border-amber-200/80"
                : "text-zinc-500 hover:text-black hover:bg-zinc-100"
            }`}
          >
            {bookmarked ? (
              <BookmarkCheck className="h-3.5 w-3.5 fill-amber-500 text-amber-700" />
            ) : (
              <Bookmark className="h-3.5 w-3.5" />
            )}
          </button>

          <Link
            href={`/blog/${post.slug}`}
            className="flex items-center gap-1 font-bold text-zinc-950 hover:text-zinc-600 transition-colors pl-1 py-1"
          >
            <span className="text-[11px] sm:text-xs font-bold">{lang === "en" ? "Read" : "Baca"}</span>
          </Link>
        </div>
      </div>
    </article>
  );
}
