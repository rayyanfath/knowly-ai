"use client";

import { Check, Cpu, Database, LogOut, Settings, User, X } from "lucide-react";
import { useEffect, useState } from "react";
import { useRequireAuth } from "@/hooks/use-auth";
import { LanguageSwitcher } from "@/components/language-switcher";

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function SettingsModal({ isOpen, onClose }: SettingsModalProps) {
  const { user, logout } = useRequireAuth();
  const [model, setModel] = useState("gpt-6-luna");
  const [topK, setTopK] = useState(5);
  const [autoJump, setAutoJump] = useState(true);
  const [saved, setSaved] = useState(false);

  // Load preferences from localStorage on mount
  useEffect(() => {
    if (typeof window !== "undefined") {
      const savedConfig = localStorage.getItem("knowly_rag_config");
      if (savedConfig) {
        try {
          const parsed = JSON.parse(savedConfig);
          if (parsed.model) setModel(parsed.model);
          if (parsed.topK) setTopK(parsed.topK);
          if (parsed.autoJump !== undefined) setAutoJump(parsed.autoJump);
        } catch {}
      }
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  const handleSave = () => {
    if (typeof window !== "undefined") {
      localStorage.setItem(
        "knowly_rag_config",
        JSON.stringify({ model, topK, autoJump }),
      );
    }
    setSaved(true);
    setTimeout(() => {
      setSaved(false);
      onClose();
    }, 1000);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 animate-in fade-in duration-150 select-none">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-xs transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Modal Dialog */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Pengaturan Aplikasi"
        className="relative z-10 w-full max-w-lg rounded-2xl border border-[#e4e7ec] bg-white p-6 shadow-2xl animate-in zoom-in-95 duration-150"
      >
        {/* Header */}
        <div className="flex items-start justify-between border-b border-[#eaecf0] pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#f5a623]/20 text-[#f5a623]">
              <Settings className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-zinc-900">Pengaturan Sistem & RAG</h2>
              <p className="text-xs text-zinc-500">
                Konfigurasi model, parameter retrieval, dan preferensi akun
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 transition"
            title="Tutup dialog"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Content */}
        <div className="mt-5 space-y-4">
          {/* Model selection */}
          <div className="space-y-1.5">
            <label className="flex items-center gap-1.5 text-xs font-semibold text-zinc-800">
              <Cpu className="h-3.5 w-3.5 text-amber-500" />
              <span>Model AI Default:</span>
            </label>
            <select
              value={model}
              onChange={(e) => setModel(e.target.value)}
              className="w-full rounded-xl border border-[#d0d5dd] bg-white px-3 py-2 text-xs text-zinc-900 shadow-2xs focus:border-black focus:outline-none focus:ring-1 focus:ring-black"
            >
              <option value="gpt-6-luna">⚡ Knowly-4.3 Q-Jel (Flagship Serba Bisa & Cepat)</option>
              <option value="gpt-5.6">✨ Knowly-3.1 GP (Penalaran Analitis Mendalam)</option>
              <option value="claude-3.5">🤖 Knowly 2.5 (Sintesis Konteks & Teks Panjang)</option>
              <option value="local-minilm">⚡ Knowly MiniLM (Model Lokal Berkecepatan Tinggi)</option>
            </select>
          </div>

          {/* Top-K retrieval */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-zinc-800">Jumlah Potongan Teks (Top-K Chunks):</span>
              <span className="font-bold text-amber-600">{topK} Chunks</span>
            </div>
            <input
              type="range"
              min={2}
              max={10}
              step={1}
              value={topK}
              onChange={(e) => setTopK(Number(e.target.value))}
              className="w-full accent-amber-500 cursor-pointer"
            />
            <p className="text-[11px] text-zinc-400">
              Menentukan berapa banyak potongan relevan yang dikirimkan ke model sebagai konteks jawaban.
            </p>
          </div>

          {/* Auto jump toggle */}
          <div className="flex items-center justify-between rounded-xl border border-[#e4e7ec] bg-zinc-50/60 p-3">
            <div>
              <p className="text-xs font-semibold text-zinc-800">Lompat Halaman Otomatis</p>
              <p className="text-[11px] text-zinc-400">
                Pindah ke halaman PDF terkait saat badge sitasi ditekan
              </p>
            </div>
            <input
              type="checkbox"
              checked={autoJump}
              onChange={(e) => setAutoJump(e.target.checked)}
              className="h-4 w-4 rounded border-zinc-300 text-black accent-black cursor-pointer"
            />
          </div>

          {/* Bahasa Antarmuka (Bilingual Language Switcher) */}
          <div className="flex items-center justify-between rounded-xl border border-[#e4e7ec] bg-zinc-50/60 p-3">
            <div>
              <p className="text-xs font-semibold text-zinc-800">Bahasa Antarmuka (Language)</p>
              <p className="text-[11px] text-zinc-400">
                Pilih Bahasa Indonesia atau English
              </p>
            </div>
            <LanguageSwitcher variant="inline" />
          </div>

          {/* Account info */}
          <div className="rounded-xl border border-[#e4e7ec] bg-zinc-50/60 p-3 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-zinc-200 text-zinc-700">
                <User className="h-4 w-4" />
              </div>
              <div>
                <p className="text-xs font-semibold text-zinc-900">{user?.email || "Akun Pengguna"}</p>
                <p className="text-[10px] text-emerald-600 font-medium flex items-center gap-1">
                  <Database className="h-3 w-3" /> Supabase PostgreSQL Connected
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={logout}
              className="flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-100 transition"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Keluar</span>
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-6 flex items-center justify-end gap-2.5 border-t border-[#eaecf0] pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-zinc-200 px-4 py-2 text-xs font-semibold text-zinc-600 hover:bg-zinc-50 transition"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="flex items-center gap-1.5 rounded-xl bg-black px-5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-zinc-800 transition"
          >
            {saved ? <Check className="h-4 w-4 text-emerald-400" /> : null}
            <span>{saved ? "Tersimpan!" : "Simpan Preferensi"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
