"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import Script from "next/script";
import { ArrowLeft, CheckCircle2, Loader2, Mail } from "lucide-react";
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

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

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
  const isSubmitDisabled = busy || !email.trim() || isCloudflarePending;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (isCloudflarePending) {
      setError("Mohon tunggu hingga verifikasi keamanan Cloudflare selesai.");
      return;
    }

    setBusy(true);
    setError(null);
    setSuccessMessage(null);

    try {
      const cfToken = turnstile.getToken();
      const res = await api.forgotPassword(email, cfToken ?? undefined);
      setSuccessMessage(res.message);
      setEmail("");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Terjadi kesalahan. Coba lagi.");
    } finally {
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
          {/* Left Column: Form */}
          <div className="w-full lg:w-[48%] xl:w-[46%] p-5 sm:p-8 lg:p-12 xl:p-14 flex flex-col justify-between bg-white">
            <div className="my-4 sm:my-6 max-w-md w-full mx-auto lg:mx-0">
              <div>
                <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-zinc-950">
                  Reset Password
                </h1>
                <p className="mt-2 text-xs sm:text-sm text-zinc-500 leading-relaxed">
                  Masukkan alamat email yang terdaftar pada akun Anda. Kami akan mengirimkan tautan untuk membuat kata sandi baru.
                </p>
              </div>

              {successMessage ? (
                <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50/80 p-5 text-emerald-900 space-y-3">
                  <div className="flex items-center gap-2.5 font-semibold text-sm text-emerald-800">
                    <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
                    <span>Email Terkirim</span>
                  </div>
                  <p className="text-xs leading-relaxed text-emerald-700">
                    {successMessage}
                  </p>
                  <div className="pt-2">
                    <Link
                      href="/login"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800 hover:text-emerald-950 underline underline-offset-4"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      Kembali ke Halaman Masuk
                    </Link>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
                  <div className="space-y-1">
                    <label
                      htmlFor="forgot-email"
                      className="text-xs font-medium text-zinc-500 block"
                    >
                      Alamat Email
                    </label>
                    <div className="relative flex items-center">
                      <input
                        id="forgot-email"
                        type="email"
                        autoComplete="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="nama@email.com"
                        className="w-full rounded-xl border border-[#64d2ff] bg-white pl-3.5 pr-10 py-2.5 sm:pl-4 sm:pr-11 sm:py-3 text-xs sm:text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-1 focus:ring-black focus:border-black transition shadow-2xs"
                      />
                      <Mail className="absolute right-3.5 h-4 w-4 text-zinc-400 pointer-events-none" />
                    </div>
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
                          ? "Mengirim Tautan…"
                          : isCloudflarePending
                          ? "Menunggu Verifikasi Keamanan…"
                          : "Kirim Tautan Reset"}
                      </span>
                    </button>
                  </div>
                </form>
              )}
            </div>

            <footer className="text-center lg:text-left text-xs text-zinc-500 pt-4 border-t border-zinc-100 flex items-center justify-between">
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 font-bold text-black underline underline-offset-4 hover:text-zinc-700"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Kembali ke Masuk
              </Link>
              <Link
                href="/register"
                className="text-zinc-500 hover:text-black transition"
              >
                Belum punya akun?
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
