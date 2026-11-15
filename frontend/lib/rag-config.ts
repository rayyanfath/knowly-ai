/**
 * Konfigurasi RAG & Pemrosesan Vektor Knowly AI
 * Sumber tunggal untuk parameter teknis pipeline retrieval-augmented generation.
 */

export const RAG_CONFIG = {
  embeddingModel: "all-MiniLM-L6-v2",
  embeddingModelFull: "SentenceTransformers (all-MiniLM-L6-v2)",
  embeddingProvider: "SentenceTransformers (HuggingFace)",
  vectorDimension: 384,
  vectorDatabase: "pgvector HNSW index di Supabase",
  chunkSizeWords: 400,
  chunkOverlapWords: 80,
  chunkSizeLabel: "400 kata / 80 tumpang tindih",
  chunkDescription: "Optimal untuk pemisahan halaman PDF dan mempertahankan konteks batas",
  similarityMetric: "Cosine",
  similarityMetricFull: "Cosine Similarity (<=>)",
  similarityDescription: "Metode perhitungan sudut semantik antar representasi vektor embedding",
  retrievalTopK: "Top-5",
  retrievalTopKNumber: 5,
  retrievalDescription: "Jumlah potongan dokumen paling relevan yang dikirim ke LLM per pertanyaan",
  maxFileSizeMb: 50,
  maxPagesPerPdf: 100,
  tokensPerPageEstimate: 500,
  maxRagContextTokens: 2000,
} as const;
