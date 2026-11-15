"use client";

import {
  Eye,
  EyeOff,
  Loader2,
} from "lucide-react";
import Link from "next/link";
import Script from "next/script";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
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

function GoogleIcon() {
  return (
    <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
      />
    </svg>
  );
}

function GitHubIcon() {
  return (
    <svg className="h-4 w-4 shrink-0 fill-current text-black" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
      />
    </svg>
  );
}

/** Cloudflare Turnstile invisible/managed widget */
function useTurnstile() {
  const containerRef = useRef<HTMLDivElement>(null);
  const widgetIdRef = useRef<string | null>(null);
  const tokenRef = useRef<string | null>(null);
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
          if (!tokenRef.current) {
            const dummy = "XXXX.DUMMY.TOKEN.XXXX";
            tokenRef.current = dummy;
            setToken(dummy);
            setReady(true);
          }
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
          tokenRef.current = tok;
          setToken(tok);
          setReady(true);
        },
        "expired-callback": () => {
          tokenRef.current = null;
          setToken(null);
          setReady(false);
        },
        "error-callback": () => {
          if (typeof window !== "undefined") {
            const host = window.location.hostname;
            if (host === "localhost" || host === "127.0.0.1") {
              const dummy = "XXXX.DUMMY.TOKEN.XXXX";
              tokenRef.current = dummy;
              setToken(dummy);
              setReady(true);
              return;
            }
          }
          tokenRef.current = null;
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
    tokenRef.current = null;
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

  const getToken = useCallback(() => tokenRef.current || token, [token]);

  return { containerRef, renderWidget, reset, getToken, token, ready, enabled: true };
}

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isLogin = mode === "login";

  // Real OAuth States (GitHub & Google)
  const [oauthLoading, setOauthLoading] = useState<"github" | "google" | null>(null);

  // Cloudflare Turnstile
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
    if (turnstileLoaded && turnstile.enabled) {
      turnstile.renderWidget();
    }
  }, [turnstileLoaded, turnstile.enabled, turnstile.renderWidget]);

  const isCloudflarePending = turnstile.enabled && (!turnstile.ready || !turnstile.token);
  const isSubmitDisabled = busy || !email.trim() || !password || isCloudflarePending;

  async function handleGoogleLogin() {
    setOauthLoading("google");
    setError(null);
    try {
      const redirectUri = `${window.location.origin}/auth/callback/google`;
      const url = await api.getGoogleAuthUrl(redirectUri);
      window.location.href = url;
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Gagal mengarahkan ke Google OAuth. Pastikan GOOGLE_CLIENT_ID sudah dikonfigurasi di backend."
      );
      setOauthLoading(null);
    }
  }

  async function handleGithubLogin() {
    setOauthLoading("github");
    setError(null);
    try {
      const redirectUri = `${window.location.origin}/auth/callback/github`;
      const url = await api.getGithubAuthUrl(redirectUri);
      window.location.href = url;
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Gagal mengarahkan ke GitHub OAuth. Pastikan GITHUB_CLIENT_ID sudah dikonfigurasi di backend."
      );
      setOauthLoading(null);
    }
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();

    if (isCloudflarePending) {
      setError("Mohon tunggu hingga verifikasi keamanan Cloudflare selesai.");
      return;
    }

    setBusy(true);
    setError(null);
    try {
      const cfToken = turnstile.enabled ? turnstile.getToken() : undefined;
      if (!isLogin) await api.register(email, password, cfToken ?? undefined);
      await api.login(email, password, cfToken ?? undefined);
      router.replace("/");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Terjadi kesalahan. Coba lagi.");
      setBusy(false);
      turnstile.reset();
    }
  }

  return (
    <div className="relative min-h-screen w-full bg-[#eef0f3] flex flex-col justify-between overflow-x-hidden selection:bg-zinc-800 selection:text-white">
      {/* Cloudflare Turnstile Script */}
      {turnstile.enabled && (
        <Script
          src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
          strategy="afterInteractive"
          onLoad={() => setTurnstileLoaded(true)}
        />
      )}

      {/* Background Subtle Elegant Architectural Lines */}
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

      {/* Top-Left Brand Logo (outside card, like Claude) */}
      <header className="relative z-10 w-full max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-14 xl:px-16 pt-6 sm:pt-8 flex items-center justify-start">
        <Link href="/" className="inline-flex items-center group focus:outline-none" title="Knowly AI">
          <img
            src="/knowly-ascii-black-transparent.png"
            alt="Knowly AI"
            className="h-8 sm:h-9 md:h-10 w-auto object-contain transition-transform group-hover:scale-[1.02]"
          />
        </Link>
      </header>

      {/* Main Centered Floating Card Area */}
      <main className="relative z-10 flex-1 flex items-center justify-center p-3 sm:p-6 lg:p-10 xl:p-14">
        <div className="relative w-full max-w-[1180px] bg-white rounded-3xl sm:rounded-[2.5rem] shadow-[0_20px_60px_-15px_rgba(0,0,0,0.12)] overflow-hidden flex flex-col lg:flex-row border border-zinc-200/80">
          {/* 1. Left Column: Form */}
          <div className="w-full lg:w-[48%] xl:w-[46%] p-5 sm:p-8 lg:p-12 xl:p-14 flex flex-col justify-between bg-white">
            {/* Form Content */}
            <div className="my-4 sm:my-6 max-w-md w-full mx-auto lg:mx-0">
              <div>
                <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-zinc-950">
                  {isLogin ? "Journey Begins" : "Create Account"}
                </h1>
                <p className="mt-1 text-xs sm:text-sm text-zinc-500">
                  {isLogin
                    ? "Log In with Open account"
                    : "Sign up to start exploring with Knowly AI"}
                </p>
              </div>

              {/* Social OAuth Buttons (GitHub & Google) */}
              <div className="mt-5 sm:mt-6 grid grid-cols-2 gap-2.5 sm:gap-3">
                <button
                  type="button"
                  title="Masuk via GitHub"
                  disabled={oauthLoading !== null || busy}
                  onClick={handleGithubLogin}
                  className="flex h-10 sm:h-11 items-center justify-center rounded-xl border border-[#64d2ff] bg-white hover:bg-sky-50/60 hover:border-sky-400 transition-all shadow-2xs active:scale-95 cursor-pointer disabled:opacity-50"
                >
                  {oauthLoading === "github" ? (
                    <Loader2 className="h-4 w-4 animate-spin text-zinc-900" />
                  ) : (
                    <GitHubIcon />
                  )}
                </button>
                <button
                  type="button"
                  title="Masuk via Google"
                  disabled={oauthLoading !== null || busy}
                  onClick={handleGoogleLogin}
                  className="flex h-10 sm:h-11 items-center justify-center rounded-xl border border-[#64d2ff] bg-white hover:bg-sky-50/60 hover:border-sky-400 transition-all shadow-2xs active:scale-95 cursor-pointer disabled:opacity-50"
                >
                  {oauthLoading === "google" ? (
                    <Loader2 className="h-4 w-4 animate-spin text-zinc-900" />
                  ) : (
                    <GoogleIcon />
                  )}
                </button>
              </div>

            {/* "or" Divider */}
            <div className="relative my-5 sm:my-6 flex items-center justify-center">
              <div className="w-full border-t border-zinc-200" />
              <span className="absolute bg-white px-3 text-xs text-zinc-400 font-medium">
                or
              </span>
            </div>

            {/* Input Fields with Light Sky Borders */}
            <form onSubmit={submit} className="space-y-4" noValidate>
              <div className="space-y-1">
                <label
                  htmlFor="auth-email"
                  className="text-xs font-medium text-zinc-500 block"
                >
                  Username
                </label>
                <input
                  id="auth-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="eli_trekker"
                  className="w-full rounded-xl border border-[#64d2ff] bg-white px-3.5 py-2.5 sm:px-4 sm:py-3 text-xs sm:text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-1 focus:ring-black focus:border-black transition shadow-2xs"
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="auth-password"
                  className="text-xs font-medium text-zinc-500 block"
                >
                  Password
                </label>
                <div className="relative flex items-center">
                  <input
                    id="auth-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete={isLogin ? "current-password" : "new-password"}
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
                    aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"}
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 text-zinc-400 hover:text-zinc-800 transition cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {!isLogin && (
                  <p className="text-[11px] text-zinc-400 mt-1">Minimal 8 karakter.</p>
                )}
              </div>

              {/* Remember me & Forgot Password */}
              <div className="flex items-center justify-between text-xs pt-1">
                <label className="flex items-center gap-2 cursor-pointer select-none text-zinc-600">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="h-3.5 w-3.5 rounded border-zinc-300 text-black focus:ring-black accent-black cursor-pointer"
                  />
                  <span className="text-[11px] sm:text-xs text-zinc-600">Remember me</span>
                </label>

                <Link
                  href="/forgot-password"
                  className="text-[11px] sm:text-xs text-zinc-600 hover:text-black transition cursor-pointer"
                >
                  Forgot Password?
                </Link>
              </div>

              {/* Cloudflare Turnstile Widget */}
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

              {/* Full Width Submit Button */}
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
                      ? "Memproses…"
                      : isCloudflarePending
                      ? "Menunggu Verifikasi Keamanan…"
                      : isLogin
                      ? "Log In"
                      : "Sign Up"}
                  </span>
                </button>
              </div>
            </form>
          </div>

          <footer className="text-center lg:text-left text-xs text-zinc-500 pt-4 border-t border-zinc-100">
            {isLogin ? "Belum punya akun? " : "Sudah punya akun? "}
            <Link
              href={isLogin ? "/register" : "/login"}
              className="font-bold text-black underline underline-offset-4 hover:text-zinc-700"
            >
              {isLogin ? "Daftar Sekarang" : "Masuk"}
            </Link>
          </footer>
        </div>

        {/* 2. Right Column: Clean Media Video (No text overlay) */}
        <div className="hidden lg:flex flex-1 p-3.5 sm:p-5 lg:p-6 justify-center items-center">
          <div className="relative h-full min-h-[580px] max-h-[820px] w-full rounded-[2rem] sm:rounded-[2.5rem] overflow-hidden shadow-xl border border-zinc-200/50 bg-black">
            {/* Loop Video: 3 (2).mp4 / video-3-2.mp4 */}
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

    {/* 3. ASCII Logo + Footer Section di Login & Register Page */}
    <div className="relative z-10 w-full">
      <AsciiLogoShowcase />
      <Footer />
    </div>
  </div>
  );
}
