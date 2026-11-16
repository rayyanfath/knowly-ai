export interface BlogPost {
  slug: string;
  titleId: string;
  titleEn: string;
  excerptId: string;
  excerptEn: string;
  contentId?: string[];
  contentEn?: string[];
  category: string; // references BlogCategoryConfig.slug
  categoryLabelId: string;
  categoryLabelEn: string;
  subtopik?: string;
  author: string;
  role: string;
  date: string;
  readTime: string;
  views: string;
  badge: string;
  unggulan?: boolean;
  disclaimer?: string;
  isNew?: boolean;
  isTrending?: boolean;
  publishedAt?: string;
}

export const BLOG_POSTS: BlogPost[] = [
  // --- Kategori AI & Riset ---
  {
    slug: "masa-depan-rag-2-0-agen-otonom",
    titleId: "Masa Depan RAG 2.0: Bagaimana Agen Otonom & Penalaran Multi-Hop Mengubah Riset Dokumen",
    titleEn: "The Future of RAG 2.0: How Autonomous Agents & Multi-Hop Reasoning Reshape Document Research",
    excerptId: "Sistem RAG modern tidak lagi sekadar mencocokkan kemiripan vektor sederhana, melainkan menggunakan penalaran iteratif untuk menyintesis ribuan halaman secara utuh.",
    excerptEn: "Modern RAG pipelines are shifting from naive vector lookups to iterative multi-agent reasoning, synthesizing complex multi-page arguments with zero hallucination.",
    contentId: [
      "Dalam beberapa tahun terakhir, ketergantungan terhadap Large Language Models (LLM) murni tanpa konteks retrieval terbukti berisiko tinggi bagi sektor pendidikan, riset akademik, dan pengambilan keputusan hukum. Halusinasi—fenomena di mana AI mengarang fakta dengan nada sangat meyakinkan—menjadi penghalang terbesar adopsi enterprise.",
      "Di sinilah arsitektur Retrieval-Augmented Generation (RAG) 2.0 hadir sebagai penyelamat. Dengan mengaitkan setiap token jawaban pada embedding vektor potongan dokumen nyata, sistem dapat memberikan jaminan bahwa apa yang dikatakan model bersumber dari teks yang dapat diverifikasi secara fisik hingga nomor halaman aslinya.",
      "Generasi pertama RAG hanya mencari 3 hingga 5 potongan teks paling mirip menggunakan cosine similarity. Namun, pertanyaan riset tingkat lanjut sering kali menuntut korelasi antar-bab yang terpisah jauh: menghubungkan metodologi di Bab 3 dengan analisis varians statistik di Bab 4, atau membandingkan klausul wanprestasi pada Kontrak Bagian A dengan rincian ganti rugi di Lampiran C.",
      "Knowly AI menerapkan arsitektur Multi-Agent Router yang secara otomatis memecah pertanyaan rumit menjadi sub-pertanyaan terarah, melakukan perankingan ulang (re-ranking), dan menyatukan sitasi halaman ke dalam satu narasi yang kohesif dan dapat diuji silang kapan saja."
    ],
    contentEn: [
      "In recent years, relying on pure Large Language Models (LLMs) without context retrieval has introduced severe hallucination risks in academia, legal analysis, and clinical medicine.",
      "This is where RAG 2.0 architectures step in. By anchoring every token to physical PDF chunks and deterministic page citations, systems ensure zero-hallucination document synthesis.",
      "First-generation RAG merely retrieved 3 to 5 similar text passages. Complex questions require cross-chapter reasoning across hundreds of pages, which multi-agent routers handle seamlessly."
    ],
    category: "ai",
    categoryLabelId: "AI & Riset",
    categoryLabelEn: "AI & Research",
    subtopik: "RAG 2.0",
    author: "Tim Riset Knowly AI",
    role: "AI Research Lead",
    date: "7 Nov 2026",
    readTime: "7 mnt",
    views: "2.4k",
    badge: "Trending #1",
    unggulan: true,
    isTrending: true,
    publishedAt: "2026-11-07T08:00:00Z",
  },
  {
    slug: "menjawab-dilema-halusinasi-llm",
    titleId: "Menjawab Dilema Halusinasi: Standar Emas Sitasi Halaman Terverifikasi",
    titleEn: "Solving the Hallucination Dilemma: The Gold Standard of Verified Page Citations",
    excerptId: "Mengapa para akademisi dan praktisi hukum menolak AI generatif tanpa sitasi, dan bagaimana Knowly AI memvalidasi setiap kutipan langsung ke halaman asli.",
    excerptEn: "Why legal scholars and medical researchers demand rigorous source attribution, and how Knowly AI maps every sentence back to exact PDF pages.",
    contentId: [
      "Bagi seorang peneliti akademis, satu kutipan palsu dalam tesis atau jurnal dapat merusak reputasi ilmiah yang dibangun bertahun-tahun. Ketika model bahasa generatif dilatih untuk selalu tampak meyakinkan, model tersebut sering kali menciptakan judul buku khayalan, nama penulis fiktif, hingga nomor halaman yang tidak pernah ada.",
      "Kunci dari sistem tanya jawab dokumen yang bertanggung jawab adalah tautan sitasi deterministik. Setiap klaim data harus dapat diklik langsung untuk membuka halaman PDF bersangkutan dengan blok teks yang disorot secara otomatis.",
      "Teknologi verifikasi sitasi Knowly AI membandingkan n-gram teks jawaban terhadap korpus asli sebelum jawaban ditampilkan ke pengguna, memastikan tidak ada klaim yang melompat di luar batas bukti faktual."
    ],
    category: "ai",
    categoryLabelId: "AI & Riset",
    categoryLabelEn: "AI & Research",
    subtopik: "Sitasi Akurat",
    author: "Dr. Hendra Wijaya",
    role: "Senior AI Scientist",
    date: "31 Okt 2026",
    readTime: "6 mnt",
    views: "2.9k",
    badge: "Must Read",
    unggulan: false,
    publishedAt: "2026-10-31T08:00:00Z",
  },

  // --- Kategori Mahasiswa & Kuliah ---
  {
    slug: "strategi-belajar-eksponensial-mahasiswa",
    titleId: "5 Strategi Belajar Eksponensial Mahasiswa: Dari Catatan Cornell hingga Flashcard AI",
    titleEn: "5 Exponential Learning Strategies for Students: From Cornell Notes to AI Flashcards",
    excerptId: "Panduan taktis menggunakan active recall, spaced repetition, dan simulasi tanya dosen untuk menguasai materi ujian tanpa sistem kebut semalam.",
    excerptEn: "A tactical guide leveraging active recall, concept maps, and mock defense questions to master high-density academic materials.",
    contentId: [
      "Sistem kebut semalam (SKS) adalah ilusi efisiensi terbesar di dunia perkuliahan. Secara neurosains, informasi yang dipaksa masuk dalam satu malam hanya tersimpan di memori jangka pendek dan menguap lebih dari 80% dalam waktu 48 jam.",
      "Strategi pertama yang terbukti efektif adalah mengubah catatan pasif menjadi active recall. Jangan hanya membaca ulang stabilo warna-warni; buatlah pertanyaan di tepi halaman menggunakan metode Cornell, lalu jawab tanpa mengintip teks utama.",
      "Strategi kedua adalah memanfaatkan spaced repetition dengan interval [GANTI: 1 hari, 3 hari, 7 hari, dan 21 hari]. Ketika digabungkan dengan asisten cerdas yang memecah slide kuliah menjadi flashcard otomatis, waktu belajar mingguan berkurang separuh dengan retensi ganda."
    ],
    category: "student",
    categoryLabelId: "Mahasiswa & Kuliah",
    categoryLabelEn: "Students & Academia",
    subtopik: "Metode Belajar",
    author: "Raditya Pratama",
    role: "Academic Coach",
    date: "4 Nov 2026",
    readTime: "5 mnt",
    views: "3.1k",
    badge: "Hits Kampus",
    unggulan: true,
    isTrending: true,
    publishedAt: "2026-11-04T08:00:00Z",
  },
  {
    slug: "membedah-paper-ilmiah-50-halaman",
    titleId: "Cara Membedah Paper Ilmiah 50 Halaman dalam 10 Menit Tanpa Kehilangan Esensi",
    titleEn: "How to Deconstruct a 50-Page Academic Paper in 10 Minutes Without Losing Essence",
    excerptId: "Langkah terstruktur membaca metodologi, analisis data, grafik statistik, dan keterbatasan riset menggunakan asisten dokumen cerdas.",
    excerptEn: "A step-by-step framework to extract research methodologies, statistical findings, and literature gaps with precision.",
    contentId: [
      "Membaca paper ilmiah dari awal hingga akhir seperti membaca novel adalah kesalahan klasik mahasiswa tingkat akhir. Paper ilmiah dirancang modular, dan Anda harus mengekstraksinya secara strategis.",
      "Mulai dari abstrak dan kesimpulan untuk memahami 'apa yang baru' dan 'apa hasilnya'. Setelah itu, langsung loncat ke tabel dan grafik di bagian hasil sebelum membaca teks pengantar yang panjang.",
      "Gunakan asisten tanya-jawab dokumen untuk langsung menanyakan keterbatasan riset (research limitations) dan celah penelitian (research gap) guna menemukan topik tesis orisinal Anda."
    ],
    category: "student",
    categoryLabelId: "Mahasiswa & Kuliah",
    categoryLabelEn: "Students & Academia",
    subtopik: "Literature Review",
    author: "Anindya Putri",
    role: "Postgraduate Fellow",
    date: "28 Okt 2026",
    readTime: "5 mnt",
    views: "4.2k",
    badge: "Viral",
    unggulan: false,
    publishedAt: "2026-10-28T08:00:00Z",
  },

  // --- Kategori Isu Global & Etika ---
  {
    slug: "kedaulatan-data-ai-perlindungan-dokumen",
    titleId: "Kedaulatan Data AI dan Perlindungan Dokumen Rahasia di Era Cloud Global",
    titleEn: "AI Data Sovereignty and Confidential Document Protection in the Global Cloud Era",
    excerptId: "Bagaimana regulasi privasi data baru dan enkripsi end-to-end memastikan dokumen finansial, hukum, dan penelitian Anda tidak pernah bocor atau dipakai melatih model publik.",
    excerptEn: "Exploring modern zero-retention policies, on-premise vector embeddings, and enterprise security frameworks safeguarding sensitive documents.",
    contentId: [
      "Di tengah maraknya integrasi AI di tempat kerja, kekhawatiran terbesar para pimpinan perusahaan dan konsultan hukum adalah keamanan kekayaan intelektual (IP). Dokumen PDF yang diunggah ke server publik sering kali terancam diserap ke dalam korpus pelatihan model generasi berikutnya.",
      "Kedaulatan data menuntut kebijakan zero-retention yang ketat: dokumen yang dienkripsi dengan standar AES-256 hanya dipecah ke dalam RAM selama proses pembuatan embedding vektor dan tidak boleh diakses oleh pihak ketiga.",
      "Prinsip 'bring your own storage' dan enkripsi tingkat partisi kini menjadi standar de facto bagi aplikasi AI yang menangani laporan keuangan, dokumen kontrak bilateral, dan arsip paten teknologi."
    ],
    category: "global",
    categoryLabelId: "Isu Global & Etika",
    categoryLabelEn: "Global & Ethics",
    subtopik: "Privasi Data",
    author: "Sarah Pranata",
    role: "Data Privacy Strategist",
    date: "5 Nov 2026",
    readTime: "6 mnt",
    views: "1.8k",
    badge: "Hot Issue",
    unggulan: true,
    publishedAt: "2026-11-05T08:00:00Z",
  },

  // --- Kategori Teknologi Masa Depan ---
  {
    slug: "revolusi-hardware-npu-2026",
    titleId: "Era NPU dan AI di Edge: Mengapa Komputasi Dokumen Lokal Kini Super Cepat",
    titleEn: "The NPU & Edge Era: Why Local Document Intelligence is Faster Than Ever",
    excerptId: "Generasi prosesor terbaru kini dilengkapi chip akselerator tensor bawaan, memungkinkan ekstraksi OCR dan perankingan dokumen dalam hitungan milidetik.",
    excerptEn: "How next-gen neural processing units on consumer laptops allow offline OCR, instant vector search, and near-zero latency retrieval.",
    contentId: [
      "Dua tahun lalu, menjalankan model embedding berbobot 500 juta parameter membutuhkan kartu grafis diskrit berkonsumsi daya ratusan watt. Hari ini, Neural Processing Unit (NPU) yang terintegrasi di prosesor laptop mampu mengeksekusi inferensi matriks dengan daya kurang dari 5 watt.",
      "Keuntungan terbesar komputasi edge adalah latensi nol jaringan dan privasi absolut. Dokumen diproses langsung di memori perangkat lokal tanpa satu byte pun data yang harus melintasi kabel internet.",
      "Perpaduan antara WebAssembly, WebGPU, dan akselerasi silikon NPU membuka lembaran baru bagi aplikasi web modern yang memiliki kecepatan setara aplikasi native desktop."
    ],
    category: "tech",
    categoryLabelId: "Teknologi Masa Depan",
    categoryLabelEn: "Future Tech",
    subtopik: "NPU & Edge",
    author: "Budi Santoso",
    role: "Hardware & Systems Architect",
    date: "2 Nov 2026",
    readTime: "8 mnt",
    views: "1.5k",
    badge: "Deep Tech",
    unggulan: true,
    publishedAt: "2026-11-02T08:00:00Z",
  },

  // --- Kategori Baru 1: Tech & Gadget (tech-gadget) ---
  {
    slug: "panduan-memilih-laptop-ai-2026-npu-tops",
    titleId: "Panduan Memilih Laptop AI 2026: Apakah NPU 45+ TOPS Benar-Benar Diperlukan untuk Kerja Harian?",
    titleEn: "2026 AI Laptop Buying Guide: Do You Truly Need a 45+ TOPS NPU for Daily Work?",
    excerptId: "Membedah klaim pemasaran Copilot+ PC dan laptop NPU generasi baru. Simak spesifikasi riil, perbandingan konsumsi baterai, dan apakah layak upgrade sekarang.",
    excerptEn: "Deconstructing Copilot+ PC marketing claims: real-world benchmark metrics, battery performance, and whether upgrading is worth your investment.",
    contentId: [
      "Tahun 2026 menjadi tahun di mana hampir setiap produsen laptop mencantumkan label 'AI Laptop' pada kotak penjualannya. Syarat sertifikasi PC AI mensyaratkan NPU dengan daya komputasi minimal [GANTI: 40 hingga 45 TOPS (Trillion Operations per Second)]. Namun, apa maknanya bagi mahasiswa, pekerja kantoran, dan akademisi?",
      "NPU (Neural Processing Unit) dirancang khusus untuk kalkulasi tensor matematika berulang dengan efisiensi daya luar biasa. Jika sebelumnya proses OCR dokumen 100 halaman menghabiskan 15% baterai lewat CPU, NPU menyelesaikannya dalam beberapa detik dengan konsumsi baterai di bawah [GANTI: 2%].",
      "Apakah Anda harus buru-buru membeli laptop baru seharga Rp[GANTI: 14.500.000 hingga 22.000.000]? Jawabannya: jika beban kerja Anda didominasi mengetik dan browsing biasa, laptop Anda saat ini masih sangat memadai. Namun jika Anda rutin menjalankan transkripsi audio real-time, pencarian dokumen lokal offline, atau rendering video, efisiensi termal NPU memberikan lonjakan daya tahan baterai hingga 18 jam nyata.",
      "Pastikan sebelum membeli, periksa ketersediaan RAM: untuk beban kerja AI modern, RAM minimal yang wajib dipilih adalah 16 GB atau sangat direkomendasikan 32 GB LPDDR5X terintegrasi."
    ],
    contentEn: [
      "In 2026, almost every laptop manufacturer slaps an 'AI Laptop' badge on their boxes, mandating 40+ TOPS NPUs.",
      "The real benefit lies in power efficiency: background OCR and noise cancellation run on low wattage without throttling CPU clock speeds.",
      "Our recommendation: unless you need local offline voice synthesis or large local models, focus on 32GB RAM first before chasing theoretical TOPS numbers."
    ],
    category: "tech-gadget",
    categoryLabelId: "Tech & Gadget",
    categoryLabelEn: "Tech & Gadgets",
    subtopik: "Laptop AI",
    author: "Dimas Arya",
    role: "Gadget & Hardware Reviewer",
    date: "14 Nov 2026",
    readTime: "6 mnt",
    views: "1.9k",
    badge: "Ulasan Pilihan",
    unggulan: true,
    isNew: true,
    publishedAt: "2026-11-14T10:00:00Z",
  },
  {
    slug: "7-ekstensi-browser-wajib-peneliti-mahasiswa",
    titleId: "7 Ekstensi Browser Wajib untuk Menulis Riset dan Cek Sitasi Otomatis",
    titleEn: "7 Must-Have Browser Extensions for Academic Research and Automated Citations",
    excerptId: "Kumpulan ekstensi peramban gratis yang mempermudah download jurnal open-access, format referensi BibTeX/APA dalam satu klik, dan merangkum PDF panjang.",
    excerptEn: "Top free browser extensions for instant open-access journal discovery, one-click APA/BibTeX formatting, and concise PDF extraction.",
    contentId: [
      "Menulis karya ilmiah atau tugas akhir sering kali terhambat bukan karena ide yang buntu, melainkan waktu yang terbuang untuk tugas administratif: menyalin format sitasi, mencari PDF legal tanpa paywall, dan mencatat tautan sumber.",
      "Ekstensi pertama yang wajib dipasang adalah Unpaywall dan Open Access Button, yang secara otomatis mencari versi pracetak resmi berlisensi terbuka di repositori universitas global saat Anda membuka halaman jurnal berbayar.",
      "Untuk manajemen sitasi, ekstensi Zotero Connector dan Mendeley Web Importer memungkinkan impor metadata lengkap—mulai dari DOI, nomor volume, hingga lampiran PDF—hanya dengan satu kali klik dari peramban Anda.",
      "Terakhir, integrasikan ekstensi pembaca dokumen cerdas yang memungkinkan Anda menyorot paragraf dan langsung menanyakan validitas metodologinya tanpa berpindah tab browser."
    ],
    category: "tech-gadget",
    categoryLabelId: "Tech & Gadget",
    categoryLabelEn: "Tech & Gadgets",
    subtopik: "Ekstensi Browser",
    author: "Clara Tanuwidjaja",
    role: "Productivity Specialist",
    date: "12 Nov 2026",
    readTime: "5 mnt",
    views: "2.7k",
    badge: "Tips Produktif",
    unggulan: false,
    isNew: true,
    publishedAt: "2026-11-12T09:00:00Z",
  },
  {
    slug: "cloud-backup-vs-nas-pribadi-dokumen-sensitif",
    titleId: "Cloud Backup vs NAS Pribadi: Mana yang Paling Aman untuk Dokumen Sensitif Anda?",
    titleEn: "Cloud Backup vs Personal NAS: Which is Truly Safer for Sensitive Research Documents?",
    excerptId: "Perbandingan biaya tahunan, risiko ransomware, dan privasi antara layanan cloud komersial dengan Network Attached Storage di rumah.",
    excerptEn: "Cost analysis, ransomware exposure, and privacy comparisons between public cloud providers and self-hosted Network Attached Storage.",
    contentId: [
      "Kehilangan dokumen tesis, data mentah survei, atau laporan keuangan klien karena hard disk rusak adalah mimpi buruk yang dialami ribuan akademisi dan profesional setiap tahunnya. Namun, apakah menaruh seluruh data di cloud komersial adalah solusi mutlak?",
      "Layanan Cloud Backup publik (Google Drive, OneDrive, iCloud) menawarkan kemudahan sinkronisasi instan, tetapi Anda terikat biaya langganan bulanan berulang sekitar Rp[GANTI: 35.000 hingga 150.000/bulan] untuk kapasitas 2 TB, dengan risiko pemindaian privasi otomatis oleh algoritma penyedia.",
      "Di sisi lain, membangun NAS (Network Attached Storage) 2-bay pribadi membutuhkan investasi awal sekitar Rp[GANTI: 4.500.000], tetapi memberikan kepemilikan data fisik 100% tanpa risiko kebocoran cloud pihak ketiga.",
      "Solusi terbaik adalah aturan 3-2-1: simpan 3 salinan data penting, pada 2 media yang berbeda (SSD laptop + NAS lokal), dengan 1 salinan terenkripsi disimpan di cloud terpisah."
    ],
    category: "tech-gadget",
    categoryLabelId: "Tech & Gadget",
    categoryLabelEn: "Tech & Gadgets",
    subtopik: "Cloud Backup",
    author: "Budi Santoso",
    role: "Hardware & Systems Architect",
    date: "10 Nov 2026",
    readTime: "7 mnt",
    views: "1.4k",
    badge: "Panduan Data",
    unggulan: false,
    publishedAt: "2026-11-10T14:00:00Z",
  },

  // --- Kategori Baru 2: Finance & Investasi (finance) ---
  {
    slug: "formula-50-30-20-dana-darurat-fresh-graduate",
    titleId: "Formula 50/30/20 & Dana Darurat: Cara Fresh Graduate Mengatur Gaji Pertama Tanpa Boncos",
    titleEn: "The 50/30/20 Rule & Emergency Fund: How Fresh Graduates Budget Their First Salary",
    excerptId: "Langkah terstruktur mengalokasikan kebutuhan pokok, tabungan masa depan, dan gaya hidup dari gaji pertama, serta cara mengumpulkan dana darurat 3x pengeluaran.",
    excerptEn: "A structured approach to allocate living essentials, investments, and lifestyle funds without living paycheck-to-paycheck.",
    contentId: [
      "Menerima gaji pertama setelah wisuda adalah momen membanggakan. Namun tanpa rencana finansial yang jelas, sindrom 'lifestyle creep' sering kali membuat saldo rekening mendekati nol hanya seminggu setelah tanggal gajian.",
      "Metode klasik yang paling realistis untuk pemula adalah Formula 50/30/20: 50% untuk kebutuhan pokok (kost, makan, transportasi, tagihan), 30% untuk keinginan (ngopi, hiburan, belanja hobi), dan 20% langsung disisihkan ke instrumen tabungan/investasi di awal gajian, bukan dari sisa akhir bulan.",
      "Sebelum tergiur berinvestasi di aset berisiko tinggi seperti saham individual atau crypto, target finansial nomor satu yang wajib dipenuhi adalah Dana Darurat (Emergency Fund). Untuk lajang, siapkan minimal 3 kali rata-rata pengeluaran bulanan. Jika pengeluaran bulanan Anda Rp[GANTI: 3.500.000], maka target dana darurat likuid Anda adalah Rp[GANTI: 10.500.000].",
      "Simpan dana darurat di instrumen yang likuid, aman dari fluktuasi tajam, dan mudah ditarik kapan saja, seperti Reksadana Pasar Uang (RDPU) atau rekening bank digital berbunga kompetitif."
    ],
    contentEn: [
      "Receiving your first paycheck is thrilling, but lifestyle inflation can quickly drain your account before month-end.",
      "The 50/30/20 framework offers an intuitive baseline: 50% necessities, 30% wants, and 20% savings prioritized first.",
      "Always construct a 3-month liquid emergency fund before exposing capital to volatile equities or speculative crypto."
    ],
    category: "finance",
    categoryLabelId: "Finance & Investasi",
    categoryLabelEn: "Finance & Investment",
    subtopik: "Dana Darurat",
    author: "Ahmad Fadhilah, CFP",
    role: "Certified Financial Planner",
    date: "15 Nov 2026",
    readTime: "6 mnt",
    views: "3.8k",
    badge: "Keuangan Sehat",
    unggulan: true,
    isNew: true,
    isTrending: true,
    disclaimer: "Catatan: Bukan saran keuangan. Seluruh informasi disajikan untuk tujuan edukasi dan literasi umum.",
    publishedAt: "2026-11-15T08:00:00Z",
  },
  {
    slug: "reksadana-pasar-uang-vs-sbn-retail-pemula",
    titleId: "Reksadana Pasar Uang vs SBN Retail: Pilihan Investasi Rendah Risiko Terbaik untuk Pemula",
    titleEn: "Money Market Funds vs Retail Sovereign Bonds: Low-Risk Investment Options for Beginners",
    excerptId: "Membandingkan imbal hasil, likuiditas penarikan, jaminan pemerintah, dan modal minimal antara RDPU dan Surat Berharga Negara (ORI & Sukuk).",
    excerptEn: "Comparing yields, liquidity, sovereign backing, and entry capital requirements between money market funds and retail treasury bonds.",
    contentId: [
      "Bagi investor pemula yang baru memulai perjalanan literasi finansial, kekhawatiran modal berkurang (capital loss) sering kali menjadi ketakutan utama. Oleh karena itu, instrumen berpendapatan tetap dengan risiko terukur adalah pijakan pertama yang ideal.",
      "Reksadana Pasar Uang (RDPU) menempatkan dana pada deposito perbankan dan obligasi berjatuh tempo di bawah 1 tahun. Kelebihannya adalah likuiditas harian tanpa denda pencairan, imbal hasil historis sekitar [GANTI: 4.5% hingga 5.8% per tahun] bersih dari pajak, serta modal mulai dari Rp[GANTI: 10.000].",
      "Sementara itu, SBN Retail (seperti ORI atau Sukuk Tabungan) diterbitkan langsung oleh Pemerintah Republik Indonesia dan dijamin undang-undang 100%. SBN menawarkan kupon tetap sekitar [GANTI: 6.25% hingga 6.50% per tahun] dengan tenor 2 hingga 3 tahun, cocok untuk tujuan keuangan jangka menengah.",
      "Strategi cerdas: gunakan RDPU untuk wadah dana darurat yang fleksibel, dan kunci dana tabungan menikah atau DP rumah di SBN retail saat masa penawaran dibuka."
    ],
    category: "finance",
    categoryLabelId: "Finance & Investasi",
    categoryLabelEn: "Finance & Investment",
    subtopik: "Reksadana & SBN",
    author: "Ahmad Fadhilah, CFP",
    role: "Certified Financial Planner",
    date: "11 Nov 2026",
    readTime: "7 mnt",
    views: "2.2k",
    badge: "Investasi Pintar",
    unggulan: false,
    disclaimer: "Catatan: Bukan saran keuangan. Seluruh informasi disajikan untuk tujuan edukasi dan literasi umum.",
    publishedAt: "2026-11-11T11:00:00Z",
  },
  {
    slug: "mengenali-modus-pinjol-ilegal-paylater-trap",
    titleId: "Mengenali Modus Pinjol Ilegal & Jebakan Paylater: Panduan Keamanan Finansial Mahasiswa",
    titleEn: "Spotting Illegal Lending Apps & Paylater Traps: Campus Financial Defense Guide",
    excerptId: "Cara melindungi data pribadi dari jeratan pinjol ilegal, bahaya skor BI Checking/SLIK rusak, dan langkah darurat jika kontak Anda diteror penagih liar.",
    excerptEn: "Safeguard personal data from predatory illegal lenders, protect your credit score (SLIK OJK), and execute crisis response steps.",
    contentId: [
      "Kemudahan verifikasi KTP dalam 5 menit di aplikasi fintech telah menjadi pisau bermata dua. Ribuan mahasiswa dan pekerja muda terjerat lingkaran gali-lubang tutup-lubang karena tergiur gaya hidup konsumtif lewat fitur paylater dan pinjaman online tidak berizin.",
      "Pinjol ilegal memiliki ciri khas mencolok: meminta izin akses kontak, galeri foto, dan mikrofon ponsel (melebihi standar resmi OJK yang hanya mengizinkan Kamera, Mikrofon, dan Lokasi/CAMILAN). Bunga pinjol ilegal juga sering kali dipatok di atas [GANTI: 1% per hari] tanpa batas maksimum transparan.",
      "Dampak paling fatal dari gagal bayar bukan hanya teror telepon, melainkan catatan merah di Sistem Layanan Informasi Keuangan (SLIK OJK). Skor kredit buruk akan membuat Anda otomatis ditolak saat melamar kerja di BUMN/perbankan atau mengajukan KPR di masa depan.",
      "Jika Anda atau rekan Anda terlanjur menjadi korban: segera amankan bukti ancaman, hubungi kontak resmi Satgas Pasti OJK di nomor 157 atau WhatsApp resmi [GANTI: 081-157-157-157], dan laporkan ke pihak kepolisian."
    ],
    category: "finance",
    categoryLabelId: "Finance & Investasi",
    categoryLabelEn: "Finance & Investment",
    subtopik: "Fintech & Pinjol",
    author: "Nadia Kusuma, S.H.",
    role: "Consumer Protection Advocate",
    date: "8 Nov 2026",
    readTime: "6 mnt",
    views: "4.5k",
    badge: "Waspada Finansial",
    unggulan: false,
    disclaimer: "Catatan: Bukan saran keuangan. Seluruh informasi disajikan untuk tujuan edukasi dan literasi umum.",
    publishedAt: "2026-11-08T07:30:00Z",
  },

  // --- Kategori Baru 3: Edukasi & Skill (edukasi) ---
  {
    slug: "bedah-essay-riset-proposal-beasiswa-lpdp",
    titleId: "Bedah Essay dan Riset Proposal Beasiswa LPDP: Pola Penulisan yang Lolos Seleksi Substantif",
    titleEn: "Deconstructing LPDP Scholarship Essays: Proven Frameworks That Pass Substantive Review",
    excerptId: "Analisis struktur essay kontribusi untuk Indonesia, cara menyusun proposal riset yang realistis, dan simulasi pertanyaan wawancara interviewer akademik.",
    excerptEn: "Breakdown of the national contribution essay structure, research proposal feasibility, and mock academic interview defense.",
    contentId: [
      "Setiap tahunnya, puluhan ribu sarjana bersaing memperebutkan kuota beasiswa LPDP sekitar [GANTI: 3.500 hingga 4.000 awardee]. Dari data seleksi, lebih dari 65% kandidat gugur pada tahap evaluasi substantif karena essay kontribusi yang terlalu klise dan abstrak.",
      "Reviewer LPDP mencari tiga hal utama: rekam jejak masalah (problem statement) yang didukung data statistik valid, solusi konkret yang dapat dieksekusi dalam [GANTI: 5 hingga 10 tahun] pasca-studi, dan korelasi logis mengapa universitas serta jurusan yang dipilih mutlak diperlukan untuk mewujudkan solusi tersebut.",
      "Hindari kalimat retoris seperti 'Saya ingin memajukan pendidikan Indonesia'. Gantilah dengan target kuantitatif spesifik: 'Melalui riset pemrosesan bahasa alami di University of Edinburgh, saya akan mengembangkan modul RAG berbiaya rendah untuk 120 sekolah vokasi di wilayah 3T.'",
      "Gunakan alat analisis dokumen untuk memvalidasi setiap sitasi jurnal internasional dalam proposal riset Anda agar siap diuji pada sesi tanya jawab dengan profesor penilai."
    ],
    category: "edukasi",
    categoryLabelId: "Edukasi & Skill",
    categoryLabelEn: "Education & Skills",
    subtopik: "Beasiswa LPDP",
    author: "Prasetyo Utomo, Ph.D.",
    role: "LPDP Awardee & Research Mentor",
    date: "16 Nov 2026",
    readTime: "8 mnt",
    views: "5.1k",
    badge: "Panduan Beasiswa",
    unggulan: true,
    isNew: true,
    isTrending: true,
    publishedAt: "2026-11-16T06:00:00Z",
  },
  {
    slug: "kombinasi-active-recall-pomodoro-selesaikan-skripsi",
    titleId: "Kombinasi Active Recall & Pomodoro 2.0: Cara Selesaikan Bab 4 & 5 Skripsi Tanpa Prokrastinasi",
    titleEn: "Active Recall & Pomodoro 2.0: Completing Thesis Chapters 4 & 5 Without Procrastination",
    excerptId: "Teknik membagi penulisan analisis data ke dalam sprint fokus 50 menit, trik menyusun narasi pembahasan temuan, dan mitigasi writer's block.",
    excerptEn: "Chunking statistical analysis into 50-minute focus sprints, crafting discussion narratives, and systematically overcoming writer's block.",
    contentId: [
      "Bab 4 (Hasil dan Pembahasan) dan Bab 5 (Kesimpulan) sering kali menjadi batu sandungan utama yang menunda kelulusan mahasiswa selama berbulan-bulan. Masalahnya bukan kekurangan data, melainkan kebingungan menyusun benang merah narasi ilmiah dari puluhan tabel statistik.",
      "Gunakan teknik Pomodoro 2.0 (50 menit kerja mendalam, 10 menit istirahat penuh). Jangan mulai dengan menulis paragraf pembuka; mulailah dengan mengisi tabel ringkasan data, lalu buat 3 poin temuan utama yang menjawab rumusan masalah.",
      "Terapkan active recall saat menyusun pembahasan: tanyakan 'Mengapa angka ini naik dibandingkan riset tahun 2022?' dan 'Teori apa di Bab 2 yang membenarkan anomali ini?'. Dengan memposisikan diri sebagai penguji skeptis, draf Anda akan memiliki argumentasi yang solid dan minim revisi dosen."
    ],
    category: "edukasi",
    categoryLabelId: "Edukasi & Skill",
    categoryLabelEn: "Education & Skills",
    subtopik: "Active Learning",
    author: "Dr. Hendra Wijaya",
    role: "Senior AI Scientist",
    date: "13 Nov 2026",
    readTime: "6 mnt",
    views: "3.3k",
    badge: "Solusi Skripsi",
    unggulan: false,
    isNew: true,
    publishedAt: "2026-11-13T12:00:00Z",
  },
  {
    slug: "5-high-income-digital-skills-2026",
    titleId: "5 High-Income Digital Skills 2026 yang Tidak Tergantikan oleh Otomasi AI",
    titleEn: "5 High-Income Digital Skills in 2026 That AI Automation Cannot Easily Replace",
    excerptId: "Dari AI Context Engineering hingga Data Storytelling: keahlian multidisiplin dengan permintaan industri tertinggi bagi talenta muda.",
    excerptEn: "From AI Context Engineering to Data Storytelling: multidisciplinary competencies commanding top market compensation in 2026.",
    contentId: [
      "Kemajuan model kecerdasan buatan telah mengotomatisasi penulisan kode boilerplate dan pembuatan draf konten dasar. Namun, otomatisasi ini justru melipatgandakan nilai para profesional yang memiliki keahlian evaluasi tingkat tinggi (high-order cognitive skills).",
      "Skill nomor satu adalah Context & RAG Architecture: kemampuan merancang pipeline data dokumen yang aman, memilih embedding yang tepat, dan mengevaluasi akurasi jawaban AI.",
      "Skill nomor dua adalah Data Storytelling: kemampuan menerjemahkan jutaan baris data kuantitatif menjadi narasi bisnis yang meyakinkan para pemangku kepentingan C-level.",
      "Skill ketiga hingga kelima meliputi AI Ethics & Compliance, Prompt System Security, dan Complex Problem Deconstruction. Menguasai irisan antara pemahaman teknologi dan empati manusia adalah benteng karier terbaik Anda di dekade mendatang."
    ],
    category: "edukasi",
    categoryLabelId: "Edukasi & Skill",
    categoryLabelEn: "Education & Skills",
    subtopik: "Digital Skills",
    author: "Raditya Pratama",
    role: "Academic Coach",
    date: "9 Nov 2026",
    readTime: "7 mnt",
    views: "4.7k",
    badge: "Skill Masa Depan",
    unggulan: false,
    publishedAt: "2026-11-09T08:00:00Z",
  },
];
