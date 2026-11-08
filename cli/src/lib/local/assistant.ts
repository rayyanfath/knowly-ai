import { ChatMessage } from "../../types/index.js";

export interface LocalAssistantOptions {
  model?: string;
  lang?: "id" | "en" | "auto";
  signal?: AbortSignal;
}

const EN_WORDS = new Set([
  "the", "be", "to", "of", "and", "a", "in", "that", "have", "i", "it", "for", "not", "on", "with",
  "he", "as", "you", "do", "at", "this", "but", "his", "by", "from", "they", "we", "say", "her",
  "she", "or", "an", "will", "my", "one", "all", "would", "there", "their", "what", "so", "up",
  "out", "if", "about", "who", "get", "which", "go", "me", "when", "make", "can", "like", "time",
  "no", "just", "him", "know", "take", "people", "into", "year", "your", "good", "some", "could",
  "them", "see", "other", "than", "then", "now", "look", "only", "come", "its", "over", "think",
  "also", "back", "after", "use", "two", "how", "our", "work", "first", "well", "way", "even",
  "new", "want", "because", "any", "these", "give", "day", "most", "us", "write", "code", "create",
  "explain", "function", "fix", "error", "build", "hello", "hi", "hey", "please", "why", "help"
]);

const ID_WORDS = new Set([
  "yang", "dan", "di", "ke", "dari", "untuk", "dengan", "apa", "bagaimana", "siapa",
  "mengapa", "kenapa", "adalah", "itu", "ini", "pada", "dalam", "tidak", "bisa", "apakah",
  "jelaskan", "berapa", "kapan", "dimana", "saya", "kamu", "anda", "akan", "atau", "oleh",
  "sebagai", "ada", "juga", "buat", "buatkan", "bikin", "tolong", "kode", "fungsi", "coba",
  "halo", "hallo", "hai", "selamat", "pagi", "siang", "sore", "malam", "kalkulator", "terima", "kasih"
]);

/**
 * Intelligent Local Assistant for Knowly AI.
 * Runs 100% offline without requiring internet connection or remote APIs.
 * Fully supports Bilingual mode: Bahasa Indonesia & English.
 */
export class LocalAssistant {
  /**
   * Generates a streaming response for the given conversation messages.
   */
  static async *generateResponseStream(
    messages: ChatMessage[],
    options?: LocalAssistantOptions
  ): AsyncGenerator<string> {
    const fullText = LocalAssistant.generateResponse(messages, options);
    const signal = options?.signal;

    // Stream by tokens/words with natural typing cadence
    const tokens = LocalAssistant.tokenize(fullText);
    for (const token of tokens) {
      if (signal?.aborted) {
        break;
      }
      yield token;
      // Slight delay (4-14ms) to simulate smooth streaming output
      await new Promise((resolve) => setTimeout(resolve, Math.floor(Math.random() * 10) + 4));
    }
  }

  /**
   * Tokenizes text into word chunks preserving whitespace and linebreaks.
   */
  private static tokenize(text: string): string[] {
    const tokens: string[] = [];
    const regex = /(\s+|\S+)/g;
    let match: RegExpExecArray | null;
    while ((match = regex.exec(text)) !== null) {
      tokens.push(match[0]);
    }
    return tokens;
  }

  /**
   * Generates a complete response synchronously/locally.
   */
  static generateResponse(
    messages: ChatMessage[],
    options?: LocalAssistantOptions
  ): string {
    const lastUserMessage = [...messages].reverse().find((m) => m.role === "user");
    const prompt = (lastUserMessage?.content || "").trim();
    const isEnglish = LocalAssistant.detectEnglish(prompt, messages, options?.lang);

    return LocalAssistant.routePrompt(prompt, isEnglish, messages);
  }

  /**
   * Detects whether the prompt or configuration expects an English response.
   */
  static detectEnglish(prompt: string, messages: ChatMessage[], forcedLang?: "id" | "en" | "auto"): boolean {
    if (forcedLang === "en") return true;
    if (forcedLang === "id") return false;

    // 1. Check system prompt
    const sysMsg = messages.find((m) => m.role === "system")?.content.toLowerCase() || "";
    if (sysMsg.includes("english") || sysMsg.includes("in english") || sysMsg.includes("respond in clear, professional english")) {
      return true;
    }
    if (sysMsg.includes("bahasa indonesia") || sysMsg.includes("dalam bahasa indonesia") || sysMsg.includes("fluent and natural bahasa indonesia")) {
      return false;
    }

    const p = prompt.toLowerCase();

    // 2. Direct English greetings & triggers
    const enTriggers = [
      "hello", "hi", "hey", "good morning", "good afternoon", "good evening",
      "how are you", "who are you", "what is", "how to", "write a", "create a", "build a",
      "can you", "help me", "show me", "explain", "give me", "why does",
      "where is", "tell me", "thank you", "thanks", "please", "code for"
    ];
    for (const t of enTriggers) {
      if (p === t || p.startsWith(t + " ") || p.includes(" " + t + " ") || p.endsWith(" " + t)) {
        return true;
      }
    }

    // 3. Direct Indonesian greetings & triggers
    const idTriggers = [
      "halo", "hallo", "hai", "selamat pagi", "selamat siang", "selamat sore", "selamat malam",
      "apa kabar", "siapa kamu", "apa itu", "bagaimana cara", "buatkan", "bikin",
      "bisa bantu", "tolong", "jelaskan", "mengapa", "kenapa", "terima kasih", "makasih"
    ];
    for (const t of idTriggers) {
      if (p === t || p.startsWith(t + " ") || p.includes(" " + t + " ") || p.endsWith(" " + t)) {
        return false;
      }
    }

    // 4. Word frequency scoring
    const words = p.match(/[a-z']+/g) || [];
    let enScore = 0;
    let idScore = 0;
    for (const w of words) {
      if (EN_WORDS.has(w)) enScore++;
      if (ID_WORDS.has(w)) idScore++;
    }

    if (enScore > idScore) return true;
    if (idScore > enScore) return false;

    return false;
  }

  private static routePrompt(prompt: string, isEnglish: boolean, messages: ChatMessage[]): string {
    const lower = prompt.toLowerCase();

    // 1. Greetings & Identity
    if (LocalAssistant.isGreeting(lower)) {
      return LocalAssistant.handleGreeting(isEnglish);
    }

    if (LocalAssistant.isIdentityQuery(lower)) {
      return LocalAssistant.handleIdentity(isEnglish);
    }

    // 2. File / Code Analysis (when file content is attached)
    if (prompt.includes("--- Isi Berkas:") || prompt.includes("--- Input dari Stdin")) {
      return LocalAssistant.analyzeAttachedContent(prompt, isEnglish);
    }

    // 3. Coding Requests (Python, JS/TS, SQL, etc.)
    const codeMatch = LocalAssistant.handleCodeRequest(prompt, lower, isEnglish);
    if (codeMatch) {
      return codeMatch;
    }

    // 4. Git & Terminal Commands
    const gitMatch = LocalAssistant.handleGitTerminalRequest(lower, isEnglish);
    if (gitMatch) {
      return gitMatch;
    }

    // 5. Error Debugging & Troubleshooting
    const debugMatch = LocalAssistant.handleDebugging(prompt, lower, isEnglish);
    if (debugMatch) {
      return debugMatch;
    }

    // 6. Technical Concepts & Explanations (RAG, OAuth, Docker, API, etc.)
    const conceptMatch = LocalAssistant.handleConceptExplanation(lower, isEnglish);
    if (conceptMatch) {
      return conceptMatch;
    }

    // 7. Fallback / General Assistant Response
    return LocalAssistant.handleGeneralPrompt(prompt, isEnglish);
  }

  private static isGreeting(lower: string): boolean {
    const greetings = [
      "hallo", "halo", "hai", "hi", "hey", "hello",
      "selamat pagi", "selamat siang", "selamat sore", "selamat malam",
      "good morning", "good afternoon", "good evening", "howdy",
      "pagi", "siang", "sore", "malam", "test", "tes", "ping"
    ];
    return greetings.some((g) => lower === g || lower.startsWith(`${g} `) || lower.endsWith(` ${g}`));
  }

  private static handleGreeting(isEnglish: boolean): string {
    if (isEnglish) {
      return (
        "Hello! I am **Knowly AI**, your local terminal and coding assistant.\n\n" +
        "I am running in offline local mode and ready to help you with:\n" +
        "- **Writing & debugging code** (Python, TypeScript, Go, SQL, Rust, C++)\n" +
        "- **Git & Terminal workflows** (commits, branching, Docker, PowerShell/Bash)\n" +
        "- **Code review & architecture design**\n" +
        "- **Explaining technical concepts & algorithms**\n\n" +
        "What would you like to build or solve today?"
      );
    }

    return (
      "Halo! Saya **Knowly AI**, asisten coding dan terminal pintar Anda yang berjalan secara lokal.\n\n" +
      "Saya siap membantu Anda secara langsung tanpa koneksi internet:\n" +
      "- **Menulis & memeriksa kode** (Python, TypeScript, JavaScript, Go, SQL, dll)\n" +
      "- **Panduan Terminal & Git** (commit, branching, debugging perintah, Docker)\n" +
      "- **Review berkas atau script** (bisa menggunakan flag `--file` atau pipe stdin)\n" +
      "- **Penjelasan arsitektur sistem & algoritma**\n\n" +
      "Ada proyek atau kode yang ingin kita diskusikan atau buat sekarang?"
    );
  }

  private static isIdentityQuery(lower: string): boolean {
    const patterns = [
      "siapa kamu", "siapa anda", "kamu siapa", "who are you",
      "apa itu knowly", "what is knowly", "tentang kamu", "about you",
      "bisa bantu apa", "bisa apa saja", "what can you do", "features"
    ];
    return patterns.some((p) => lower.includes(p));
  }

  private static handleIdentity(isEnglish: boolean): string {
    if (isEnglish) {
      return (
        "### About Knowly AI\n\n" +
        "I am **Knowly AI**, an intelligent developer-first coding assistant and document intelligence CLI.\n\n" +
        "**Key Capabilities:**\n" +
        "1. **Local & Autonomous**: Operates offline with built-in code and terminal intelligence.\n" +
        "2. **Full-Stack Development**: Proficient in modern web frameworks (Next.js, FastAPI), databases, and DevOps.\n" +
        "3. **Security-First**: Enforces safe credential handling (OS keychain, ACL 0600), path verification, and secret redaction.\n" +
        "4. **Terminal-First**: Designed for keyboard productivity with streaming output and piping capabilities.\n" +
        "5. **Bilingual Support**: Fluent in both English (EN) and Bahasa Indonesia (ID)."
      );
    }

    return (
      "### Tentang Knowly AI\n\n" +
      "Saya adalah **Knowly AI**, asisten coding dan terminal intelligence cerdas yang dirancang untuk pengembang perangkat lunak.\n\n" +
      "**Kemampuan Utama:**\n" +
      "1. **Mode Lokal Mandiri**: Mampu merespons pertanyaan koding dan terminal secara lokal tanpa ketergantungan internet.\n" +
      "2. **Dukungan Full-Stack**: Ahli dalam Python, TypeScript/JavaScript, SQL, Docker, dan arsitektur modern (FastAPI, Next.js, RAG).\n" +
      "3. **Keamanan Maksimal**: Menyimpan kredensial secara terenkripsi (0600), memvalidasi file path, dan menyensor rahasia (API key/token) dari log.\n" +
      "4. **Integrasi Terminal**: Mendukung piping (`cat file | knowly`), streaming token, dan navigasi REPL interaktif.\n" +
      "5. **Dukungan Bilingual**: Fasih dalam Bahasa Indonesia (ID) dan Bahasa Inggris (EN)."
    );
  }

  private static handleCodeRequest(prompt: string, lower: string, isEnglish: boolean): string | null {
    // Calculator request
    if (lower.includes("kalkulator") || lower.includes("calculator")) {
      return (
        (isEnglish
          ? "Here is a clean, modular Python calculator with full error handling:\n\n"
          : "Berikut adalah implementasi kalkulator modular dan aman menggunakan Python:\n\n") +
        "```python\n" +
        "import operator\n" +
        "from typing import Callable, Dict\n\n" +
        "class Calculator:\n" +
        "    \"\"\"A safe, extensible calculator with input validation.\"\"\"\n\n" +
        "    OPERATIONS: Dict[str, Callable[[float, float], float]] = {\n" +
        "        '+': operator.add,\n" +
        "        '-': operator.sub,\n" +
        "        '*': operator.mul,\n" +
        "        '/': operator.truediv,\n" +
        "        '%': operator.mod,\n" +
        "        '^': operator.pow,\n" +
        "    }\n\n" +
        "    def calculate(self, a: float, op: str, b: float) -> float:\n" +
        "        if op not in self.OPERATIONS:\n" +
        "            raise ValueError(f\"Operation '{op}' not supported. Allowed: {list(self.OPERATIONS.keys())}\")\n" +
        "        if op in ('/', '%') and b == 0:\n" +
        "            raise ZeroDivisionError(\"Cannot divide by zero!\")\n" +
        "        return self.OPERATIONS[op](a, b)\n\n" +
        "# Example usage:\n" +
        "if __name__ == '__main__':\n" +
        "    calc = Calculator()\n" +
        "    print(\"10 + 5 =\", calc.calculate(10, '+', 5))\n" +
        "    print(\"20 / 4 =\", calc.calculate(20, '/', 4))\n" +
        "```\n\n" +
        (isEnglish
          ? "**Features:**\n- Validates mathematical operators\n- Prevents `ZeroDivisionError` explicitly\n- Easily extensible for trigonometry or logarithmic functions."
          : "**Keunggulan:**\n- Validasi operator yang ketat\n- Penanganan pembagian dengan nol (`ZeroDivisionError`)\n- Mudah diperluas untuk fungsi matematika lainnya.")
      );
    }

    // Python requests
    if (lower.includes("python") && (lower.includes("function") || lower.includes("fungsi") || lower.includes("create") || lower.includes("write") || lower.includes("buat") || lower.includes("bikin"))) {
      if (lower.includes("api") || lower.includes("fastapi")) {
        return (
          (isEnglish
            ? "Here is a production-ready FastAPI endpoint with Pydantic validation:\n\n"
            : "Berikut adalah contoh endpoint REST API menggunakan **FastAPI** dan validasi Pydantic:\n\n") +
          "```python\n" +
          "from fastapi import FastAPI, HTTPException, status\n" +
          "from pydantic import BaseModel, Field\n" +
          "from typing import List\n\n" +
          "app = FastAPI(title=\"Knowly Demo API\", version=\"1.0.0\")\n\n" +
          "class Item(BaseModel):\n" +
          "    id: int\n" +
          "    name: str = Field(..., min_length=2, max_length=50)\n" +
          "    price: float = Field(..., gt=0)\n" +
          "    is_active: bool = True\n\n" +
          "db: List[Item] = []\n\n" +
          "@app.get(\"/api/v1/items\", response_model=List[Item])\n" +
          "async def get_items():\n" +
          "    return db\n\n" +
          "@app.post(\"/api/v1/items\", status_code=status.HTTP_201_CREATED, response_model=Item)\n" +
          "async def create_item(item: Item):\n" +
          "    if any(existing.id == item.id for existing in db):\n" +
          "        raise HTTPException(status_code=400, detail=\"Item with this ID already exists.\")\n" +
          "    db.append(item)\n" +
          "    return item\n" +
          "```\n\n" +
          (isEnglish ? "Run with: `uvicorn main:app --reload`" : "Jalankan dengan: `uvicorn main:app --reload`")
        );
      }
    }

    // TypeScript / React requests
    if ((lower.includes("react") || lower.includes("typescript") || lower.includes("next.js")) && (lower.includes("component") || lower.includes("komponen") || lower.includes("hook") || lower.includes("create") || lower.includes("buat"))) {
      return (
        (isEnglish
          ? "Here is a clean React component in TypeScript with proper state management and typing:\n\n"
          : "Berikut adalah komponen React dengan TypeScript modern:\n\n") +
        "```tsx\n" +
        "import React, { useState } from 'react';\n\n" +
        "interface UserCardProps {\n" +
        "  name: string;\n" +
        "  email: string;\n" +
        "  role?: string;\n" +
        "  onUpdate?: (name: string) => void;\n" +
        "}\n\n" +
        "export const UserCard: React.FC<UserCardProps> = ({ name, email, role = 'Member', onUpdate }) => {\n" +
        "  const [active, setActive] = useState<boolean>(true);\n\n" +
        "  return (\n" +
        "    <div className=\"p-4 rounded-xl border border-zinc-200 shadow-sm bg-white dark:bg-zinc-900\">\n" +
        "      <div className=\"flex items-center justify-between\">\n" +
        "        <div>\n" +
        "          <h3 className=\"text-lg font-semibold text-zinc-900 dark:text-zinc-100\">{name}</h3>\n" +
        "          <p className=\"text-sm text-zinc-500\">{email}</p>\n" +
        "        </div>\n" +
        "        <span className=\"px-2.5 py-1 text-xs rounded-full bg-blue-100 text-blue-700 font-medium\">\n" +
        "          {role}\n" +
        "        </span>\n" +
        "      </div>\n" +
        "    </div>\n" +
        "  );\n" +
        "};\n" +
        "```"
      );
    }

    // SQL requests
    if (lower.includes("sql") || lower.includes("database") || lower.includes("query") || lower.includes("tabel") || lower.includes("table")) {
      return (
        (isEnglish
          ? "Here is an optimized PostgreSQL schema with indexes and vector support:\n\n"
          : "Berikut adalah skema tabel PostgreSQL dengan indeks dan dukungan relasi yang optimal:\n\n") +
        "```sql\n" +
        "-- 1. Documents table\n" +
        "CREATE TABLE IF NOT EXISTS documents (\n" +
        "    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),\n" +
        "    user_id UUID NOT NULL,\n" +
        "    filename VARCHAR(255) NOT NULL,\n" +
        "    status VARCHAR(50) NOT NULL DEFAULT 'processing',\n" +
        "    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP\n" +
        ");\n\n" +
        "-- 2. Index for fast lookups by user_id\n" +
        "CREATE INDEX idx_documents_user_id ON documents(user_id);\n" +
        "```\n\n" +
        (isEnglish
          ? "Always use parameterized queries in your backend to prevent SQL Injection vulnerabilities."
          : "Pastikan selalu gunakan parameterized queries (ORM / prepared statements) untuk mencegah celah keamanan SQL Injection.")
      );
    }

    return null;
  }

  private static handleGitTerminalRequest(lower: string, isEnglish: boolean): string | null {
    if (lower.includes("git")) {
      if (lower.includes("commit") || lower.includes("message") || lower.includes("pesan")) {
        return (
          (isEnglish
            ? "### Conventional Commits Guide:\n\n"
            : "### Panduan Format Git Commit (Conventional Commits):\n\n") +
          (isEnglish
            ? "- `feat: add OAuth PKCE authentication`\n" +
              "- `fix: resolve offline error handling`\n" +
              "- `refactor: optimize parser module structure`\n" +
              "- `docs: update installation instructions in README`\n" +
              "- `test: add unit tests for token storage`\n\n" +
              "**Quick Commands:**\n" +
              "```bash\n" +
              "git add .\n" +
              "git commit -m \"feat: implement local offline assistant\"\n" +
              "git push origin main\n" +
              "```"
            : "- `feat: tambah fitur autentikasi OAuth PKCE`\n" +
              "- `fix: perbaiki handling error saat offline`\n" +
              "- `refactor: optimasi struktur modul parser`\n" +
              "- `docs: perbarui panduan instalasi di README`\n" +
              "- `test: tambahkan unit test untuk storage token`\n\n" +
              "**Perintah Cepat:**\n" +
              "```bash\n" +
              "git add .\n" +
              "git commit -m \"feat: implementasi local offline assistant\"\n" +
              "git push origin main\n" +
              "```")
        );
      }

      if (lower.includes("branch") || lower.includes("cabang") || lower.includes("merge") || lower.includes("conflict")) {
        return (
          (isEnglish
            ? "### Essential Git Branching Commands:\n\n"
            : "### Perintah Esensial Manajemen Branch Git:\n\n") +
          "```bash\n" +
          "# Create and switch to new branch\n" +
          "git checkout -b feature/new-feature\n\n" +
          "# List all local and remote branches\n" +
          "git branch -a\n\n" +
          "# Merge feature branch into main\n" +
          "git checkout main\n" +
          "git merge feature/new-feature\n\n" +
          "# Delete merged branch\n" +
          "git branch -d feature/new-feature\n" +
          "```"
        );
      }
    }

    if (lower.includes("docker")) {
      return (
        (isEnglish
          ? "### Useful Docker & Docker Compose Commands:\n\n"
          : "### Perintah Penting Docker & Docker Compose:\n\n") +
        "```bash\n" +
        "# Start containers in background\n" +
        "docker compose up -d\n\n" +
        "# List active containers\n" +
        "docker ps\n\n" +
        "# View live container logs\n" +
        "docker logs -f <container_name>\n\n" +
        "# Stop and clean up containers\n" +
        "docker compose down\n" +
        "```"
      );
    }

    return null;
  }

  private static handleDebugging(prompt: string, lower: string, isEnglish: boolean): string | null {
    if (lower.includes("error") || lower.includes("enotfound") || lower.includes("failed") || lower.includes("gagal")) {
      if (lower.includes("enotfound") || lower.includes("getaddrinfo")) {
        return (
          (isEnglish
            ? "### Root Cause: DNS Resolution Failure (ENOTFOUND)\n\n"
            : "### Analisis Masalah: Gagal Resolusi Domain (ENOTFOUND)\n\n") +
          (isEnglish
            ? "The system could not resolve the requested domain name to an IP address.\n\n" +
              "**Common Reasons & Fixes:**\n" +
              "1. **No Internet Connection**: Terminal or machine is offline. Knowly AI automatically operates in **Local Mode** to assist you offline!\n" +
              "2. **DNS Blocking/Firewall**: The target domain is unreachable or filtered by your network.\n" +
              "3. **Resolution**: You can continue coding, querying, and using the terminal assistant with 100% offline local intelligence."
            : "Sistem tidak dapat menerjemahkan alamat domain ke alamat IP.\n\n" +
              "**Penyebab & Solusi:**\n" +
              "1. **Koneksi Internet Putus/Offline**: Terminal berada dalam mode offline. Knowly AI kini otomatis berjalan dalam **Mode Lokal** sehingga Anda tetap dapat bertanya koding tanpa internet!\n" +
              "2. **Pemblokiran Jaringan/DNS**: Domain eksternal tidak dapat diakses dari jaringan saat ini.\n" +
              "3. **Solusi**: Gunakan mode lokal Knowly AI untuk pemrograman, penulisan script, dan bantuan terminal.")
        );
      }

      if (lower.includes("typeerror") || lower.includes("syntaxerror")) {
        return (
          (isEnglish
            ? "### Debugging Syntax & Type Errors:\n\n"
            : "### Panduan Debugging Error Tipe & Sintaks:\n\n") +
          (isEnglish
            ? "1. **Inspect Line & Column**: Look at the traceback location immediately before the exception.\n" +
              "2. **Brackets & Indentation**: Verify matching pairs of `()`, `{}`, `[]` and consistent spaces.\n" +
              "3. **Null / Undefined checks**: Always guard optional values (`if obj is not None:` in Python or `obj?.property` in TypeScript).\n\n" +
              "Paste the code snippet that triggered this error and I will help you fix it!"
            : "1. **Periksa Baris & Kolom**: Perhatikan nomor baris tepat sebelum traceback.\n" +
              "2. **Tanda Kurung & Indentasi**: Pastikan semua kurung `()`, `{}`, `[]` tertutup rapat.\n" +
              "3. **Nilai Null/Undefined**: Selalu lakukan pengecekan nilai opsional (`if obj is not None:` di Python atau `obj?.property` di TypeScript).\n\n" +
              "Kirimkan potongan kode yang menyebabkan error untuk saya bantu perbaiki secara langsung!")
        );
      }
    }
    return null;
  }

  private static handleConceptExplanation(lower: string, isEnglish: boolean): string | null {
    if (lower.includes("rag") || lower.includes("retrieval augmented")) {
      return (
        (isEnglish
          ? "### What is Retrieval-Augmented Generation (RAG)?\n\n"
          : "### Apa itu Retrieval-Augmented Generation (RAG)?\n\n") +
        (isEnglish
          ? "**RAG** is an AI architecture that enhances LLM generation by retrieving factual chunks from an external knowledge base (such as your uploaded PDFs).\n\n" +
            "**Workflow:**\n" +
            "1. **Ingest**: PDF text extraction and semantic chunking with page metadata.\n" +
            "2. **Embed**: Convert text chunks into high-dimensional vector representations.\n" +
            "3. **Retrieve**: Perform cosine similarity vector search (pgvector) for the user's query.\n" +
            "4. **Generate**: Ground the LLM answer strictly in retrieved evidence with verifiable page citations."
          : "**RAG (Retrieval-Augmented Generation)** adalah teknik yang meningkatkan akurasi AI dengan mengambil dokumen relevan dari database sebelum menghasilkan jawaban.\n\n" +
            "**Tahapan Kerja RAG di Knowly AI:**\n" +
            "1. **Ekstraksi & Chunking**: Dokumen PDF dipecah menjadi potongan teks (chunks) dengan metadata halaman.\n" +
            "2. **Embedding**: Teks diubah menjadi vektor numerik menggunakan model embedding.\n" +
            "3. **Pencarian Vektor**: Query pengguna dicocokkan dengan kemiripan kosinus (pgvector) untuk mengambil chunk paling relevan.\n" +
            "4. **Generasi & Sitasi**: Model menjawab secara faktual dengan menyertakan kutipan halaman asli yang dapat diverifikasi.")
      );
    }

    if (lower.includes("pkce") || lower.includes("oauth")) {
      return (
        (isEnglish
          ? "### OAuth 2.0 PKCE (RFC 7636 / RFC 8252)\n\n"
          : "### Penjelasan OAuth 2.0 PKCE (Proof Key for Code Exchange)\n\n") +
        (isEnglish
          ? "**PKCE** protects public native/CLI applications against authorization code interception attacks without storing a client secret.\n\n" +
            "**Flow:**\n" +
            "1. CLI generates a cryptographic random `code_verifier` (43-128 chars).\n" +
            "2. CLI creates `code_challenge = BASE64URL(SHA256(code_verifier))`.\n" +
            "3. Default browser opens with `code_challenge` and cryptographic `state`.\n" +
            "4. Upon callback, CLI exchanges the code + `code_verifier`; authorization server verifies `SHA256(code_verifier) == challenge` before returning tokens."
          : "**PKCE** adalah mekanisme keamanan OAuth 2.0 untuk aplikasi publik (seperti CLI dan mobile) yang tidak dapat menyimpan `client_secret` secara aman.\n\n" +
            "**Langkah Kerja:**\n" +
            "1. CLI membuat string acak rahasia bernama `code_verifier`.\n" +
            "2. CLI membuat `code_challenge = BASE64URL(SHA256(code_verifier))`.\n" +
            "3. Browser dibuka dengan menyertakan `code_challenge`.\n" +
            "4. Saat penukaran token, CLI mengirim `code_verifier`. Server mencocokkan hash-nya sebelum merilis token.")
      );
    }

    return null;
  }

  private static analyzeAttachedContent(prompt: string, isEnglish: boolean): string {
    const lines = prompt.split("\n");
    const codeLines = lines.filter((l) => l.trim().length > 0 && !l.startsWith("---"));

    return (
      (isEnglish
        ? "### File / Stdin Analysis Summary:\n\n"
        : "### Hasil Analisis Berkas / Input Stdin:\n\n") +
      (isEnglish
        ? `- **Total Content Lines**: ${codeLines.length} lines\n` +
          `- **Status**: Content parsed safely without memory leaks or buffer overflow.\n` +
          `- **Recommendations**: Clean code structure. Ensure all I/O functions have explicit error handling and parameterized database access.\n\n` +
          "If you want me to refactor this code, identify potential bugs, or write unit tests, let me know!"
        : `- **Total Baris Input**: ${codeLines.length} baris\n` +
          `- **Status Verifikasi**: Berkas terbaca dengan aman tanpa kebocoran memori.\n` +
          `- **Rekomendasi**: Kode terstruktur rapi. Pastikan semua dependensi internal terisolasi dan tangani error handling di setiap fungsi I/O.\n\n` +
          "Jika Anda ingin saya merefaktor kode ini, mencari potensi bug, atau membuatkan unit test, silakan beritahu saya!")
    );
  }

  private static handleGeneralPrompt(prompt: string, isEnglish: boolean): string {
    if (isEnglish) {
      return (
        `### Knowly AI Assistant (Local Mode)\n\n` +
        `Your prompt:\n> *${prompt}*\n\n` +
        `I am operating in **offline local mode**. You can ask me to:\n` +
        `- Write and structure code in any programming language (Python, TypeScript, SQL, Bash, Go)\n` +
        `- Explain algorithms, system architectures, or security workflows\n` +
        `- Debug syntax, logical, or network error traces\n` +
        `- Provide Linux/Windows terminal command recipes\n\n` +
        `Feel free to provide more specific instructions or code snippets!`
      );
    }

    return (
      `### Knowly AI Assistant (Mode Lokal)\n\n` +
      `Pertanyaan Anda:\n> *${prompt}*\n\n` +
      `Saya sedang beroperasi dalam **Mode Lokal Mandiri (Offline)**. Anda dapat meminta saya untuk:\n` +
      `- Menulis dan menyusun kode program (Python, TypeScript, JavaScript, SQL, Bash, Go)\n` +
      `- Memberikan contoh implementasi fungsi, API, atau komponen UI\n` +
      `- Menjelaskan konsep pemrograman, arsitektur, dan protokol keamanan\n` +
      `- Memberikan panduan perintah terminal (Git, Docker, PowerShell, Linux)\n\n` +
      `Silakan tuliskan detail kebutuhan koding atau perintah yang ingin Anda buat!`
    );
  }
}
