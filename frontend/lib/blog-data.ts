export interface BlogPost {
  slug: string;
  titleId: string;
  titleEn: string;
  excerptId: string;
  excerptEn: string;
  category: "ai" | "global" | "student" | "tech";
  categoryLabelId: string;
  categoryLabelEn: string;
  author: string;
  role: string;
  date: string;
  readTime: string;
  views: string;
  badge: string;
}

export const BLOG_POSTS: BlogPost[] = [
  {
    slug: "masa-depan-rag-2-0-agen-otonom",
    titleId: "Masa Depan RAG 2.0: Bagaimana Agen Otonom & Penalaran Multi-Hop Mengubah Riset Dokumen",
    titleEn: "The Future of RAG 2.0: How Autonomous Agents & Multi-Hop Reasoning Reshape Document Research",
    excerptId: "Sistem RAG modern tidak lagi sekadar mencocokkan kemiripan vektor sederhana, melainkan menggunakan penalaran iteratif untuk menyintesis ribuan halaman secara utuh.",
    excerptEn: "Modern RAG pipelines are shifting from naive vector lookups to iterative multi-agent reasoning, synthesizing complex multi-page arguments with zero hallucination.",
    category: "ai",
    categoryLabelId: "AI & Riset",
    categoryLabelEn: "AI & Research",
    author: "Tim Riset Knowly AI",
    role: "AI Research Lead",
    date: "7 Nov 2026",
    readTime: "7 mnt",
    views: "2.4k",
    badge: "Trending #1",
  },
  {
    slug: "kedaulatan-data-ai-perlindungan-dokumen",
    titleId: "Kedaulatan Data AI dan Perlindungan Dokumen Rahasia di Era Cloud Global",
    titleEn: "AI Data Sovereignty and Confidential Document Protection in the Global Cloud Era",
    excerptId: "Bagaimana regulasi privasi data baru dan enkripsi end-to-end memastikan dokumen finansial, hukum, dan penelitian Anda tidak pernah bocor atau dipakai melatih model publik.",
    excerptEn: "Exploring modern zero-retention policies, on-premise vector embeddings, and enterprise security frameworks safeguarding sensitive documents.",
    category: "global",
    categoryLabelId: "Isu Global & Etika",
    categoryLabelEn: "Global & Ethics",
    author: "Sarah Pranata",
    role: "Data Privacy Strategist",
    date: "5 Nov 2026",
    readTime: "6 mnt",
    views: "1.8k",
    badge: "Hot Issue",
  },
  {
    slug: "strategi-belajar-eksponensial-mahasiswa",
    titleId: "5 Strategi Belajar Eksponensial Mahasiswa: Dari Catatan Cornell hingga Flashcard AI",
    titleEn: "5 Exponential Learning Strategies for Students: From Cornell Notes to AI Flashcards",
    excerptId: "Panduan taktis menggunakan active recall, spaced repetition, dan simulasi tanya dosen untuk menguasai materi ujian tanpa sistem kebut semalam.",
    excerptEn: "A tactical guide leveraging active recall, concept maps, and mock defense questions to master high-density academic materials.",
    category: "student",
    categoryLabelId: "Mahasiswa & Kuliah",
    categoryLabelEn: "Students & Academia",
    author: "Raditya Pratama",
    role: "Academic Coach",
    date: "4 Nov 2026",
    readTime: "5 mnt",
    views: "3.1k",
    badge: "Hits Kampus",
  },
  {
    slug: "revolusi-hardware-npu-2026",
    titleId: "Era NPU dan AI di Edge: Mengapa Komputasi Dokumen Lokal Kini Super Cepat",
    titleEn: "The NPU & Edge Era: Why Local Document Intelligence is Faster Than Ever",
    excerptId: "Generasi prosesor terbaru kini dilengkapi chip akselerator tensor bawaan, memungkinkan ekstraksi OCR dan perankingan dokumen dalam hitungan milidetik.",
    excerptEn: "How next-gen neural processing units on consumer laptops allow offline OCR, instant vector search, and near-zero latency retrieval.",
    category: "tech",
    categoryLabelId: "Teknologi Masa Depan",
    categoryLabelEn: "Future Tech",
    author: "Budi Santoso",
    role: "Hardware & Systems Architect",
    date: "2 Nov 2026",
    readTime: "8 mnt",
    views: "1.5k",
    badge: "Deep Tech",
  },
  {
    slug: "menjawab-dilema-halusinasi-llm",
    titleId: "Menjawab Dilema Halusinasi: Standar Emas Sitasi Halaman Terverifikasi",
    titleEn: "Solving the Hallucination Dilemma: The Gold Standard of Verified Page Citations",
    excerptId: "Mengapa para akademisi dan praktisi hukum menolak AI generatif tanpa sitasi, dan bagaimana Knowly AI memvalidasi setiap kutipan langsung ke halaman asli.",
    excerptEn: "Why legal scholars and medical researchers demand rigorous source attribution, and how Knowly AI maps every sentence back to exact PDF pages.",
    category: "ai",
    categoryLabelId: "AI & Riset",
    categoryLabelEn: "AI & Research",
    author: "Dr. Hendra Wijaya",
    role: "Senior AI Scientist",
    date: "31 Okt 2026",
    readTime: "6 mnt",
    views: "2.9k",
    badge: "Must Read",
  },
  {
    slug: "membedah-paper-ilmiah-50-halaman",
    titleId: "Cara Membedah Paper Ilmiah 50 Halaman dalam 10 Menit Tanpa Kehilangan Esensi",
    titleEn: "How to Deconstruct a 50-Page Academic Paper in 10 Minutes Without Losing Essence",
    excerptId: "Langkah terstruktur membaca metodologi, analisis data, grafik statistik, dan keterbatasan riset menggunakan asisten dokumen cerdas.",
    excerptEn: "A step-by-step framework to extract research methodologies, statistical findings, and literature gaps with precision.",
    category: "student",
    categoryLabelId: "Mahasiswa & Kuliah",
    categoryLabelEn: "Students & Academia",
    author: "Anindya Putri",
    role: "Postgraduate Fellow",
    date: "28 Okt 2026",
    readTime: "5 mnt",
    views: "4.2k",
    badge: "Viral",
  },
];
