"use client";

import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Calendar,
  Clock,
  Eye,
  FolderOpen,
  LayoutGrid,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AsciiLogoShowcase } from "@/components/ascii-logo-showcase";
import { BlogArticleCard } from "@/components/blog-article-card";
import { CategoryIcon } from "@/components/blog-category-icon";
import { Footer } from "@/components/footer";
import { LanguageSwitcher } from "@/components/language-switcher";
import { useLanguage } from "@/hooks/use-language";
import { useBlogBookmarks } from "@/lib/blog-bookmarks";
import {
  type BlogCategoryConfig,
  getActiveCategories,
  getCategoryBySlug,
} from "@/lib/blog-config";
import { BLOG_POSTS, type BlogPost } from "@/lib/blog-data";

export default function BlogListingPage() {
  const { lang } = useLanguage();
  const { bookmarks } = useBlogBookmarks();
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [isCategorySheetOpen, setIsCategorySheetOpen] = useState(false);
  const [showOnlyBookmarks, setShowOnlyBookmarks] = useState(false);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const chipsContainerRef = useRef<HTMLDivElement>(null);
  const activeChipRef = useRef<HTMLButtonElement>(null);

  const activeCategories = getActiveCategories();

  // Auto-center active chip on horizontal scroll
  useEffect(() => {
    if (activeChipRef.current && chipsContainerRef.current) {
      activeChipRef.current.scrollIntoView({
        behavior: "smooth",
        inline: "center",
        block: "nearest",
      });
    }
  }, [selectedCategory, showOnlyBookmarks]);

  // Filter posts based on category, search, and bookmarks
  const filteredPosts = BLOG_POSTS.filter((post) => {
    if (showOnlyBookmarks && !bookmarks.includes(post.slug)) {
      return false;
    }
    const matchesCat = selectedCategory === "all" || post.category === selectedCategory;
    const title = lang === "en" ? post.titleEn : post.titleId;
    const excerpt = lang === "en" ? post.excerptEn : post.excerptId;
    const sub = post.subtopik ?? "";
    const matchesSearch =
      title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      excerpt.toLowerCase().includes(searchQuery.toLowerCase()) ||
      sub.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCat && matchesSearch;
  });

  const featured = BLOG_POSTS.find((p) => p.slug === "masa-depan-rag-2-0-agen-otonom") || BLOG_POSTS[0]!;

  const handleSelectCategory = (slug: string) => {
    setSelectedCategory(slug);
    setShowOnlyBookmarks(false);
  };

  const handleFocusSearch = () => {
    searchInputRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    searchInputRef.current?.focus();
  };

  const isDefaultView = selectedCategory === "all" && !searchQuery.trim() && !showOnlyBookmarks;

  return (
    <div className="min-h-screen bg-[#fafbfc] text-zinc-900 select-text selection:bg-amber-500 selection:text-white pb-20 sm:pb-0">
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
              Knowly AI <span className="text-[11px] sm:text-xs font-semibold text-amber-600 font-mono">Blog & Magazine</span>
            </span>
          </Link>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <LanguageSwitcher />
          <Link
            href="/"
            className="flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-2.5 sm:px-3.5 py-1.5 text-xs font-bold text-zinc-700 shadow-2xs hover:bg-zinc-50 hover:text-black transition"
            aria-label="Kembali ke Beranda"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span className="hidden xs:inline">{lang === "en" ? "Home" : "Beranda"}</span>
          </Link>
        </div>
      </header>

      {/* Hero Featured Article (Mobile-first fluid clamp) */}
      <section className="relative overflow-hidden border-b border-[#eaecf0] bg-linear-to-b from-white via-zinc-50/50 to-white py-6 sm:py-14 px-4 sm:px-12">
        <div className="mx-auto max-w-5xl space-y-4 sm:space-y-8">
          <div>
            <h1 className="text-[clamp(1.5rem,4.5vw,2.85rem)] font-black tracking-tight text-zinc-950 max-w-3xl leading-[1.2]">
              {lang === "en" ? featured.titleEn : featured.titleId}
            </h1>
          </div>

          <p className="text-xs sm:text-base text-zinc-600 max-w-3xl leading-relaxed">
            {lang === "en" ? featured.excerptEn : featured.excerptId}
          </p>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 pt-3 sm:pt-4 border-t border-zinc-200/80">
            <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-[11px] sm:text-xs text-zinc-600">
              <span className="font-bold text-zinc-900">{featured.author}</span>
              <span>•</span>
              <span className="flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5 text-zinc-400" />
                {featured.date}
              </span>
              <span>•</span>
              <span className="flex items-center gap-1">
                <Clock className="h-3.5 w-3.5 text-zinc-400" />
                {featured.readTime}
              </span>
              <span>•</span>
              <span className="flex items-center gap-1">
                <Eye className="h-3.5 w-3.5 text-zinc-400" />
                {featured.views} {lang === "en" ? "readers" : "pembaca"}
              </span>
            </div>

            <Link
              href={`/blog/${featured.slug}`}
              className="flex items-center justify-center gap-2 w-full sm:w-auto rounded-xl bg-black px-6 py-3 text-xs font-bold text-white shadow-xs hover:bg-zinc-800 transition active:scale-98"
            >
              <span>{lang === "en" ? "Read Full Article" : "Baca Selengkapnya"}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </section>

      {/* Main Content & Categories */}
      <main className="mx-auto max-w-5xl py-6 sm:py-12 px-4 sm:px-12 space-y-8 sm:space-y-12">
        {/* Sticky Filter Bar on Scroll */}
        <div className="sticky top-16 z-30 -mx-4 sm:mx-0 px-4 sm:px-0 py-2.5 bg-white/95 backdrop-blur-md border-b border-zinc-200 shadow-2xs sm:shadow-none">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            {/* Category Chips with Horizontal Snap & Swipeable to the right */}
            <div className="relative flex-1 min-w-0 flex items-center">
              <div
                ref={chipsContainerRef}
                className="flex items-center gap-1.5 sm:gap-2 w-full overflow-x-auto flex-nowrap pb-1 sm:pb-0 scroll-smooth snap-x snap-mandatory [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
                style={{ WebkitOverflowScrolling: "touch" }}
              >
                {/* All Topics Chip */}
                <button
                  ref={selectedCategory === "all" && !showOnlyBookmarks ? activeChipRef : null}
                  type="button"
                  onClick={() => handleSelectCategory("all")}
                  aria-current={selectedCategory === "all" && !showOnlyBookmarks ? "page" : undefined}
                  className={`snap-start rounded-full px-3.5 sm:px-4 py-2 text-xs font-bold transition-all shrink-0 min-h-[36px] flex items-center justify-center ${
                    selectedCategory === "all" && !showOnlyBookmarks
                      ? "bg-zinc-950 text-white shadow-xs"
                      : "bg-white text-zinc-600 border border-zinc-200 hover:bg-zinc-50 hover:text-black"
                  }`}
                >
                  {lang === "en" ? "All Topics" : "Semua Topik"}
                </button>

                {/* Dynamic Category Chips from Config */}
                {activeCategories.map((cat) => {
                  const isSelected = selectedCategory === cat.slug && !showOnlyBookmarks;
                  return (
                    <button
                      key={cat.slug}
                      ref={isSelected ? activeChipRef : null}
                      type="button"
                      onClick={() => handleSelectCategory(cat.slug)}
                      aria-current={isSelected ? "page" : undefined}
                      style={
                        isSelected
                          ? { backgroundColor: "#18181b", color: "#ffffff", borderColor: "#18181b" }
                          : undefined
                      }
                      className={`snap-start rounded-full px-3.5 sm:px-4 py-2 text-xs font-bold transition-all shrink-0 min-h-[36px] flex items-center gap-1.5 border ${
                        isSelected
                          ? "shadow-xs"
                          : "bg-white text-zinc-600 border-zinc-200 hover:bg-zinc-50 hover:text-black"
                      }`}
                    >
                      <CategoryIcon iconName={cat.ikon} className="h-3.5 w-3.5" />
                      <span>{lang === "en" ? cat.nama.en : cat.nama.id}</span>
                    </button>
                  );
                })}

                {/* Bookmarks Filter Chip */}
                <button
                  ref={showOnlyBookmarks ? activeChipRef : null}
                  type="button"
                  onClick={() => {
                    setShowOnlyBookmarks(true);
                    setSelectedCategory("all");
                  }}
                  aria-current={showOnlyBookmarks ? "page" : undefined}
                  className={`snap-start rounded-full px-3.5 sm:px-4 py-2 text-xs font-bold transition-all shrink-0 min-h-[36px] flex items-center gap-1.5 border ${
                    showOnlyBookmarks
                      ? "bg-amber-600 text-white border-amber-600 shadow-xs"
                      : "bg-white text-zinc-600 border-zinc-200 hover:bg-zinc-50 hover:text-black"
                  }`}
                >
                  <Bookmark className={`h-3.5 w-3.5 ${showOnlyBookmarks ? "fill-white" : ""}`} />
                  <span>{lang === "en" ? "Saved" : "Tersimpan"} ({bookmarks.length})</span>
                </button>
              </div>

              {/* Right edge fade indicator for horizontal scroll */}
              <div className="pointer-events-none absolute right-0 top-0 bottom-0 w-8 bg-gradient-to-l from-white via-white/80 to-transparent" />
            </div>

            {/* Search Box */}
            <div className="relative w-full sm:w-64 shrink-0">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
            <input
              ref={searchInputRef}
              type="search"
              placeholder={lang === "en" ? "Search articles or subtopics..." : "Cari artikel atau subtopik..."}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-full border border-zinc-200 bg-white pl-9 pr-8 py-2 text-xs text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-1 focus:ring-black min-h-[38px]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Bersihkan pencarian"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 p-1"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

        {/* Search / Filter Feedback Heading */}
        {(searchQuery || selectedCategory !== "all" || showOnlyBookmarks) && (
          <div className="flex items-center justify-between gap-3 bg-zinc-50 rounded-2xl p-4 border border-zinc-200">
            <div className="space-y-0.5">
              <h2 className="text-sm font-bold text-zinc-900">
                {showOnlyBookmarks
                  ? lang === "en" ? "Saved Articles" : "Artikel yang Anda Simpan"
                  : selectedCategory !== "all"
                  ? `${lang === "en" ? "Category" : "Kategori"}: ${
                      lang === "en"
                        ? getCategoryBySlug(selectedCategory)?.nama.en
                        : getCategoryBySlug(selectedCategory)?.nama.id
                    }`
                  : lang === "en" ? "Search Results" : "Hasil Pencarian"}
              </h2>
              <p className="text-xs text-zinc-500">
                Menemukan {filteredPosts.length} artikel {searchQuery ? `untuk "${searchQuery}"` : ""}
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setSelectedCategory("all");
                setSearchQuery("");
                setShowOnlyBookmarks(false);
              }}
              className="text-xs font-bold text-amber-700 hover:underline shrink-0"
            >
              Reset Filter
            </button>
          </div>
        )}

        {/* Main Articles Grid (1 col mobile, 2 col tablet, 3 col desktop) */}
        {filteredPosts.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            {filteredPosts.map((post) => (
              <BlogArticleCard key={post.slug} post={post} lang={lang} />
            ))}
          </div>
        ) : (
          <div className="rounded-3xl border border-dashed border-zinc-200 bg-white p-8 sm:p-12 text-center space-y-3">
            <FolderOpen className="h-10 w-10 text-zinc-300 mx-auto" />
            <h3 className="font-bold text-base text-zinc-900">
              {lang === "en" ? "No articles found" : "Tidak ada artikel ditemukan"}
            </h3>
            <p className="text-xs text-zinc-500 max-w-sm mx-auto">
              {showOnlyBookmarks
                ? lang === "en"
                  ? "You have not saved any articles yet. Click the bookmark icon on any card to save it."
                  : "Anda belum menyimpan artikel apapun. Klik ikon bookmark pada kartu artikel untuk menyimpannya."
                : lang === "en"
                ? "Try searching with different keywords or switch categories."
                : "Coba cari dengan kata kunci lain atau pilih kategori yang berbeda."}
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory("all");
                setSearchQuery("");
                setShowOnlyBookmarks(false);
              }}
              className="inline-flex rounded-xl bg-zinc-900 px-4 py-2 text-xs font-bold text-white hover:bg-zinc-800 transition"
            >
              {lang === "en" ? "Show All Articles" : "Lihat Semua Artikel"}
            </button>
          </div>
        )}

        {/* Dedicated Section per Category (Only rendered on default 'all' view) */}
        {isDefaultView && (
          <div className="space-y-12 sm:space-y-16 pt-6 border-t border-zinc-200">
            <div className="text-center space-y-1 max-w-xl mx-auto">
              <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-amber-600">
                Eksplorasi Mendalam
              </span>
              <h2 className="text-xl sm:text-3xl font-black text-zinc-950 tracking-tight">
                Jelajahi Berdasarkan Kategori
              </h2>
              <p className="text-xs sm:text-sm text-zinc-500">
                Pilih topik spesifik yang sesuai dengan kebutuhan riset, studi, maupun pengelolaan finansial Anda.
              </p>
            </div>

            {activeCategories.map((category) => {
              const categoryPosts = BLOG_POSTS.filter((p) => p.category === category.slug).slice(0, 3);
              if (categoryPosts.length === 0) return null;

              return (
                <section
                  key={category.slug}
                  className="space-y-4 sm:space-y-6 pt-2"
                  aria-labelledby={`cat-heading-${category.slug}`}
                >
                  {/* Category Section Header */}
                  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-zinc-200 pb-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span
                          style={{
                            color: category.warnaAksen,
                            backgroundColor: category.warnaLatarPill,
                            borderColor: category.warnaBorderPill,
                          }}
                          className="flex h-7 w-7 items-center justify-center rounded-lg border shadow-2xs"
                        >
                          <CategoryIcon iconName={category.ikon} className="h-4 w-4" />
                        </span>
                        <h3
                          id={`cat-heading-${category.slug}`}
                          className="text-lg sm:text-2xl font-black tracking-tight text-zinc-950"
                        >
                          {lang === "en" ? category.nama.en : category.nama.id}
                        </h3>
                      </div>
                      <p className="text-xs sm:text-sm text-zinc-500 line-clamp-1">
                        {lang === "en" ? category.deskripsi.en : category.deskripsi.id}
                      </p>
                    </div>

                    <Link
                      href={`/blog/kategori/${category.slug}`}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-zinc-900 hover:text-amber-600 group self-start sm:self-auto py-1"
                    >
                      <span>{lang === "en" ? "View all" : "Lihat semua"}</span>
                      <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-1 transition-transform" />
                    </Link>
                  </div>

                  {/* Mobile Horizontal Carousel (scroll-snap peeking) / Desktop 3-col Grid */}
                  <div className="sm:hidden -mx-4 px-4 flex gap-3 overflow-x-auto snap-x snap-mandatory pb-3 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
                    {categoryPosts.map((post) => (
                      <div key={post.slug} className="w-[86vw] max-w-[340px] shrink-0 snap-start">
                        <BlogArticleCard post={post} lang={lang} showCategoryLink={false} />
                      </div>
                    ))}
                  </div>

                  <div className="hidden sm:grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {categoryPosts.map((post) => (
                      <BlogArticleCard key={post.slug} post={post} lang={lang} showCategoryLink={false} />
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        )}

        {/* Newsletter & Community Section */}
        <div className="rounded-2xl sm:rounded-3xl border border-zinc-900 bg-zinc-950 text-white p-6 sm:p-12 text-center space-y-3 sm:space-y-4">
          <h2 className="text-xl sm:text-3xl font-black tracking-tight">
            Dapatkan Wawasan AI, Riset Dokumen & Hack Kuliah Terbaru
          </h2>
          <p className="text-xs sm:text-sm text-zinc-400 max-w-lg mx-auto">
            Langganan newsletter mingguan kami. Tanpa spam, hanya analisis mendalam, rilis fitur baru, dan strategi belajar.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-2 max-w-md mx-auto pt-2">
            <input
              type="email"
              placeholder="Masukkan email Anda..."
              className="w-full sm:flex-1 rounded-xl bg-zinc-900 border border-zinc-800 px-4 py-2.5 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:ring-1 focus:ring-amber-400"
            />
            <button
              type="button"
              className="w-full sm:w-auto rounded-xl bg-white text-zinc-950 font-bold px-5 py-2.5 text-xs hover:bg-zinc-200 transition"
            >
              Langganan
            </button>
          </div>
        </div>
      </main>

      {/* Mobile Bottom Navigation (sm:hidden) */}
      <nav
        aria-label="Navigasi Bawah Blog"
        className="sm:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-zinc-200/90 py-1.5 px-4 flex items-center justify-around shadow-lg"
      >
        <button
          type="button"
          onClick={() => {
            setSelectedCategory("all");
            setShowOnlyBookmarks(false);
            setSearchQuery("");
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
          className={`flex flex-col items-center gap-1 min-w-[56px] min-h-[44px] justify-center text-[10px] font-bold ${
            selectedCategory === "all" && !showOnlyBookmarks && !searchQuery
              ? "text-zinc-950"
              : "text-zinc-500 hover:text-zinc-900"
          }`}
        >
          <LayoutGrid className="h-4 w-4" />
          <span>Blog</span>
        </button>

        <button
          type="button"
          onClick={() => setIsCategorySheetOpen(true)}
          className="flex flex-col items-center gap-1 min-w-[56px] min-h-[44px] justify-center text-[10px] font-bold text-zinc-500 hover:text-zinc-900"
        >
          <FolderOpen className="h-4 w-4" />
          <span>{lang === "en" ? "Categories" : "Kategori"}</span>
        </button>

        <button
          type="button"
          onClick={handleFocusSearch}
          className="flex flex-col items-center gap-1 min-w-[56px] min-h-[44px] justify-center text-[10px] font-bold text-zinc-500 hover:text-zinc-900"
        >
          <Search className="h-4 w-4" />
          <span>{lang === "en" ? "Search" : "Cari"}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setShowOnlyBookmarks(true);
            setSelectedCategory("all");
          }}
          className={`flex flex-col items-center gap-1 min-w-[56px] min-h-[44px] justify-center text-[10px] font-bold ${
            showOnlyBookmarks ? "text-amber-600" : "text-zinc-500 hover:text-zinc-900"
          }`}
        >
          <Bookmark className={`h-4 w-4 ${showOnlyBookmarks ? "fill-amber-500 text-amber-600" : ""}`} />
          <span>{lang === "en" ? "Saved" : "Tersimpan"}</span>
        </button>
      </nav>

      {/* Mobile Category Bottom Sheet */}
      {isCategorySheetOpen && (
        <div className="fixed inset-0 z-50 flex flex-col justify-end bg-black/50 backdrop-blur-xs sm:hidden">
          <div
            className="fixed inset-0"
            onClick={() => setIsCategorySheetOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 w-full max-h-[85vh] overflow-y-auto rounded-t-3xl bg-white p-5 space-y-4 shadow-2xl animate-in slide-in-from-bottom duration-200">
            <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
              <div className="space-y-0.5">
                <h3 className="font-extrabold text-base text-zinc-950">
                  {lang === "en" ? "Select Category" : "Pilih Kategori"}
                </h3>
                <p className="text-xs text-zinc-500">
                  {lang === "en" ? "Explore all specialized topic rooms" : "Jelajahi seluruh ruang topik artikel"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsCategorySheetOpen(false)}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-zinc-100 text-zinc-600 hover:bg-zinc-200"
                aria-label="Tutup"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-2.5 py-1">
              {activeCategories.map((cat) => {
                const count = BLOG_POSTS.filter((p) => p.category === cat.slug).length;
                return (
                  <Link
                    key={cat.slug}
                    href={`/blog/kategori/${cat.slug}`}
                    onClick={() => setIsCategorySheetOpen(false)}
                    className="flex items-center justify-between p-3.5 rounded-2xl border border-zinc-200/90 bg-white hover:bg-zinc-50 active:scale-[0.99] transition"
                  >
                    <div className="flex items-center gap-3">
                      <span
                        style={{
                          color: cat.warnaAksen,
                          backgroundColor: cat.warnaLatarPill,
                          borderColor: cat.warnaBorderPill,
                        }}
                        className="flex h-10 w-10 items-center justify-center rounded-xl border shrink-0"
                      >
                        <CategoryIcon iconName={cat.ikon} className="h-5 w-5" />
                      </span>
                      <div>
                        <p className="font-extrabold text-sm text-zinc-950">
                          {lang === "en" ? cat.nama.en : cat.nama.id}
                        </p>
                        <p className="text-[11px] text-zinc-500 line-clamp-1">
                          {lang === "en" ? cat.deskripsi.en : cat.deskripsi.id}
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-bold text-zinc-400 shrink-0 pl-2">
                      {count} artikel
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ASCII Logo Showcase & Global Footer */}
      <AsciiLogoShowcase />
      <Footer />
    </div>
  );
}
