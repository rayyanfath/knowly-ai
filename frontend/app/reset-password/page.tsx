"use client";

import { Suspense, useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import Script from "next/script";
import { useSearchParams, useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, Eye, EyeOff, Loader2 } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import { Footer } from "@/components/footer";
import { AsciiLogoShowcase } from "@/components/ascii-logo-showcase";

function getTurnstileSiteKey(): string {
  if (typeof window !== "undefined") {
    const host = window.location.hostname;
    if (
      host === "localhost" ||
      host === "127.0.0.1" ||
      host.endsWith(".local") ||
      host.startsWith("192.168.") ||
      host.startsWith("10.")
    ) {
      return "1x00000000000000000000AA";
    }
  }
  return process.env.NEXT_PUBLIC_CF_TURNSTILE_SITE_KEY || "1x00000000000000000000AA";
}

function useTurnstile() {
  const containerRef = useRef<HTMLDivElement>(null);
  const widgetIdRef = useRef<string | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const hasRenderedRef = useRef(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const host = window.location.hostname;
      if (
        host === "localhost" ||
        host === "127.0.0.1" ||
        host.endsWith(".local") ||
        host.startsWith("192.168.") ||
        host.startsWith("10.")
      ) {
        const timer = setTimeout(() => {
          setToken((prev) => {
            if (!prev) {
              setReady(true);
              return "XXXX.DUMMY.TOKEN.XXXX";
            }
            return prev;
          });
        }, 1000);
        return () => clearTimeout(timer);
      }
    }
  }, []);

  const renderWidget = useCallback(() => {
    const siteKey = getTurnstileSiteKey();
    if (!containerRef.current || !siteKey || hasRenderedRef.current) return;
    const w = window as unknown as {
      turnstile?: {
        render: (el: HTMLElement, opts: Record<string, unknown>) => string;
        reset: (id: string) => void;
        remove: (id: string) => void;
      };
    };
    if (!w.turnstile) return;

    try {
      hasRenderedRef.current = true;
      widgetIdRef.current = w.turnstile.render(containerRef.current, {
        sitekey: siteKey,
        callback: (tok: string) => {
          setToken(tok);
          setReady(true);
        },
        "expired-callback": () => {
          setToken(null);
          setReady(false);
        },
        "error-callback": () => {
          if (typeof window !== "undefined") {
            const host = window.location.hostname;
            if (host === "localhost" || host === "127.0.0.1") {
              const dummy = "XXXX.DUMMY.TOKEN.XXXX";
              setToken(dummy);
              setReady(true);
              return;
            }
          }
          setToken(null);
          setReady(false);
        },
        theme: "light",
        size: "normal",
      });
    } catch {
      hasRenderedRef.current = false;
    }
  }, []);

  const reset = useCallback(() => {
    setToken(null);
    setReady(false);
    const w = window as unknown as { turnstile?: { reset: (id: string) => void } };
    if (w.turnstile && widgetIdRef.current) {
      try {
        w.turnstile.reset(widgetIdRef.current);
      } catch {
        // ignore
      }
    }
  }, []);

  const getToken = useCallback(() => token, [token]);

  return { containerRef, renderWidget, reset, getToken, token, ready, enabled: true };
}

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const turnstile = useTurnstile();
  const [turnstileLoaded, setTurnstileLoaded] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined" && (window as unknown as { turnstile?: unknown }).turnstile) {
      setTurnstileLoaded(true);
      return;
    }
    const interval = setInterval(() => {
      if (typeof window !== "undefined" && (window as unknown as { turnstile?: unknown }).turnstile) {
        setTurnstileLoaded(true);
        clearInterval(interval);
      }
    }, 200);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (turnstileLoaded && turnstile.enabled && token) {
      turnstile.renderWidget();
    }
  }, [turnstileLoaded, turnstile.enabled, turnstile.renderWidget, token]);

  const isCloudflarePending = turnstile.enabled && (!turnstile.ready || !turnstile.token);
  const isSubmitDisabled =
    busy ||
    !password ||
    !confirmPassword ||
    password !== confirmPassword ||
    password.length < 8 ||
    isCloudflarePending;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (!token) {
      setError("Token reset tidak ditemukan dalam tautan.");
      return;
    }

    if (password.length < 8) {
      setError("Kata sandi minimal harus 8 karakter.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Konfirmasi kata sandi tidak cocok.");
      return;
    }

    if (isCloudflarePending) {
      setError("Mohon tunggu hingga verifikasi keamanan Cloudflare selesai.");
      return;
    }

    setBusy(true);
    setError(null);

    try {
      const cfToken = turnstile.getToken();
      await api.resetPassword(token, password, cfToken ?? undefined);
      setSuccess(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Gagal mereset kata sandi. Coba lagi.");
    } finally {
      setBusy(false);
      turnstile.reset();
    }
  }

  if (!token) {
    return (
      <div className="my-6 max-w-md w-full mx-auto lg:mx-0 space-y-4">
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-amber-900 space-y-3">
          <div className="flex items-center gap-2 font-semibold text-sm text-amber-800">
            <AlertCircle className="h-5 w-5 text-amber-600 shrink-0" />
            <span>Tautan Tidak Valid</span>
          </div>
          <p className="text-xs leading-relaxed text-amber-700">
            Tautan reset kata sandi tidak menyertakan token yang valid atau sudah kedaluwarsa. Silakan minta tautan baru.
          </p>
          <div className="pt-2">
            <Link
              href="/forgot-password"
              className="inline-flex items-center rounded-xl bg-black px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-zinc-800 transition"
            >
              Minta Tautan Baru
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (success) {
    return (
      <div className="my-6 max-w-md w-full mx-auto lg:mx-0 space-y-4">
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-emerald-900 space-y-3">
          <div className="flex items-center gap-2 font-semibold text-sm text-emerald-800">
            <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
            <span>Kata Sandi Berhasil Diperbarui</span>
          </div>
          <p className="text-xs leading-relaxed text-emerald-700">
            Kata sandi akun Anda telah berhasil diubah. Silakan masuk dengan kata sandi baru Anda.
          </p>
          <div className="pt-3">
            <Link
              href="/login"
              className="inline-flex items-center justify-center w-full rounded-xl bg-black px-4 py-3 text-xs sm:text-sm font-bold text-white shadow-sm hover:bg-zinc-800 transition"
            >
              Masuk Sekarang
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="my-4 sm:my-6 max-w-md w-full mx-auto lg:mx-0">
      <div>
        <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-zinc-950">
          Buat Sandi Baru
        </h1>
        <p className="mt-2 text-xs sm:text-sm text-zinc-500 leading-relaxed">
          Masukkan kata sandi baru untuk akun Anda (minimal 8 karakter).
        </p>
      </div>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
        <div className="space-y-1">
          <label
            htmlFor="reset-password-input"
            className="text-xs font-medium text-zinc-500 block"
          >
            Kata Sandi Baru
          </label>
          <div className="relative flex items-center">
            <input
              id="reset-password-input"
              type={showPassword ? "text" : "password"}
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border border-[#64d2ff] bg-white pl-3.5 pr-10 py-2.5 sm:pl-4 sm:pr-11 sm:py-3 text-xs sm:text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-1 focus:ring-black focus:border-black transition shadow-2xs tracking-widest"
            />
            <button
              type="button"
              tabIndex={-1}
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute right-3 text-zinc-400 hover:text-zinc-800 transition cursor-pointer"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <div className="space-y-1">
          <label
            htmlFor="reset-password-confirm"
            className="text-xs font-medium text-zinc-500 block"
          >
            Konfirmasi Kata Sandi Baru
          </label>
          <div className="relative flex items-center">
            <input
              id="reset-password-confirm"
              type={showPassword ? "text" : "password"}
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border border-[#64d2ff] bg-white pl-3.5 pr-10 py-2.5 sm:pl-4 sm:pr-11 sm:py-3 text-xs sm:text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-1 focus:ring-black focus:border-black transition shadow-2xs tracking-widest"
            />
          </div>
        </div>

        {/* Cloudflare Turnstile */}
        {turnstile.enabled && (
          <div className="flex justify-center items-center pt-2 min-h-[68px]">
            <div ref={turnstile.containerRef} />
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700 animate-in fade-in"
          >
            {error}
          </div>
        )}

        <div className="pt-2">
          <button
            type="submit"
            disabled={isSubmitDisabled}
            aria-disabled={isSubmitDisabled}
            className={`w-full rounded-xl py-3 sm:py-3.5 text-xs sm:text-sm font-bold transition-all flex items-center justify-center gap-2 select-none ${
              isSubmitDisabled
                ? "bg-zinc-300 text-zinc-500 shadow-none cursor-not-allowed opacity-60 pointer-events-none"
                : "bg-black text-white shadow-md hover:bg-zinc-800 active:scale-[0.99] cursor-pointer"
            }`}
          >
            {busy && <Loader2 className="h-4 w-4 animate-spin text-white" />}
            <span>
              {busy
                ? "Memperbarui Sandi…"
                : isCloudflarePending
                ? "Menunggu Verifikasi Keamanan…"
                : "Perbarui Kata Sandi"}
            </span>
          </button>
        </div>
      </form>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="relative min-h-screen w-full bg-[#eef0f3] flex flex-col justify-between overflow-x-hidden selection:bg-zinc-800 selection:text-white">
      {/* Cloudflare Turnstile Script */}
      <Script
        src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
        strategy="afterInteractive"
      />

      {/* Background Architectural Lines */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden opacity-60">
        <svg
          className="w-full h-full"
          xmlns="http://www.w3.org/2000/svg"
          preserveAspectRatio="none"
          viewBox="0 0 1440 900"
          aria-hidden="true"
        >
          <path
            d="M-100,180 C300,40 650,320 1000,90 C1300,-110 1550,180 1650,130"
            fill="none"
            stroke="rgba(100,116,139,0.14)"
            strokeWidth="1.5"
          />
          <path
            d="M-100,380 C380,220 720,530 1100,280 C1400,70 1520,380 1650,330"
            fill="none"
            stroke="rgba(100,116,139,0.11)"
            strokeWidth="1.5"
          />
          <path
            d="M-100,580 C480,420 780,720 1200,480 C1440,270 1560,580 1650,530"
            fill="none"
            stroke="rgba(100,116,139,0.08)"
            strokeWidth="1.5"
          />
          <path
            d="M-100,780 C580,620 880,920 1300,680 C1490,470 1600,780 1650,730"
            fill="none"
            stroke="rgba(100,116,139,0.06)"
            strokeWidth="1.5"
          />
        </svg>
      </div>

      {/* Top-Left Brand Logo */}
      <header className="relative z-10 w-full max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-14 xl:px-16 pt-6 sm:pt-8 flex items-center justify-start">
        <Link href="/" className="inline-flex items-center group focus:outline-none" title="Knowly AI">
          <img
            src="/knowly-ascii-black-transparent.png"
            alt="Knowly AI"
            className="h-8 sm:h-9 md:h-10 w-auto object-contain transition-transform group-hover:scale-[1.02]"
          />
        </Link>
      </header>

      {/* Main Centered Floating Card */}
      <main className="relative z-10 flex-1 flex items-center justify-center p-3 sm:p-6 lg:p-10 xl:p-14">
        <div className="relative w-full max-w-[1180px] bg-white rounded-3xl sm:rounded-[2.5rem] shadow-[0_20px_60px_-15px_rgba(0,0,0,0.12)] overflow-hidden flex flex-col lg:flex-row border border-zinc-200/80">
          <div className="w-full lg:w-[48%] xl:w-[46%] p-5 sm:p-8 lg:p-12 xl:p-14 flex flex-col justify-between bg-white">
            <Suspense
              fallback={
                <div className="flex h-64 items-center justify-center">
                  <Loader2 className="h-6 w-6 animate-spin text-zinc-400" />
                </div>
              }
            >
              <ResetPasswordForm />
            </Suspense>

            <footer className="text-center lg:text-left text-xs text-zinc-500 pt-4 border-t border-zinc-100">
              <Link
                href="/login"
                className="font-bold text-black underline underline-offset-4 hover:text-zinc-700"
              >
                Kembali ke Halaman Masuk
              </Link>
            </footer>
          </div>

          {/* Right Column: Video Loop */}
          <div className="hidden lg:flex flex-1 p-3.5 sm:p-5 lg:p-6 justify-center items-center">
            <div className="relative h-full min-h-[580px] max-h-[820px] w-full rounded-[2rem] sm:rounded-[2.5rem] overflow-hidden shadow-xl border border-zinc-200/50 bg-black">
              <video
                autoPlay
                loop
                muted
                playsInline
                disablePictureInPicture
                disableRemotePlayback
                className="absolute inset-0 h-full w-full object-cover object-center"
              >
                <source src="/3%20(2).mp4" type="video/mp4" />
                <source src="/video-3-2.mp4" type="video/mp4" />
                Browser Anda tidak mendukung video HTML5.
              </video>
            </div>
          </div>
        </div>
      </main>

      {/* ASCII Logo + Footer */}
      <div className="relative z-10 w-full">
        <AsciiLogoShowcase />
        <Footer />
      </div>
    </div>
  );
}
