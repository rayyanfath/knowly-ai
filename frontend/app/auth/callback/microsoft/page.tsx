"use client";

import { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Loader2, AlertCircle } from "lucide-react";
import { api, ApiError } from "@/lib/api";

function MicrosoftCallbackContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const code = searchParams.get("code");
    const errorParam = searchParams.get("error");
    const errorDesc = searchParams.get("error_description");

    if (errorParam) {
      setError(`Microsoft OAuth gagal: ${errorDesc || errorParam}`);
      setLoading(false);
      return;
    }

    if (!code) {
      setError("Kode otorisasi Microsoft tidak ditemukan.");
      setLoading(false);
      return;
    }

    const redirectUri = `${window.location.origin}/auth/callback/microsoft`;

    api
      .microsoftCallback(code, redirectUri)
      .then(() => {
        router.replace("/");
      })
      .catch((err) => {
        setError(
          err instanceof ApiError
            ? err.message
            : "Gagal memproses autentikasi Microsoft. Silakan coba lagi."
        );
        setLoading(false);
      });
  }, [router, searchParams]);

  return (
    <div className="min-h-screen w-full bg-[#eef0f3] flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-3xl bg-white p-8 shadow-xl border border-zinc-200 text-center">
        {loading ? (
          <div className="flex flex-col items-center py-6">
            <Loader2 className="h-10 w-10 text-zinc-900 animate-spin mb-4" />
            <h2 className="text-lg font-bold text-zinc-950">
              Menghubungkan Akun Microsoft...
            </h2>
            <p className="mt-2 text-xs text-zinc-500">
              Mohon tunggu sebentar, kami sedang memverifikasi akun Anda.
            </p>
          </div>
        ) : (
          <div className="flex flex-col items-center py-4">
            <div className="h-12 w-12 rounded-full bg-red-50 text-red-600 flex items-center justify-center mb-4">
              <AlertCircle className="h-6 w-6" />
            </div>
            <h2 className="text-lg font-bold text-zinc-950">Gagal Masuk via Microsoft</h2>
            <p className="mt-2 text-xs text-red-600 bg-red-50 p-3 rounded-xl border border-red-200/60 max-w-xs">
              {error}
            </p>
            <div className="mt-6">
              <Link
                href="/login"
                className="inline-flex rounded-xl bg-black px-6 py-2.5 text-xs font-bold text-white hover:bg-zinc-800 transition"
              >
                Kembali ke Halaman Masuk
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function MicrosoftCallbackPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen w-full bg-[#eef0f3] flex items-center justify-center p-4">
          <Loader2 className="h-8 w-8 text-zinc-900 animate-spin" />
        </div>
      }
    >
      <MicrosoftCallbackContent />
    </Suspense>
  );
}
