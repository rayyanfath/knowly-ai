"use client";

import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Clock,
  Eye,
  Search,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { AsciiLogoShowcase } from "@/components/ascii-logo-showcase";
import { Footer } from "@/components/footer";
import { LanguageSwitcher } from "@/components/language-switcher";
import { useLanguage } from "@/hooks/use-language";
import { BLOG_POSTS, type BlogPost } from "@/lib/blog-data";

export default function BlogListingPage() {
  const { lang } = useLanguage();
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");

  const filteredPosts = BLOG_POSTS.filter((post) => {
    const matchesCat = selectedCategory === "all" || post.category === selectedCategory;
    const title = lang === "en" ? post.titleEn : post.titleId;
    const excerpt = lang === "en" ? post.excerptEn : post.excerptId;
    const matchesSearch =
      title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      excerpt.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCat && matchesSearch;
  });

  const featured = BLOG_POSTS[0]!;

  return (
    <div className="min-h-screen bg-[#fafbfc] text-zinc-900 select-text selection:bg-amber-500 selection:text-white">
      {/* Top Header */}
      <header className="sticky top-0 z-40 flex h-16 w-full items-center justify-between border-b border-[#eaecf0] bg-white/95 px-6 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="flex items-center gap-2.5 transition-opacity hover:opacity-85"
            title="Kembali ke Beranda"
          >
            <Image
              src="/knowly-emblem-transparent.png"
              alt="Knowly AI Emblem"
              width={32}
              height={32}
              className="h-8 w-8 object-contain drop-shadow"
            />
            <span className="font-extrabold text-base tracking-tight text-zinc-950">
              Knowly AI <span className="text-xs font-semibold text-amber-600 font-mono">Blog & Magazine</span>
            </span>
          </Link>
        </div>

        <div className="flex items-center gap-3">
          <LanguageSwitcher />
          <Link
            href="/"
            className="flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3.5 py-1.5 text-xs font-bold text-zinc-700 shadow-2xs hover:bg-zinc-50 hover:text-black transition"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{lang === "en" ? "Home" : "Beranda"}</span>
          </Link>
        </div>
      </header>

      {/* Hero Featured Article */}
      <section className="relative overflow-hidden border-b border-[#eaecf0] bg-linear-to-b from-white via-zinc-50/50 to-white py-8 sm:py-14 px-4 sm:px-12">
        <div className="mx-auto max-w-5xl space-y-6 sm:space-y-8">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4">
            <h1 className="text-2xl sm:text-4xl md:text-5xl font-black tracking-tight text-zinc-950 max-w-3xl leading-[1.18]">
              {lang === "en" ? featured.titleEn : featured.titleId}
            </h1>
            <span className="self-start sm:self-auto rounded-full bg-zinc-950 text-white text-xs font-bold px-3 py-1 shadow-xs shrink-0">
              {featured.badge}
            </span>
          </div>

          <p className="text-xs sm:text-base text-zinc-600 max-w-3xl leading-relaxed">
            {lang === "en" ? featured.excerptEn : featured.excerptId}
          </p>

          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pt-2 border-t border-zinc-200/80">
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
                {featured.views} pembaca
              </span>
            </div>

            <Link
              href={`/blog/${featured.slug}`}
              className="flex items-center justify-center gap-2 w-full sm:w-auto rounded-xl bg-black px-5 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-zinc-800 transition active:scale-95"
            >
              <span>{lang === "en" ? "Read Full Article" : "Baca Selengkapnya"}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </section>

      {/* Main Content & Categories */}
      <main className="mx-auto max-w-5xl py-8 sm:py-14 px-4 sm:px-12 space-y-8 sm:space-y-10">
        {/* Search & Filter Bar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 sm:gap-4 border-b border-zinc-200 pb-4 sm:pb-6">
          {/* Category Chips - Horizontal scrollable without slop emojis */}
          <div className="flex items-center gap-1.5 sm:gap-2 w-full sm:w-auto overflow-x-auto pb-1.5 sm:pb-0 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden shrink-0">
            <button
              type="button"
              onClick={() => setSelectedCategory("all")}
              className={`rounded-full px-3.5 sm:px-4 py-1.5 text-xs font-bold transition-all shrink-0 ${
                selectedCategory === "all"
                  ? "bg-zinc-950 text-white shadow-xs"
                  : "bg-white text-zinc-600 border border-zinc-200 hover:bg-zinc-50 hover:text-black"
              }`}
            >
              {lang === "en" ? "All Topics" : "Semua Topik"}
            </button>

            <button
              type="button"
              onClick={() => setSelectedCategory("ai")}
              className={`rounded-full px-3.5 sm:px-4 py-1.5 text-xs font-bold transition-all shrink-0 ${
                selectedCategory === "ai"
                  ? "bg-zinc-950 text-white shadow-xs"
                  : "bg-white text-zinc-600 border border-zinc-200 hover:bg-zinc-50 hover:text-black"
              }`}
            >
              <span>{lang === "en" ? "AI & Research" : "AI & Riset"}</span>
            </button>

            <button
              type="button"
              onClick={() => setSelectedCategory("student")}
              className={`rounded-full px-3.5 sm:px-4 py-1.5 text-xs font-bold transition-all shrink-0 ${
                selectedCategory === "student"
                  ? "bg-zinc-950 text-white shadow-xs"
                  : "bg-white text-zinc-600 border border-zinc-200 hover:bg-zinc-50 hover:text-black"
              }`}
            >
              <span>{lang === "en" ? "Student Hacks" : "Mahasiswa & Kuliah"}</span>
            </button>

            <button
              type="button"
              onClick={() => setSelectedCategory("global")}
              className={`rounded-full px-3.5 sm:px-4 py-1.5 text-xs font-bold transition-all shrink-0 ${
                selectedCategory === "global"
                  ? "bg-zinc-950 text-white shadow-xs"
                  : "bg-white text-zinc-600 border border-zinc-200 hover:bg-zinc-50 hover:text-black"
              }`}
            >
              <span>{lang === "en" ? "Global Issues" : "Isu Global & Etika"}</span>
            </button>

            <button
              type="button"
              onClick={() => setSelectedCategory("tech")}
              className={`rounded-full px-3.5 sm:px-4 py-1.5 text-xs font-bold transition-all shrink-0 ${
                selectedCategory === "tech"
                  ? "bg-zinc-950 text-white shadow-xs"
                  : "bg-white text-zinc-600 border border-zinc-200 hover:bg-zinc-50 hover:text-black"
              }`}
            >
              <span>{lang === "en" ? "Future Tech" : "Teknologi Masa Depan"}</span>
            </button>
          </div>

          {/* Search Box */}
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
            <input
              type="search"
              placeholder={lang === "en" ? "Search articles..." : "Cari artikel..."}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-full border border-zinc-200 bg-white pl-9 pr-4 py-1.5 text-xs text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-1 focus:ring-black"
            />
          </div>
        </div>

        {/* Articles Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          {filteredPosts.map((post) => (
            <article
              key={post.slug}
              className="group flex flex-col justify-between rounded-2xl sm:rounded-3xl border border-zinc-200/90 bg-white p-4 sm:p-6 shadow-xs hover:shadow-md hover:border-zinc-300 transition-all"
            >
              <div className="space-y-2.5 sm:space-y-3">
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-amber-50 text-amber-800 text-[10px] font-bold px-2.5 py-0.5 border border-amber-200/60">
                    {lang === "en" ? post.categoryLabelEn : post.categoryLabelId}
                  </span>
                  <span className="text-[11px] font-semibold text-zinc-400">{post.readTime}</span>
                </div>

                <Link href={`/blog/${post.slug}`}>
                  <h3 className="text-sm sm:text-base font-extrabold text-zinc-950 group-hover:text-amber-600 transition-colors line-clamp-2 leading-snug">
                    {lang === "en" ? post.titleEn : post.titleId}
                  </h3>
                </Link>

                <p className="text-xs text-zinc-500 line-clamp-3 leading-relaxed">
                  {lang === "en" ? post.excerptEn : post.excerptId}
                </p>
              </div>

              <div className="pt-4 mt-3 border-t border-zinc-100 flex items-center justify-between text-xs">
                <div>
                  <p className="font-bold text-zinc-900">{post.author}</p>
                  <p className="text-[10px] text-zinc-400">{post.date}</p>
                </div>
                <Link
                  href={`/blog/${post.slug}`}
                  className="flex items-center gap-1 font-bold text-zinc-900 group-hover:text-black group-hover:translate-x-0.5 transition-transform"
                >
                  <span>Baca</span>
                  <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            </article>
          ))}
        </div>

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

      {/* ASCII Logo Showcase & Global Footer */}
      <AsciiLogoShowcase />
      <Footer />
    </div>
  );
}
