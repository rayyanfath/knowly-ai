"use client";

import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  Calendar,
  Check,
  Clock,
  Eye,
  Heart,
  Share2,
  Sparkles,
  Zap,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { AsciiLogoShowcase } from "@/components/ascii-logo-showcase";
import { BlogArticleCard } from "@/components/blog-article-card";
import { CategoryIcon } from "@/components/blog-category-icon";
import { Footer } from "@/components/footer";
import { LanguageSwitcher } from "@/components/language-switcher";
import { useLanguage } from "@/hooks/use-language";
import { useBlogBookmarks } from "@/lib/blog-bookmarks";
import { getCategoryBySlug } from "@/lib/blog-config";
import { BLOG_POSTS, type BlogPost } from "@/lib/blog-data";

export default function BlogDetailPage() {
  const params = useParams();
  const slug = params?.slug as string;
  const { lang } = useLanguage();
  const { isBookmarked, toggle } = useBlogBookmarks();

  const [likes, setLikes] = useState(42);
  const [hasLiked, setHasLiked] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [readingProgress, setReadingProgress] = useState(0);

  const post = BLOG_POSTS.find((p) => p.slug === slug) ?? BLOG_POSTS[0]!;
  const bookmarked = isBookmarked(post.slug);

  const category = getCategoryBySlug(post.category);
  const accentColor = category?.warnaAksen || "#92400E";
  const pillBg = category?.warnaLatarPill || "#FEF3C7";
  const pillBorder = category?.warnaBorderPill || "#FDE68A";

  // Related articles from same category
  const relatedPosts = useMemo(() => {
    return BLOG_POSTS.filter(
      (p) => p.category === post.category && p.slug !== post.slug
    ).slice(0, 3);
  }, [post.category, post.slug]);

  // Reading Progress Bar
  useEffect(() => {
    const handleScroll = () => {
      const totalScroll = document.documentElement.scrollTop;
      const windowHeight =
        document.documentElement.scrollHeight - document.documentElement.clientHeight;
      if (windowHeight > 0) {
        const scrollPercent = (totalScroll / windowHeight) * 100;
        setReadingProgress(Math.min(100, Math.max(0, scrollPercent)));
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const handleLike = () => {
    if (!hasLiked) {
      setLikes((prev) => prev + 1);
      setHasLiked(true);
    } else {
      setLikes((prev) => prev - 1);
      setHasLiked(false);
    }
  };

  const handleShare = async () => {
    const shareUrl = typeof window !== "undefined" ? window.location.href : "";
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
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    }
  };

  const handleToggleBookmark = () => {
    toggle(post.slug);
  };

  // JSON-LD Article Schema
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.titleId,
    description: post.excerptId,
    author: {
      "@type": "Person",
      name: post.author,
      jobTitle: post.role,
    },
    publisher: {
      "@type": "Organization",
      name: "Knowly AI",
      url: "https://www.knowly-ai.my.id",
    },
    datePublished: post.publishedAt || "2026-11-01T00:00:00Z",
    url: `https://www.knowly-ai.my.id/blog/${post.slug}`,
    articleSection: category?.nama.id,
  };

  const articleParagraphs =
    lang === "en" && post.contentEn && post.contentEn.length > 0
      ? post.contentEn
      : post.contentId && post.contentId.length > 0
      ? post.contentId
      : [
          "Dalam beberapa tahun terakhir, ketergantungan terhadap model AI murni tanpa konteks retrieval terbukti berisiko tinggi bagi sektor pendidikan, riset akademik, dan pengambilan keputusan hukum.",
          "Di sinilah arsitektur Retrieval-Augmented Generation (RAG) 2.0 hadir sebagai penyelamat dengan mengaitkan setiap jawaban pada nomor halaman dokumen asli.",
        ];

  return (
    <div className="min-h-screen bg-[#fafbfc] text-zinc-900 select-text selection:bg-amber-500 selection:text-white">
      {/* Inject SEO JSON-LD */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Top Header */}
      <header className="sticky top-0 z-40 flex h-16 w-full items-center justify-between border-b border-[#eaecf0] bg-white/95 px-4 sm:px-6 backdrop-blur-md">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <Link
            href="/"
            className="flex items-center gap-2 sm:gap-2.5 transition-opacity hover:opacity-85 min-w-0"
            title="Kembali ke Beranda"
          >
            <Image
              src="/knowly-emblem-transparent.png"
              alt="Knowly AI Emblem"
              width={32}
              height={32}
              className="h-7 w-7 sm:h-8 sm:w-8 shrink-0 object-contain drop-shadow"
            />
            <span className="font-extrabold text-sm sm:text-base tracking-tight text-zinc-950 truncate">
              Knowly AI <span className="text-xs font-semibold text-amber-600 font-mono hidden xs:inline">Article</span>
            </span>
          </Link>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <LanguageSwitcher />
          <Link
            href="/blog"
            className="flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-2.5 sm:px-3.5 py-1.5 text-xs font-bold text-zinc-700 shadow-2xs hover:bg-zinc-50 hover:text-black transition"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span className="hidden xs:inline">{lang === "en" ? "Articles" : "Blog"}</span>
          </Link>
        </div>

        {/* Dynamic Reading Progress Bar */}
        <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-zinc-100">
          <div
            style={{
              width: `${readingProgress}%`,
              backgroundColor: accentColor,
            }}
            className="h-full transition-all duration-150"
          />
        </div>
      </header>

      {/* Article Hero */}
      <article className="mx-auto max-w-3xl py-8 sm:py-12 px-4 sm:px-8 space-y-6 sm:space-y-8">
        <div className="space-y-3 sm:space-y-4">
          {/* Breadcrumb Navigation */}
          <nav aria-label="Breadcrumb" className="text-xs text-zinc-400 flex items-center gap-2 flex-wrap pb-1">
            <Link href="/blog" className="hover:text-zinc-900 transition font-medium">
              Blog
            </Link>
            <span>›</span>
            {category && (
              <>
                <Link
                  href={`/blog/kategori/${category.slug}`}
                  style={{ color: accentColor }}
                  className="font-bold hover:underline"
                >
                  {lang === "en" ? category.nama.en : category.nama.id}
                </Link>
                <span>›</span>
              </>
            )}
            <span className="text-zinc-500 font-medium truncate max-w-[200px] sm:max-w-xs">
              {lang === "en" ? post.titleEn : post.titleId}
            </span>
          </nav>

          {/* Category Pill (clickable) & Badges */}
          <div className="flex items-center gap-2 flex-wrap">
            <Link
              href={`/blog/kategori/${post.category}`}
              style={{
                color: accentColor,
                backgroundColor: pillBg,
                borderColor: pillBorder,
              }}
              className="inline-flex items-center gap-1.5 rounded-full text-xs font-bold px-3 py-1 border transition hover:opacity-85 shadow-2xs"
            >
              {category && <CategoryIcon iconName={category.ikon} className="h-3.5 w-3.5" />}
              <span>{lang === "en" ? post.categoryLabelEn : post.categoryLabelId}</span>
            </Link>

            {post.subtopik && (
              <span className="text-xs font-semibold text-zinc-400">
                #{post.subtopik}
              </span>
            )}

            <span className="text-xs font-bold text-zinc-300">•</span>
            <span className="text-xs text-zinc-500 font-semibold">{post.badge}</span>
          </div>

          <h1 className="text-2xl sm:text-4xl md:text-5xl font-black tracking-tight text-zinc-950 leading-[1.2]">
            {lang === "en" ? post.titleEn : post.titleId}
          </h1>

          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4 pt-3 sm:pt-4 border-b border-zinc-200 pb-4 sm:pb-6 text-xs text-zinc-500">
            <div className="flex items-center gap-2.5 sm:gap-3">
              <div className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full bg-zinc-900 text-white font-bold text-xs sm:text-sm">
                {post.author[0]}
              </div>
              <div>
                <p className="font-bold text-zinc-900 text-xs sm:text-sm">{post.author}</p>
                <p className="text-[10px] sm:text-[11px] text-zinc-400">{post.role}</p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 sm:gap-3 text-[11px] sm:text-xs">
              <span className="flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5 text-zinc-400" />
                {post.date}
              </span>
              <span>•</span>
              <span className="flex items-center gap-1">
                <Clock className="h-3.5 w-3.5 text-zinc-400" />
                {post.readTime}
              </span>
              <span>•</span>
              <span className="flex items-center gap-1">
                <Eye className="h-3.5 w-3.5 text-zinc-400" />
                {post.views} pembaca
              </span>
            </div>
          </div>
        </div>

        {/* Lead Excerpt */}
        <p className="text-base sm:text-lg font-medium text-zinc-700 leading-relaxed border-l-4 border-amber-400 pl-3.5 sm:pl-4 py-1 italic bg-amber-50/30 rounded-r-xl">
          &ldquo;{lang === "en" ? post.excerptEn : post.excerptId}&rdquo;
        </p>

        {/* Finance / Advisory Disclaimer Banner */}
        {(post.category === "finance" || post.disclaimer) && (
          <div
            role="note"
            className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 sm:p-5 flex items-start gap-3 text-emerald-950"
          >
            <AlertTriangle className="h-5 w-5 text-emerald-700 shrink-0 mt-0.5" />
            <div className="space-y-1 text-xs sm:text-sm">
              <p className="font-bold">Pemberitahuan Kepatuhan Edukasi Finansial</p>
              <p className="text-emerald-800 leading-relaxed">
                {post.disclaimer ||
                  "Catatan: Bukan saran keuangan. Seluruh informasi disajikan semata-mata untuk tujuan edukasi dan literasi umum. Konsultasikan keputusan investasi Anda dengan penasihat keuangan berlisensi."}
              </p>
            </div>
          </div>
        )}

        {/* Dynamic Article Body Content */}
        <div className="prose prose-zinc max-w-none text-xs sm:text-base leading-relaxed space-y-4 sm:space-y-6 text-zinc-800">
          {articleParagraphs.map((paragraph, index) => (
            <p key={index} className="text-sm sm:text-base leading-relaxed">
              {paragraph}
            </p>
          ))}

          {/* Interactive Workspace Callout */}
          <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-4 sm:p-6 my-4 sm:my-6 text-center space-y-3">
            <h3 className="font-extrabold text-sm sm:text-base text-zinc-950">
              Ingin Menguji Pengetahuan Ini pada Dokumen Anda?
            </h3>
            <p className="text-xs text-zinc-600 max-w-md mx-auto">
              Unggah jurnal ilmiah, laporan, atau slide kuliah Anda ke Knowly AI dan rasakan pengalaman tanya jawab dokumen dengan sitasi halaman instan.
            </p>
            <Link
              href="/"
              className="inline-flex items-center justify-center gap-2 w-full sm:w-auto rounded-xl bg-black px-6 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-zinc-800 transition"
            >
              <Zap className="h-3.5 w-3.5 text-amber-400" />
              <span>Buka Ruang Kerja Knowly AI</span>
            </Link>
          </div>
        </div>

        {/* Floating Social & Reaction Bar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between border-t border-b border-zinc-200 py-3 sm:py-4 my-6 sm:my-8 gap-3">
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={handleLike}
              className={`flex-1 sm:flex-none flex items-center justify-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition min-h-[40px] ${
                hasLiked
                  ? "bg-rose-50 text-rose-600 border border-rose-200"
                  : "bg-white text-zinc-700 border border-zinc-200 hover:bg-zinc-50"
              }`}
            >
              <Heart className={`h-4 w-4 ${hasLiked ? "fill-rose-500" : ""}`} />
              <span>{likes} Suka</span>
            </button>

            <button
              type="button"
              onClick={handleToggleBookmark}
              className={`flex-1 sm:flex-none flex items-center justify-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition min-h-[40px] ${
                bookmarked
                  ? "bg-amber-50 text-amber-700 border border-amber-300"
                  : "bg-white text-zinc-700 border border-zinc-200 hover:bg-zinc-50"
              }`}
            >
              {bookmarked ? (
                <BookmarkCheck className="h-4 w-4 fill-amber-500 text-amber-700" />
              ) : (
                <Bookmark className="h-4 w-4" />
              )}
              <span>{bookmarked ? "Tersimpan" : "Simpan"}</span>
            </button>

            <button
              type="button"
              onClick={handleShare}
              className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 rounded-full bg-white text-zinc-700 border border-zinc-200 px-4 py-2 text-xs font-bold hover:bg-zinc-50 transition min-h-[40px]"
            >
              {copiedLink ? <Check className="h-4 w-4 text-emerald-600" /> : <Share2 className="h-4 w-4" />}
              <span>{copiedLink ? "Link Tersalin!" : "Bagikan"}</span>
            </button>
          </div>

          <Link
            href="/blog"
            className="text-xs font-bold text-zinc-500 hover:text-black transition text-center sm:text-right py-2"
          >
            ← Kembali ke Semua Artikel
          </Link>
        </div>

        {/* Related Articles Block (Artikel Terkait - 3 cards from same category) */}
        {relatedPosts.length > 0 && (
          <section className="pt-8 border-t border-zinc-200 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg sm:text-xl font-black text-zinc-950">
                  Artikel Terkait di {category?.nama.id}
                </h3>
                <p className="text-xs text-zinc-500">
                  Perluas wawasan Anda dengan artikel lain dalam rubrik ini
                </p>
              </div>

              {category && (
                <Link
                  href={`/blog/kategori/${category.slug}`}
                  className="text-xs font-bold text-zinc-900 hover:text-zinc-600 inline-flex items-center gap-1"
                >
                  <span>Lihat Semua</span>
                  <ArrowRight className="h-3 w-3" />
                </Link>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {relatedPosts.map((related) => (
                <BlogArticleCard key={related.slug} post={related} lang={lang} />
              ))}
            </div>
          </section>
        )}
      </article>

      {/* ASCII Logo Showcase & Global Footer */}
      <AsciiLogoShowcase />
      <Footer />
    </div>
  );
}
