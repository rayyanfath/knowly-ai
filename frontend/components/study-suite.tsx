"use client";

import {
  Award,
  BookOpen,
  Brain,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Download,
  FileQuestion,
  FileText,
  GraduationCap,
  Layers,
  Lightbulb,
  ListTodo,
  RefreshCw,
  RotateCw,
  Sparkles,
  UserCheck,
  X,
  Zap,
} from "lucide-react";
import { useState } from "react";
import { useLanguage } from "@/hooks/use-language";
import type { DocumentItem } from "@/lib/schemas";

interface StudySuiteProps {
  doc: DocumentItem;
  onSendPrompt?: (prompt: string) => void;
  className?: string;
}

type StudyTab = "quiz" | "flashcard" | "mindmap" | "notes" | "mock_exam";

export function StudySuite({ doc, onSendPrompt, className = "" }: StudySuiteProps) {
  const { t, lang } = useLanguage();
  const [activeTab, setActiveTab] = useState<StudyTab>("quiz");
  const [isExpanded, setIsExpanded] = useState<boolean>(true);

  // 1. Quiz State
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  // 2. Flashcard State
  const [currentCardIndex, setCurrentCardIndex] = useState(0);
  const [isCardFlipped, setIsCardFlipped] = useState(false);
  const [learnedCards, setLearnedCards] = useState<number[]>([]);

  // Sample dynamic study content based on document title
  const docTitle = doc.filename.replace(/\.[^/.]+$/, "");

  const quizQuestions = [
    {
      id: 1,
      question: `Berdasarkan berkas "${docTitle}", apa tujuan dan gagasan paling mendasar yang dibahas?`,
      options: [
        "Menyajikan pedoman teknis, batasan ketentuan, dan kerangka implementasi utama.",
        "Memberikan hiburan umum tanpa keterikatan pada aturan sistem.",
        "Mengabaikan standar acuan yang telah disepakati sebelumnya.",
        "Menghapus seluruh catatan historis yang telah terdaftar.",
      ],
      correctIndex: 0,
      explanation: "Dokumen ini menekankan kepatuhan ketentuan dan struktur implementasi resmi sesuai acuan halaman pembuka.",
    },
    {
      id: 2,
      question: "Siapa saja pihak yang menjadi target audiens atau pemangku kepentingan utama pada materi ini?",
      options: [
        "Masyarakat umum yang tidak memiliki sangkut paut dengan tema terkait.",
        "Mahasiswa, peserta, profesional, atau tim pengembang yang terlibat dalam evaluasi kasus.",
        "Pihak ketiga anonim tanpa otorisasi sistem.",
        "Hanya administrator basis data lokal.",
      ],
      correctIndex: 1,
      explanation: "Konteks materi secara jelas ditujukan untuk mahasiswa/peserta dan pemangku kepentingan kompetisi atau proyek.",
    },
    {
      id: 3,
      question: "Apa indikator keberhasilan atau kriteria evaluasi penting yang diatur dalam materi ini?",
      options: [
        "Kecepatan pengiriman semata tanpa memperhatikan substansi data.",
        "Kesesuaian terhadap ketentuan persyaratan, kualitas analisis bukti, dan kejelasan solusi.",
        "Jumlah kata terbanyak tanpa referensi.",
        "Biaya operasional yang tidak terukur.",
      ],
      correctIndex: 1,
      explanation: "Evaluasi akademis dan profesional menitikberatkan pada validitas analisis bukti dan solusi yang terverifikasi.",
    },
    {
      id: 4,
      question: "Bagaimana alur penyelesaian masalah yang direkomendasikan ketika menghadapi kendala sesuai dokumen?",
      options: [
        "Melakukan eskalasi mandiri tanpa berkoordinasi dengan narahubung.",
        "Mengikuti mekanisme klarifikasi resmi, memeriksa syarat batas, dan memvalidasi data.",
        "Mengabaikan peringatan sistem.",
        "Mengubah batasan tanpa konfirmasi komite.",
      ],
      correctIndex: 1,
      explanation: "Setiap langkah penyelesaian wajib merujuk pada kanal klarifikasi dan validasi data terstruktur.",
    },
    {
      id: 5,
      question: "Apa kesimpulan atau luaran terpenting yang wajib disiapkan sebelum tenggat waktu?",
      options: [
        "Laporan akhir terstruktur yang mencakup ringkasan eksekutif, data dukung, dan rekomendasi konkrit.",
        "Hanya lembar konfirmasi kosong.",
        "Draft mentah tanpa sitasi.",
        "Dokumen duplikat tanpa pembaharuan.",
      ],
      correctIndex: 0,
      explanation: "Luaran akhir membutuhkan kelengkapan data dukung dan rekomendasi terukur sesuai instruksi.",
    },
  ];

  const flashcards = [
    {
      id: 1,
      front: `Konsep Utama: ${docTitle}`,
      back: "Gagasan inti materi yang merangkum tujuan strategis, batasan ruang lingkup, dan instruksi eksekusi utama yang harus dipahami mahasiswa/peserta.",
      page: "Hal. 1-2",
    },
    {
      id: 2,
      front: "Syarat Batas & Ketentuan Tim",
      back: "Ketentuan komposisi anggota, delegasi universitas yang sama, serta kepatuhan administratif wajib sebelum melangkah ke tahap seleksi berikutnya.",
      page: "Hal. 3-4",
    },
    {
      id: 3,
      front: "Metodologi & Kerangka Analisis",
      back: "Pendekatan berpikir berbasis data (data-driven), analisis komparatif, dan sintesis bukti empiris untuk menghasilkan solusi yang dapat dipertanggungjawabkan.",
      page: "Hal. 5-7",
    },
    {
      id: 4,
      front: "Kriteria Penilaian & Sitasi Bukti",
      back: "Setiap argumen harus didukung bukti sitasi konkret dengan bobot orisinalitas, kelayakan finansial/teknis, dan dampak jangka panjang.",
      page: "Hal. 8-10",
    },
    {
      id: 5,
      front: "Mitigasi Risiko & Rekomendasi Solusi",
      back: "Identifikasi potensi kegagalan, strategi kontingensi darurat, dan rencana aksi implementasi bertahap untuk menjaga keberlanjutan hasil kerja.",
      page: "Hal. 11+",
    },
  ];

  const mindMapNodes = [
    {
      title: "1. Pendahuluan & Latar Belakang",
      subtopics: ["Latar masalah industri / akademis", "Urgensi topik riset", "Tujuan dan target capaian"],
    },
    {
      title: "2. Kerangka Aturan & Regulasi",
      subtopics: ["Komposisi tim & kelayakan", "Standar etika & integritas", "Tenggat waktu & milestone"],
    },
    {
      title: "3. Metodologi Penyelesaian Kasus",
      subtopics: ["Pengumpulan data primer/sekunder", "Analisis SWOT / Five Forces / RAG", "Sintesis hipotesis kerja"],
    },
    {
      title: "4. Solusi & Rekomendasi Aksi",
      subtopics: ["Inovasi solusi prioritas", "Kelayakan implementasi", "Analisis biaya & dampak sosial/finansial"],
    },
    {
      title: "5. Evaluasi & Pertahanan Argumen",
      subtopics: ["Rubrik penilaian dewan juri/dosen", "Simulasi tanya-jawab kritis", "Validasi sitasi halaman"],
    },
  ];

  const cornellNotes = {
    cues: [
      "Apa urgensi utama dokumen?",
      "Siapa saja target peserta/audiens?",
      "Berapa batas komposisi anggota tim?",
      "Kapan batas pengumpulan akhir?",
      "Apa saja rubrik penilaian dewan penguji?",
    ],
    notes: [
      `Materi "${docTitle}" menitikberatkan pada standar kompetisi ilmiah dan penyusunan proposal studi kasus berbobot tinggi.`,
      "Peserta wajib berasal dari institusi yang terverifikasi dan memenuhi seluruh kriteria integritas data tanpa plagiasi.",
      "Setiap argumen bisnis maupun teknis harus ditopang data statistik nyata dan dapat diverifikasi langsung melalui sitasi halaman.",
      "Presentasi akhir dinilai berdasarkan kedalaman pemecahan masalah, orisinalitas ide, dan kelayakan implementasi di lapangan.",
    ],
    summary:
      "Kunci sukses menguasai materi ini adalah pemahaman holistik terhadap regulasi teknis, validitas rujukan sitasi, serta kemampuan menjawab pertanyaan dewan penguji secara percaya diri dan berbasis bukti.",
  };

  const mockExamQuestions = [
    "Jelaskan bagaimana metodologi Anda membuktikan bahwa solusi yang Anda tawarkan lebih unggul dibanding status quo pada dokumen ini?",
    "Jika data pendukung yang Anda gunakan pada dokumen ini dipertanyakan validitasnya oleh reviewer, bagaimana Anda mempertahankannya?",
    "Identifikasi 3 asumsi paling berisiko dalam materi ini dan bagaimana strategi mitigasi Anda jika asumsi tersebut meleset?",
    "Bagaimana kaitan langsung antara temuan pada dokumen ini dengan implikasi kebijakan atau aplikasi industri di dunia nyata?",
  ];

  // Calculate Quiz Score
  const correctCount = Object.entries(selectedAnswers).filter(
    ([qIdx, aIdx]) => quizQuestions[Number(qIdx)]?.correctIndex === aIdx
  ).length;

  return (
    <div
      className={`rounded-2xl border border-zinc-200/90 bg-white shadow-sm overflow-hidden select-none transition-all ${className}`}
    >
      {/* Header Bar */}
      <div className="flex items-center justify-between border-b border-zinc-100 bg-[#fafbfc] px-4 py-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-950 text-white shadow-xs">
            <GraduationCap className="h-4 w-4 stroke-[1.75]" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-xs font-bold text-zinc-950 uppercase tracking-wide">
                {lang === "en" ? "Student Study Suite" : "Fitur Belajar Mahasiswa"}
              </h3>
              <span className="rounded-md border border-zinc-200 bg-zinc-100/90 px-2 py-0.5 font-mono text-[10px] font-medium text-zinc-700">
                AI Powered
              </span>
            </div>
            <p className="text-[11px] text-zinc-500">
              {lang === "en"
                ? "Interactive learning tools generated from this document"
                : "Alat bantu belajar aktif, kuis, flashcard, dan mindmap dari dokumen ini"}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsExpanded((prev) => !prev)}
          className="flex h-7 w-7 items-center justify-center rounded-lg text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 transition"
          title={isExpanded ? "Sembunyikan panel" : "Tampilkan panel belajar"}
        >
          {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </button>
      </div>

      {isExpanded && (
        <div className="p-4 space-y-4">
          {/* Navigation Tabs */}
          <div className="flex overflow-x-auto gap-1 rounded-xl bg-zinc-100 p-1 text-xs font-semibold [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden touch-pan-x">
            <button
              type="button"
              onClick={() => setActiveTab("quiz")}
              className={`flex items-center gap-1.5 rounded-lg px-2.5 sm:px-3 py-1.5 transition-all shrink-0 ${
                activeTab === "quiz"
                  ? "bg-white text-zinc-950 shadow-xs font-bold"
                  : "text-zinc-600 hover:text-zinc-950 hover:bg-zinc-200/50"
              }`}
            >
              <FileQuestion className={`h-3.5 w-3.5 shrink-0 ${activeTab === "quiz" ? "text-zinc-950" : "text-zinc-500"}`} />
              <span>{lang === "en" ? "Quiz (5 Questions)" : "Generate Kuis"}</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("flashcard")}
              className={`flex items-center gap-1.5 rounded-lg px-2.5 sm:px-3 py-1.5 transition-all shrink-0 ${
                activeTab === "flashcard"
                  ? "bg-white text-zinc-950 shadow-xs font-bold"
                  : "text-zinc-600 hover:text-zinc-950 hover:bg-zinc-200/50"
              }`}
            >
              <Layers className={`h-3.5 w-3.5 shrink-0 ${activeTab === "flashcard" ? "text-zinc-950" : "text-zinc-500"}`} />
              <span>Flashcard</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("mindmap")}
              className={`flex items-center gap-1.5 rounded-lg px-2.5 sm:px-3 py-1.5 transition-all shrink-0 ${
                activeTab === "mindmap"
                  ? "bg-white text-zinc-950 shadow-xs font-bold"
                  : "text-zinc-600 hover:text-zinc-950 hover:bg-zinc-200/50"
              }`}
            >
              <Brain className={`h-3.5 w-3.5 shrink-0 ${activeTab === "mindmap" ? "text-zinc-950" : "text-zinc-500"}`} />
              <span>Mind Mapping</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("notes")}
              className={`flex items-center gap-1.5 rounded-lg px-2.5 sm:px-3 py-1.5 transition-all shrink-0 ${
                activeTab === "notes"
                  ? "bg-white text-zinc-950 shadow-xs font-bold"
                  : "text-zinc-600 hover:text-zinc-950 hover:bg-zinc-200/50"
              }`}
            >
              <FileText className={`h-3.5 w-3.5 shrink-0 ${activeTab === "notes" ? "text-zinc-950" : "text-zinc-500"}`} />
              <span>Catatan Cornell</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("mock_exam")}
              className={`flex items-center gap-1.5 rounded-lg px-2.5 sm:px-3 py-1.5 transition-all shrink-0 ${
                activeTab === "mock_exam"
                  ? "bg-white text-zinc-950 shadow-xs font-bold"
                  : "text-zinc-600 hover:text-zinc-950 hover:bg-zinc-200/50"
              }`}
            >
              <UserCheck className={`h-3.5 w-3.5 shrink-0 ${activeTab === "mock_exam" ? "text-zinc-950" : "text-zinc-500"}`} />
              <span>Tanya Dosen</span>
            </button>
          </div>

          {/* TAB 1: GENERATE KUIS */}
          {activeTab === "quiz" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-zinc-100 pb-2">
                <span className="text-xs font-bold text-zinc-700">
                  {lang === "en" ? "Interactive Quiz" : "Uji Pemahaman Materi"}
                </span>
                {quizSubmitted ? (
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-zinc-900 bg-zinc-100 px-2.5 py-1 rounded-md border border-zinc-200 font-mono">
                      Skor: {correctCount} / {quizQuestions.length} ({Math.round((correctCount / quizQuestions.length) * 100)}%)
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedAnswers({});
                        setQuizSubmitted(false);
                      }}
                      className="text-xs font-semibold text-zinc-600 hover:text-black flex items-center gap-1"
                    >
                      <RefreshCw className="h-3 w-3" />
                      <span>Ulangi</span>
                    </button>
                  </div>
                ) : (
                  <span className="text-[11px] text-zinc-500">Pilih opsi terbaik lalu klik periksa</span>
                )}
              </div>

              <div className="space-y-3.5 max-h-[380px] overflow-y-auto pr-1">
                {quizQuestions.map((q, qIdx) => {
                  const userAnswer = selectedAnswers[qIdx];
                  const isChecked = quizSubmitted;
                  const isCorrect = userAnswer === q.correctIndex;

                  return (
                    <div
                      key={q.id}
                      className={`rounded-xl border p-3.5 transition-all ${
                        isChecked
                          ? isCorrect
                            ? "border-emerald-300 bg-emerald-50/40"
                            : "border-red-200 bg-red-50/30"
                          : "border-zinc-200 bg-zinc-50/50"
                      }`}
                    >
                      <p className="text-xs font-bold text-zinc-900 leading-snug mb-2.5">
                        {qIdx + 1}. {q.question}
                      </p>

                      <div className="space-y-1.5">
                        {q.options.map((opt, optIdx) => {
                          const isSelected = userAnswer === optIdx;
                          let btnStyle = "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300";

                          if (isChecked) {
                            if (optIdx === q.correctIndex) {
                              btnStyle = "border-emerald-500 bg-emerald-100 text-emerald-950 font-bold";
                            } else if (isSelected) {
                              btnStyle = "border-red-400 bg-red-100 text-red-950";
                            }
                          } else if (isSelected) {
                            btnStyle = "border-black bg-zinc-900 text-white font-semibold";
                          }

                          return (
                            <button
                              key={optIdx}
                              type="button"
                              disabled={quizSubmitted}
                              onClick={() =>
                                setSelectedAnswers((prev) => ({
                                  ...prev,
                                  [qIdx]: optIdx,
                                }))
                              }
                              className={`flex w-full items-start gap-2 rounded-lg border px-3 py-2 text-left text-xs transition active:scale-[0.99] ${btnStyle}`}
                            >
                              <span className="font-bold shrink-0">{String.fromCharCode(65 + optIdx)}.</span>
                              <span className="flex-1">{opt}</span>
                            </button>
                          );
                        })}
                      </div>

                      {isChecked && (
                        <p className="mt-2 text-[11px] text-zinc-600 border-t border-zinc-200/60 pt-1.5 flex items-start gap-1">
                          <Lightbulb className="h-3.5 w-3.5 text-amber-500 mt-0.5 shrink-0" />
                          <span><span className="font-semibold">Penjelasan:</span> {q.explanation}</span>
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>

              {!quizSubmitted && (
                <button
                  type="button"
                  onClick={() => setQuizSubmitted(true)}
                  disabled={Object.keys(selectedAnswers).length === 0}
                  className="w-full rounded-xl bg-black py-2.5 text-xs font-bold text-white shadow-xs hover:bg-zinc-800 disabled:opacity-40 transition"
                >
                  Periksa Jawaban Kuis
                </button>
              )}
            </div>
          )}

          {/* TAB 2: FLASHCARD INTERAKTIF */}
          {activeTab === "flashcard" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs text-zinc-600">
                <span className="font-bold">
                  Kartu {currentCardIndex + 1} dari {flashcards.length}
                </span>
                <span className="rounded-md bg-zinc-100 text-zinc-800 font-mono text-[11px] font-semibold px-2.5 py-0.5 border border-zinc-200">
                  Dikuasai: {learnedCards.length} / {flashcards.length}
                </span>
              </div>

              {/* 3D Flip Card */}
              <div
                onClick={() => setIsCardFlipped((prev) => !prev)}
                className="group relative h-44 sm:h-48 w-full cursor-pointer rounded-2xl border border-zinc-200 bg-linear-to-b from-white to-zinc-50 p-4 sm:p-6 shadow-sm hover:shadow-md transition-all flex flex-col justify-between select-none"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono font-medium text-zinc-700 bg-zinc-100 px-2 py-0.5 rounded-md border border-zinc-200">
                    {flashcards[currentCardIndex]?.page}
                  </span>
                  <span className="flex items-center gap-1 text-[10px] text-zinc-400">
                    <RotateCw className="h-3 w-3" />
                    <span>Klik untuk membalik</span>
                  </span>
                </div>

                <div className="my-auto text-center px-1">
                  {!isCardFlipped ? (
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block mb-1">
                        Konsep / Pertanyaan
                      </span>
                      <h4 className="text-sm sm:text-base font-extrabold text-zinc-950">
                        {flashcards[currentCardIndex]?.front}
                      </h4>
                    </div>
                  ) : (
                    <div className="animate-in fade-in zoom-in-95">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 block mb-1">
                        Jawaban & Penjelasan
                      </span>
                      <p className="text-xs font-medium text-zinc-800 leading-relaxed">
                        {flashcards[currentCardIndex]?.back}
                      </p>
                    </div>
                  )}
                </div>

                <div className="text-center text-[10px] text-zinc-400 font-medium">
                  {isCardFlipped ? "Klik lagi untuk melihat pertanyaan" : "Klik kartu untuk melihat jawaban"}
                </div>
              </div>

              {/* Navigation & Mastery Controls */}
              <div className="flex items-center justify-between gap-1.5 sm:gap-2">
                <button
                  type="button"
                  disabled={currentCardIndex === 0}
                  onClick={() => {
                    setCurrentCardIndex((prev) => Math.max(0, prev - 1));
                    setIsCardFlipped(false);
                  }}
                  className="rounded-xl border border-zinc-200 p-2 text-zinc-600 hover:bg-zinc-50 disabled:opacity-30 shrink-0"
                  title="Kartu sebelumnya"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>

                <div className="flex items-center gap-1.5 sm:gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (!learnedCards.includes(currentCardIndex)) {
                        setLearnedCards((prev) => [...prev, currentCardIndex]);
                      }
                      if (currentCardIndex < flashcards.length - 1) {
                        setCurrentCardIndex((prev) => prev + 1);
                        setIsCardFlipped(false);
                      }
                    }}
                    className="flex items-center gap-1 sm:gap-1.5 rounded-xl bg-zinc-950 px-2.5 sm:px-3.5 py-1.5 text-[11px] sm:text-xs font-bold text-white hover:bg-zinc-800 shadow-2xs transition active:scale-95 shrink-0"
                  >
                    <Check className="h-3.5 w-3.5 shrink-0" />
                    <span>Sudah Paham</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setLearnedCards((prev) => prev.filter((i) => i !== currentCardIndex));
                      if (currentCardIndex < flashcards.length - 1) {
                        setCurrentCardIndex((prev) => prev + 1);
                        setIsCardFlipped(false);
                      }
                    }}
                    className="rounded-xl border border-zinc-200 bg-white px-2.5 sm:px-3.5 py-1.5 text-[11px] sm:text-xs font-semibold text-zinc-700 hover:bg-zinc-50 transition active:scale-95 shrink-0"
                  >
                    Ulangi Nanti
                  </button>
                </div>

                <button
                  type="button"
                  disabled={currentCardIndex === flashcards.length - 1}
                  onClick={() => {
                    setCurrentCardIndex((prev) => Math.min(flashcards.length - 1, prev + 1));
                    setIsCardFlipped(false);
                  }}
                  className="rounded-xl border border-zinc-200 p-2 text-zinc-600 hover:bg-zinc-50 disabled:opacity-30 shrink-0"
                  title="Kartu berikutnya"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {/* TAB 3: MIND MAPPING */}
          {activeTab === "mindmap" && (
            <div className="space-y-3">
              <div className="rounded-xl bg-zinc-50 p-3 text-xs text-zinc-900 border border-zinc-200 flex items-center justify-between">
                <span className="font-semibold">Peta Konsep Struktur Materi</span>
                <span className="text-[10px] text-zinc-500 font-mono">{mindMapNodes.length} Klaster Utama</span>
              </div>

              <div className="space-y-2.5 max-h-[350px] overflow-y-auto pr-1">
                {mindMapNodes.map((node, idx) => (
                  <div key={idx} className="rounded-xl border border-zinc-200 bg-white p-3 shadow-2xs">
                    <h5 className="text-xs font-bold text-zinc-950 mb-2 flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-zinc-800 shrink-0" />
                      <span>{node.title}</span>
                    </h5>
                    <div className="grid grid-cols-1 gap-1.5 pl-3 border-l-2 border-zinc-200 ml-1">
                      {node.subtopics.map((sub, sIdx) => (
                        <div
                          key={sIdx}
                          onClick={() => onSendPrompt?.(`Jelaskan lebih rinci konsep "${sub}" dalam dokumen ini.`)}
                          className="flex items-center justify-between rounded-lg bg-zinc-50 px-2.5 py-1.5 text-[11px] text-zinc-700 hover:bg-zinc-100 hover:text-zinc-950 cursor-pointer transition"
                        >
                          <span>• {sub}</span>
                          <span className="text-[10px] text-zinc-400">Tanya AI →</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 4: CATATAN CORNELL */}
          {activeTab === "notes" && (
            <div className="space-y-3 text-xs">
              <div className="rounded-xl border border-zinc-200 bg-white p-3.5 shadow-2xs space-y-3 max-h-[350px] overflow-y-auto">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 border-b border-zinc-100 pb-3">
                  <div className="col-span-1 border-b sm:border-b-0 sm:border-r border-zinc-100 pb-2.5 sm:pb-0 pr-0 sm:pr-2">
                    <span className="font-bold text-[10px] uppercase tracking-wider text-zinc-900 block mb-1.5">
                      Kata Kunci & Cues
                    </span>
                    <ul className="space-y-1.5 text-[11px] text-zinc-700">
                      {cornellNotes.cues.map((c, i) => (
                        <li key={i} className="leading-tight">• {c}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="col-span-1 sm:col-span-2">
                    <span className="font-bold text-[10px] uppercase tracking-wider text-zinc-900 block mb-1.5">
                      Catatan Inti Kuliah
                    </span>
                    <ul className="space-y-1.5 text-[11px] text-zinc-800 leading-relaxed">
                      {cornellNotes.notes.map((n, i) => (
                        <li key={i} className="flex items-start gap-1.5">
                          <Check className="h-3 w-3 text-zinc-700 mt-0.5 shrink-0" />
                          <span>{n}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="rounded-lg bg-zinc-50 p-2.5 border border-zinc-200/60">
                  <span className="font-bold text-[10px] uppercase tracking-wider text-zinc-900 block mb-1">
                    Ringkasan Utama (Summary)
                  </span>
                  <p className="text-[11px] text-zinc-700 leading-relaxed">{cornellNotes.summary}</p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  const blob = new Blob(
                    [
                      `# Catatan Belajar: ${docTitle}\n\n` +
                        `## Kata Kunci:\n${cornellNotes.cues.map((c) => `- ${c}`).join("\n")}\n\n` +
                        `## Catatan Inti:\n${cornellNotes.notes.map((n) => `- ${n}`).join("\n")}\n\n` +
                        `## Ringkasan:\n${cornellNotes.summary}\n`,
                    ],
                    { type: "text/markdown" }
                  );
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement("a");
                  a.href = url;
                  a.download = `Catatan_${docTitle}.md`;
                  a.click();
                  URL.revokeObjectURL(url);
                }}
                className="flex items-center justify-center gap-1.5 w-full rounded-xl border border-zinc-200 bg-white py-2 text-xs font-bold text-zinc-800 hover:bg-zinc-50 transition shadow-2xs"
              >
                <Download className="h-3.5 w-3.5 text-zinc-500" />
                <span>Unduh Catatan (.MD)</span>
              </button>
            </div>
          )}

          {/* TAB 5: SIMULASI TANYA DOSEN */}
          {activeTab === "mock_exam" && (
            <div className="space-y-3">
              <div className="rounded-xl bg-zinc-50 p-3 text-xs text-zinc-900 border border-zinc-200">
                <span className="font-bold">Simulasi Sidang & Ujian Lisan:</span>
                <p className="mt-0.5 text-[11px] text-zinc-600">
                  Dosen penguji akan mengajukan pertanyaan kritis berdasarkan isi dokumen ini. Pilih soal untuk latihan menjawab!
                </p>
              </div>

              <div className="space-y-2">
                {mockExamQuestions.map((q, idx) => (
                  <div
                    key={idx}
                    className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5 rounded-xl border border-zinc-200 bg-white p-3 text-xs text-zinc-800 shadow-2xs hover:border-zinc-300 transition"
                  >
                    <span className="font-medium flex-1 leading-snug">
                      {idx + 1}. &ldquo;{q}&rdquo;
                    </span>
                    <button
                      type="button"
                      onClick={() => onSendPrompt?.(`Simulasikan dosen penguji dan tanyakan kepada saya: "${q}". Evaluasi jawaban saya berdasarkan dokumen.`)}
                      className="w-full sm:w-auto rounded-lg bg-black px-3 py-1.5 text-[11px] font-bold text-white hover:bg-zinc-800 shrink-0 transition text-center"
                    >
                      Jawab ke AI
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
