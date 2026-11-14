"use client";

import Link from "next/link";
import Image from "next/image";
import { useLanguage } from "@/hooks/use-language";

export function Footer() {
  const { t } = useLanguage();

  return (
    <footer
      aria-label="Footer Informasi Situs"
      className="w-full shrink-0 border-t border-[#eaecf0] bg-white text-zinc-900 select-text overflow-x-hidden selection:bg-blue-600 selection:text-white"
    >
      <div className="mx-auto w-full max-w-[1400px] px-6 sm:px-10 lg:px-16 py-12 sm:py-16">
        <div className="flex flex-col lg:flex-row items-start justify-between gap-10 lg:gap-14 xl:gap-20">
          {/* Kolom 1: Brand Logo & Deskripsi */}
          <div className="w-full lg:max-w-[340px] xl:max-w-[380px] shrink-0 space-y-3.5">
            <Link
              href="/"
              title="Knowly AI"
              className="inline-flex items-center gap-2.5 group transition-opacity hover:opacity-80"
            >
              <Image
                src="/knowly-emblem-transparent.png"
                alt="Knowly AI Emblem"
                width={32}
                height={32}
                className="h-7 w-auto object-contain drop-shadow-2xs"
              />
              <span className="text-base sm:text-lg font-bold tracking-tight text-zinc-950">
                Knowly AI
              </span>
            </Link>
            <p className="text-xs sm:text-sm text-zinc-600 leading-relaxed font-normal">
              {t("footer.brand_desc")}
            </p>
          </div>

          {/* Area 3 Kolom Kanan: Posisi LEGAL tepat di tengah antara NAVIGATION dan HEAD OFFICE dengan jarak simetris */}
          <div className="flex flex-col sm:flex-row items-start justify-between w-full lg:flex-1 gap-8 sm:gap-6 lg:gap-0 lg:max-w-[780px] xl:max-w-[840px]">
            {/* Kolom 2: NAVIGATION */}
            <div className="space-y-4 shrink-0">
              <h4 className="text-xs font-bold tracking-wider uppercase text-zinc-950">
                {t("footer.navigation")}
              </h4>
              <nav aria-label="Navigasi Utama Footer">
                <ul className="flex flex-col gap-2.5 text-xs sm:text-sm text-zinc-600">
                  <li>
                    <Link
                      href="/"
                      className="hover:text-zinc-950 transition-colors underline-offset-4 hover:underline"
                    >
                      {t("footer.home")}
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/#documents-section"
                      className="hover:text-zinc-950 transition-colors underline-offset-4 hover:underline"
                    >
                      {t("footer.documents")}
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/#workspace-section"
                      className="hover:text-zinc-950 transition-colors underline-offset-4 hover:underline"
                    >
                      {t("footer.workspace")}
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/subscriptions"
                      className="hover:text-zinc-950 transition-colors underline-offset-4 hover:underline"
                    >
                      {t("footer.subscriptions")}
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/extension"
                      className="hover:text-zinc-950 transition-colors underline-offset-4 hover:underline flex items-center gap-1.5"
                    >
                      <span>Chrome Extension</span>
                      <span className="text-[9px] font-bold bg-amber-100 text-amber-800 px-1.5 py-0.2 rounded-full">New</span>
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/blog"
                      className="hover:text-zinc-950 transition-colors underline-offset-4 hover:underline flex items-center gap-1.5"
                    >
                      <span>Blog & Wawasan AI</span>
                      <span className="text-[9px] font-bold bg-purple-100 text-purple-800 px-1.5 py-0.2 rounded-full">Hits</span>
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/"
                      className="hover:text-zinc-950 transition-colors underline-offset-4 hover:underline"
                    >
                      {t("footer.models")}
                    </Link>
                  </li>
                </ul>
              </nav>
            </div>

            {/* Kolom 3: LEGAL & COMPLIANCE - Terposisi persis di tengah */}
            <div className="space-y-4 shrink-0">
              <h4 className="text-xs font-bold tracking-wider uppercase text-zinc-950">
                {t("footer.legal")}
              </h4>
              <ul className="flex flex-col gap-2.5 text-xs sm:text-sm text-zinc-600">
                <li>
                  <Link
                    href="/terms"
                    className="hover:text-zinc-950 transition-colors underline-offset-4 hover:underline"
                  >
                    {t("footer.terms")}
                  </Link>
                </li>
                <li>
                  <Link
                    href="/privacy"
                    className="hover:text-zinc-950 transition-colors underline-offset-4 hover:underline"
                  >
                    {t("footer.privacy")}
                  </Link>
                </li>
                <li>
                  <Link
                    href="/security"
                    className="hover:text-zinc-950 transition-colors underline-offset-4 hover:underline"
                  >
                    {t("footer.security")}
                  </Link>
                </li>
              </ul>
            </div>

            {/* Kolom 4: HEAD OFFICE & CONTACT */}
            <div className="space-y-4 shrink-0 max-w-[270px]">
              <h4 className="text-xs font-bold tracking-wider uppercase text-zinc-950">
                {t("footer.head_office")}
              </h4>
              <div className="flex flex-col gap-2 text-xs sm:text-sm text-zinc-600">
                <p className="font-medium text-zinc-900">PT. Knowly Intelligent Solutions</p>
                <p className="leading-relaxed">
                  Jl. Boulevard Raya, Kelapa Gading Subdistrict, North Jakarta, Indonesia.
                </p>
                <p>
                  Email:{" "}
                  <a
                    href="mailto:business@knowlyai.my.id"
                    className="text-zinc-700 hover:text-zinc-950 underline-offset-2 hover:underline transition-colors"
                  >
                    business@knowlyai.my.id
                  </a>
                </p>
                <p>
                  Instagram:{" "}
                  <a
                    href="https://instagram.com/knowlyai"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-zinc-700 hover:text-zinc-950 underline-offset-2 hover:underline transition-colors"
                  >
                    @knowlyai
                  </a>
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Garis Pembatas & Hak Cipta Bawah */}
        <div className="mt-12 sm:mt-16 pt-6 sm:pt-8 border-t border-[#eaecf0] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-zinc-500">
          <p>{t("footer.copyright")}</p>
          <div className="flex items-center gap-2.5 text-xs text-zinc-500">
            <Link
              href="/terms"
              className="hover:text-zinc-950 transition-colors underline-offset-2 hover:underline"
            >
              Terms
            </Link>
            <span className="text-zinc-300">·</span>
            <Link
              href="/privacy"
              className="hover:text-zinc-950 transition-colors underline-offset-2 hover:underline"
            >
              Privacy
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
