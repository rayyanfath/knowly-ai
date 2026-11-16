"use client";

import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Clock,
  Eye,
  FolderOpen,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useMemo, useState } from "react";
import { AsciiLogoShowcase } from "@/components/ascii-logo-showcase";
import { BlogArticleCard } from "@/components/blog-article-card";
import { CategoryIcon } from "@/components/blog-category-icon";
import { Footer } from "@/components/footer";
import { LanguageSwitcher } from "@/components/language-switcher";
import { useLanguage } from "@/hooks/use-language";
import { getCategoryBySlug } from "@/lib/blog-config";
import { BLOG_POSTS, type BlogPost } from "@/lib/blog-data";

export default function CategoryDetailPage() {
  const params = useParams();
  const slug = (params?.slug as string) || "";
  const { lang } = useLanguage();

  const [selectedSubtopic, setSelectedSubtopic] = useState<string>("all");
  const [sortBy, setSortBy] = useState<"latest" | "popular">("latest");
  const [visibleCount, setVisibleCount] = useState<number>(6);

  const category = getCategoryBySlug(slug);

  // All posts belonging to this category
  const categoryPosts = useMemo(() => {
    return BLOG_POSTS.filter((p) => p.category === slug);
  }, [slug]);

  // Featured post for this category
  const featuredPost = useMemo(() => {
    return categoryPosts.find((p) => p.unggulan) || categoryPosts[0];
  }, [categoryPosts]);

  // Filter and sort
  const filteredPosts = useMemo(() => {
    let posts = [...categoryPosts];

    if (selectedSubtopic !== "all") {
      posts = posts.filter(
        (p) => p.subtopik?.toLowerCase() === selectedSubtopic.toLowerCase()
      );
    }

    if (sortBy === "popular") {
      posts.sort((a, b) => {
        const parseViews = (v: string) => parseFloat(v.replace("k", "")) * 1000;
        return parseViews(b.views) - parseViews(a.views);
      });
    } else {
      posts.sort((a, b) => {
        const timeA = a.publishedAt ? new Date(a.publishedAt).getTime() : 0;
        const timeB = b.publishedAt ? new Date(b.publishedAt).getTime() : 0;
        return timeB - timeA;
      });
    }

    return posts;
  }, [categoryPosts, selectedSubtopic, sortBy]);

  const displayedPosts = filteredPosts.slice(0, visibleCount);
  const hasMore = visibleCount < filteredPosts.length;

  if (!category) {
    return (
      <div className="min-h-screen bg-[#fafbfc] text-zinc-900 flex flex-col justify-between">
        <header className="flex h-16 w-full items-center justify-between border-b border-[#eaecf0] bg-white px-6">
          <Link href="/blog" className="flex items-center gap-2 font-bold text-sm">
            <ArrowLeft className="h-4 w-4" />
            <span>Kembali ke Blog</span>
          </Link>
        </header>
        <div className="mx-auto max-w-md py-20 text-center space-y-4 px-4">
          <h1 className="text-2xl font-black">Kategori Tidak Ditemukan</h1>
          <p className="text-xs text-zinc-500">
            Kategori yang Anda tuju mungkin belum aktif atau telah dipindahkan.
          </p>
          <Link
            href="/blog"
            className="inline-flex rounded-xl bg-black px-5 py-2.5 text-xs font-bold text-white"
          >
            Jelajahi Blog Knowly AI
          </Link>
        </div>
        <Footer />
      </div>
    );
  }

  // JSON-LD CollectionPage Schema
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: `${category.nama.id} — Knowly AI Blog`,
    description: category.deskripsi.id,
    url: `https://www.knowly-ai.my.id/blog/kategori/${category.slug}`,
    publisher: {
      "@type": "Organization",
      name: "Knowly AI",
      url: "https://www.knowly-ai.my.id",
    },
    mainEntity: {
      "@type": "ItemList",
      itemListElement: categoryPosts.map((post, idx) => ({
        "@type": "ListItem",
        position: idx + 1,
        url: `https://www.knowly-ai.my.id/blog/${post.slug}`,
        name: post.titleId,
      })),
    },
  };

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
            href="/blog"
            className="flex items-center gap-2 sm:gap-2.5 transition-opacity hover:opacity-85 min-w-0"
            title="Kembali ke Blog"
          >
            <Image
              src="/knowly-emblem-transparent.png"
              alt="Knowly AI Emblem"
              width={32}
              height={32}
              className="h-7 w-7 sm:h-8 sm:w-8 shrink-0 object-contain drop-shadow"
            />
            <span className="font-extrabold text-sm sm:text-base tracking-tight text-zinc-950 truncate">
              Knowly AI <span className="text-[11px] sm:text-xs font-semibold text-amber-600 font-mono">Kategori</span>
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
            <span className="hidden xs:inline">{lang === "en" ? "All Topics" : "Semua Topik"}</span>
          </Link>
        </div>
      </header>

      {/* Category Hero Banner with Dynamic Accent Colors */}
      <section
        style={{
          borderBottomColor: category.warnaBorderPill,
        }}
        className="relative overflow-hidden border-b py-8 sm:py-14 px-4 sm:px-12 bg-linear-to-b from-white via-zinc-50/40 to-white"
      >
        <div className="mx-auto max-w-5xl space-y-4 sm:space-y-6">
          {/* Breadcrumb */}
          <nav aria-label="Breadcrumb" className="text-xs text-zinc-400 flex items-center gap-2">
            <Link href="/blog" className="hover:text-zinc-900 transition font-medium">
              Blog
            </Link>
            <span>›</span>
            <span style={{ color: category.warnaAksen }} className="font-bold">
              {lang === "en" ? category.nama.en : category.nama.id}
            </span>
          </nav>

          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3 sm:gap-4">
              <span
                style={{
                  color: category.warnaAksen,
                  backgroundColor: category.warnaLatarPill,
                  borderColor: category.warnaBorderPill,
                }}
                className="flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-2xl border shadow-sm shrink-0"
              >
                <CategoryIcon iconName={category.ikon} className="h-6 w-6 sm:h-7 sm:w-7" />
              </span>

              <div>
                <h1 className="text-2xl sm:text-4xl font-black tracking-tight text-zinc-950">
                  {lang === "en" ? category.nama.en : category.nama.id}
                </h1>
                <p className="text-xs sm:text-sm text-zinc-500 font-medium">
                  {categoryPosts.length} artikel terbitan dalam topik ini
                </p>
              </div>
            </div>

            <span
              style={{
                color: category.warnaAksen,
                backgroundColor: category.warnaLatarPill,
                borderColor: category.warnaBorderPill,
              }}
              className="text-xs font-bold px-3 py-1 rounded-full border self-start sm:self-auto"
            >
              Rubrik Resmi
            </span>
          </div>

          <p className="text-xs sm:text-base text-zinc-600 max-w-3xl leading-relaxed">
            {lang === "en" ? category.deskripsi.en : category.deskripsi.id}
          </p>
        </div>
      </section>

      {/* Main Content Area */}
      <main className="mx-auto max-w-5xl py-8 sm:py-12 px-4 sm:px-12 space-y-8 sm:space-y-10">
        {/* Featured Mini-Hero for this category */}
        {featuredPost && (
          <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl border border-zinc-200/90 bg-white p-5 sm:p-8 shadow-xs">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div className="space-y-2 sm:space-y-3 max-w-2xl">
                <div className="flex items-center gap-2">
                  <span
                    style={{
                      color: category.warnaAksen,
                      backgroundColor: category.warnaLatarPill,
                      borderColor: category.warnaBorderPill,
                    }}
                    className="inline-flex items-center gap-1 rounded-full text-[10px] sm:text-[11px] font-bold px-2.5 py-0.5 border"
                  >
                    <Sparkles className="h-3 w-3" />
                    <span>Artikel Unggulan Kategori</span>
                  </span>

                  {featuredPost.subtopik && (
                    <span className="text-[10px] font-semibold text-zinc-400">
                      #{featuredPost.subtopik}
                    </span>
                  )}
                </div>

                <Link href={`/blog/${featuredPost.slug}`}>
                  <h2 className="text-lg sm:text-2xl font-black text-zinc-950 hover:text-amber-600 transition-colors leading-snug">
                    {lang === "en" ? featuredPost.titleEn : featuredPost.titleId}
                  </h2>
                </Link>

                <p className="text-xs sm:text-sm text-zinc-600 line-clamp-2 leading-relaxed">
                  {lang === "en" ? featuredPost.excerptEn : featuredPost.excerptId}
                </p>

                <div className="flex items-center gap-3 text-[11px] text-zinc-400 pt-1">
                  <span className="font-bold text-zinc-800">{featuredPost.author}</span>
                  <span>•</span>
                  <span>{featuredPost.date}</span>
                  <span>•</span>
                  <span>{featuredPost.readTime}</span>
                </div>
              </div>

              <Link
                href={`/blog/${featuredPost.slug}`}
                className="flex items-center justify-center gap-2 rounded-xl bg-zinc-950 px-5 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-zinc-800 transition active:scale-95 shrink-0 w-full md:w-auto"
              >
                <span>Baca Lengkap</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        )}

        {/* Subtopics Bar & Sort Controls */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-zinc-200 pb-4">
          {/* Subtopic Filter Chips */}
          <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
            <button
              type="button"
              onClick={() => setSelectedSubtopic("all")}
              aria-current={selectedSubtopic === "all" ? "page" : undefined}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition shrink-0 ${
                selectedSubtopic === "all"
                  ? "bg-zinc-950 text-white"
                  : "bg-white text-zinc-600 border border-zinc-200 hover:bg-zinc-50"
              }`}
            >
              Semua Subtopik
            </button>

            {category.subtopik.map((sub) => {
              const isSelected = selectedSubtopic.toLowerCase() === sub.toLowerCase();
              return (
                <button
                  key={sub}
                  type="button"
                  onClick={() => setSelectedSubtopic(sub)}
                  aria-current={isSelected ? "page" : undefined}
                  style={
                    isSelected
                      ? {
                          backgroundColor: category.warnaAksen,
                          color: "#ffffff",
                          borderColor: category.warnaAksen,
                        }
                      : undefined
                  }
                  className={`rounded-full px-3 py-1.5 text-xs font-bold transition shrink-0 border ${
                    isSelected
                      ? "shadow-2xs"
                      : "bg-white text-zinc-600 border-zinc-200 hover:bg-zinc-50"
                  }`}
                >
                  #{sub}
                </button>
              );
            })}
          </div>

          {/* Sort Selector */}
          <div className="flex items-center gap-1.5 text-xs shrink-0 self-end sm:self-auto">
            <span className="text-zinc-400 font-medium">Urutkan:</span>
            <button
              type="button"
              onClick={() => setSortBy("latest")}
              className={`px-2.5 py-1 rounded-lg font-bold transition ${
                sortBy === "latest" ? "bg-zinc-900 text-white" : "text-zinc-600 hover:bg-zinc-100"
              }`}
            >
              Terbaru
            </button>
            <button
              type="button"
              onClick={() => setSortBy("popular")}
              className={`px-2.5 py-1 rounded-lg font-bold transition ${
                sortBy === "popular" ? "bg-zinc-900 text-white" : "text-zinc-600 hover:bg-zinc-100"
              }`}
            >
              Terpopuler
            </button>
          </div>
        </div>

        {/* Article Cards Grid */}
        {displayedPosts.length > 0 ? (
          <div className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
              {displayedPosts.map((post) => (
                <BlogArticleCard
                  key={post.slug}
                  post={post}
                  lang={lang}
                  showCategoryLink={false}
                />
              ))}
            </div>

            {/* Load More Button */}
            {hasMore && (
              <div className="pt-4 text-center">
                <button
                  type="button"
                  onClick={() => setVisibleCount((prev) => prev + 6)}
                  className="inline-flex items-center gap-2 rounded-xl border border-zinc-300 bg-white px-6 py-2.5 text-xs font-bold text-zinc-800 shadow-2xs hover:bg-zinc-50 active:scale-95 transition"
                >
                  <span>Muat Lebih Banyak Artikel</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="rounded-3xl border border-dashed border-zinc-200 bg-white p-8 sm:p-12 text-center space-y-3">
            <FolderOpen className="h-10 w-10 text-zinc-300 mx-auto" />
            <h3 className="font-bold text-base text-zinc-900">
              Belum ada artikel untuk subtopik ini
            </h3>
            <p className="text-xs text-zinc-500 max-w-sm mx-auto">
              Silakan pilih subtopik lain atau reset filter untuk membaca artikel lainnya.
            </p>
            <button
              type="button"
              onClick={() => setSelectedSubtopic("all")}
              className="inline-flex rounded-xl bg-zinc-900 px-4 py-2 text-xs font-bold text-white hover:bg-zinc-800 transition"
            >
              Tampilkan Semua Subtopik
            </button>
          </div>
        )}
      </main>

      {/* ASCII Logo Showcase & Global Footer */}
      <AsciiLogoShowcase />
      <Footer />
    </div>
  );
}
