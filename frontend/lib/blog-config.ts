export interface BlogCategoryConfig {
  slug: string;
  nama: {
    id: string;
    en: string;
  };
  deskripsi: {
    id: string;
    en: string;
  };
  warnaAksen: string;
  warnaLatarPill: string;
  warnaBorderPill: string;
  ikon: string; // Lucide icon identifier
  subtopik: string[];
  urutan: number;
  aktif?: boolean;
}

export const BLOG_CATEGORIES: BlogCategoryConfig[] = [
  {
    slug: "ai",
    nama: {
      id: "AI & Riset",
      en: "AI & Research",
    },
    deskripsi: {
      id: "Perkembangan model AI, arsitektur RAG, dan terobosan riset dokumen pintar.",
      en: "AI models advancements, RAG architecture, and smart document intelligence breakthroughs.",
    },
    warnaAksen: "#92400E",
    warnaLatarPill: "#FEF3C7",
    warnaBorderPill: "#FDE68A",
    ikon: "Sparkles",
    subtopik: ["RAG 2.0", "LLM Reasoning", "Vector DB", "Sitasi Akurat"],
    urutan: 1,
    aktif: true,
  },
  {
    slug: "student",
    nama: {
      id: "Mahasiswa & Kuliah",
      en: "Students & Academia",
    },
    deskripsi: {
      id: "Trik taktis membaca jurnal, manajemen skripsi, active recall, dan produktivitas kampus.",
      en: "Tactical reading, thesis management, active recall, and campus productivity.",
    },
    warnaAksen: "#92400E",
    warnaLatarPill: "#FEF3C7",
    warnaBorderPill: "#FDE68A",
    ikon: "GraduationCap",
    subtopik: ["Skripsi & Tesis", "Metode Belajar", "Literature Review", "Presentasi"],
    urutan: 2,
    aktif: true,
  },
  {
    slug: "global",
    nama: {
      id: "Isu Global & Etika",
      en: "Global & Ethics",
    },
    deskripsi: {
      id: "Kedaulatan data, privasi dokumen, hak cipta AI, dan kepatuhan hukum internasional.",
      en: "Data sovereignty, document privacy, AI copyrights, and global legal compliance.",
    },
    warnaAksen: "#92400E",
    warnaLatarPill: "#FEF3C7",
    warnaBorderPill: "#FDE68A",
    ikon: "Globe",
    subtopik: ["Privasi Data", "Etika AI", "Regulasi Digital", "Keamanan Dokumen"],
    urutan: 3,
    aktif: true,
  },
  {
    slug: "tech",
    nama: {
      id: "Teknologi Masa Depan",
      en: "Future Tech",
    },
    deskripsi: {
      id: "Evolusi komputasi edge, akselerasi chip NPU, dan tren komputasi 5 tahun ke depan.",
      en: "Edge computing, NPU hardware acceleration, and the next 5 years of computing.",
    },
    warnaAksen: "#92400E",
    warnaLatarPill: "#FEF3C7",
    warnaBorderPill: "#FDE68A",
    ikon: "Cpu",
    subtopik: ["NPU & Edge", "Arsitektur Chip", "WebAssembly", "Cloud Native"],
    urutan: 4,
    aktif: true,
  },
  {
    slug: "tech-gadget",
    nama: {
      id: "Tech & Gadget",
      en: "Tech & Gadgets",
    },
    deskripsi: {
      id: "Tren perangkat kerja, software esensial, dan panduan teknologi praktis untuk produktivitas.",
      en: "Work hardware trends, essential software, and practical tech guides for productivity.",
    },
    warnaAksen: "#2F4FD8",
    warnaLatarPill: "#EAF0FF",
    warnaBorderPill: "#C6D5FD",
    ikon: "Laptop",
    subtopik: ["Laptop AI", "Ekstensi Browser", "Cloud Backup", "Periferal Kerja"],
    urutan: 5,
    aktif: true,
  },
  {
    slug: "finance",
    nama: {
      id: "Finance & Investasi",
      en: "Finance & Investment",
    },
    deskripsi: {
      id: "Literasi finansial, pengelolaan arus kas, instrumen investasi pemula, dan keamanan finansial.",
      en: "Financial literacy, cash flow management, beginner investing, and scam protection.",
    },
    warnaAksen: "#0F7B4F",
    warnaLatarPill: "#E4F6EC",
    warnaBorderPill: "#B4E8CD",
    ikon: "TrendingUp",
    subtopik: ["Dana Darurat", "Reksadana & SBN", "Fintech & Pinjol", "Budgeting Mahasiswa"],
    urutan: 6,
    aktif: true,
  },
  {
    slug: "edukasi",
    nama: {
      id: "Edukasi & Skill",
      en: "Education & Skills",
    },
    deskripsi: {
      id: "Strategi belajar efektif, persiapan beasiswa unggulan, dan pengembangan skill masa depan.",
      en: "Effective learning strategies, prestigious scholarship prep, and future-proof skills.",
    },
    warnaAksen: "#6A3FD0",
    warnaLatarPill: "#F0EAFF",
    warnaBorderPill: "#D8C6FA",
    ikon: "BookOpen",
    subtopik: ["Beasiswa LPDP", "Active Learning", "Digital Skills", "Public Speaking"],
    urutan: 7,
    aktif: true,
  },
  {
    slug: "career",
    nama: {
      id: "Karier & Produktivitas",
      en: "Career & Productivity",
    },
    deskripsi: {
      id: "Manajemen waktu, negosiasi gaji pertama, dan strategi karier di industri teknologi modern.",
      en: "Time management, entry-level salary negotiation, and tech career roadmaps.",
    },
    warnaAksen: "#C2410C",
    warnaLatarPill: "#FFEDD5",
    warnaBorderPill: "#FED7AA",
    ikon: "Briefcase",
    subtopik: ["Resume ATS", "Wawancara Kerja", "Remote Work", "Promosi"],
    urutan: 8,
    aktif: false, // Opsional: aktifkan lewat config saja
  },
];

export function getActiveCategories(): BlogCategoryConfig[] {
  return BLOG_CATEGORIES.filter((c) => c.aktif !== false).sort((a, b) => a.urutan - b.urutan);
}

export function getAllCategories(): BlogCategoryConfig[] {
  return [...BLOG_CATEGORIES].sort((a, b) => a.urutan - b.urutan);
}

export function getCategoryBySlug(slug: string): BlogCategoryConfig | undefined {
  return BLOG_CATEGORIES.find((c) => c.slug === slug);
}
