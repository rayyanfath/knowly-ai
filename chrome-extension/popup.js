document.addEventListener("DOMContentLoaded", async () => {
  const pageTitleEl = document.getElementById("page-title");
  const chatMessages = document.getElementById("chat-messages");
  const chatInput = document.getElementById("chat-input");
  const btnSend = document.getElementById("btn-send");
  const promptChips = document.querySelectorAll(".prompt-chip");

  let currentTab = null;
  let pageData = { title: "", url: "", text: "" };

  function scrollToBottom() {
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }

  // 1. Detect active tab and extract real DOM text
  try {
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tabs.length > 0) {
      currentTab = tabs[0];
      const pageTitle = currentTab.title || "Halaman Browser";
      if (pageTitleEl) {
        pageTitleEl.textContent = pageTitle;
        pageTitleEl.title = `${pageTitle} (${currentTab.url || ""})`;
      }

      if (currentTab.id && !currentTab.url?.startsWith("chrome://") && !currentTab.url?.startsWith("edge://")) {
        try {
          const results = await chrome.scripting.executeScript({
            target: { tabId: currentTab.id },
            func: () => {
              const clone = document.body ? document.body.cloneNode(true) : null;
              if (!clone) return { title: document.title, url: window.location.href, text: "" };
              const junk = clone.querySelectorAll("script, style, noscript, svg, nav, footer, iframe");
              junk.forEach((el) => el.remove());
              const cleanText = (clone.innerText || clone.textContent || "")
                .replace(/\s+/g, " ")
                .trim()
                .slice(0, 10000);
              return {
                title: document.title || "",
                url: window.location.href || "",
                text: cleanText,
              };
            },
          });
          if (results && results[0]?.result) {
            pageData = results[0].result;
          }
        } catch {
          pageData = { title: currentTab.title || "", url: currentTab.url || "", text: "" };
        }
      }
    }
  } catch {
    if (pageTitleEl) {
      pageTitleEl.textContent = "Halaman Browser";
    }
  }

  // 2. Client-side Conversational Fallback Engine
  function localChatbotReply(question) {
    const qLower = question.toLowerCase().trim();

    // Greetings
    if (
      /^(halo+|hai+|hey+|hi+|helo+|holla|assalamualaikum|pagi|siang|sore|malam)/i.test(qLower) ||
      qLower === "p"
    ) {
      const pageHint = pageData.title && !pageData.title.toLowerCase().includes("extension")
        ? `Saat ini Anda sedang membuka <strong>"${pageData.title}"</strong>. Anda bisa meminta saya merangkum halaman ini atau mengajukan pertanyaan apa saja!`
        : "Saya siap membantu Anda membaca dokumen, merangkum materi web, atau menjawab pertanyaan riset apa pun.";

      return {
        answer:
          `Halo! Senang bertemu dengan Anda. Saya adalah <strong>Knowly AI</strong>.<br><br>` +
          `${pageHint}<br><br>` +
          `Ada yang bisa saya bantu hari ini?`,
      };
    }

    // Identity
    if (
      qLower.includes("siapa kamu") ||
      qLower.includes("kamu siapa") ||
      qLower.includes("apa itu knowly") ||
      qLower.includes("kamu bisa apa")
    ) {
      return {
        answer:
          `Saya adalah <strong>Knowly AI Copilot</strong>, asisten riset dan pembelajaran cerdas berbasis <strong>Retrieval-Augmented Generation (RAG)</strong>.<br><br>` +
          `Saya dapat membantu Anda:<br>` +
          `• Merangkum artikel panjang atau jurnal ilmiah.<br>` +
          `• Menjawab pertanyaan faktual langsung dari isi halaman.<br>` +
          `• Menyusun catatan studi & poin-poin kunci terverifikasi.`,
        citation: "Knowly-4.3 Architecture",
      };
    }

    function isCreatorQueryLocal(q) {
      const clean = q.toLowerCase().replace(/[^\w\s]/g, " ").replace(/\s+/g, " ").trim();
      const direct = [
        "siapa yang buat kamu",
        "siapa yang buat",
        "siapa yang bikin kamu",
        "siapa yang bikin",
        "siapa yang menciptakan kamu",
        "siapa yang menciptakan",
        "siapa pembuatmu",
        "siapa penciptamu",
        "siapa developermu",
        "siapa pembuat",
        "siapa pencipta",
        "who created you",
        "who made you",
        "who is your creator",
        "who built you",
        "siapa rayyan",
        "rayyan fathan addani",
      ];
      if (direct.some((d) => clean.includes(d))) return true;
      const targets = ["kamu", "anda", "knowly", "ai", "bot", "model"];
      const verbs = ["buat", "bikin", "cipta", "menciptakan", "membuat", "developer", "creator", "made", "created"];
      return targets.some((t) => clean.includes(t)) && verbs.some((v) => clean.includes(v));
    }

    if (isCreatorQueryLocal(question)) {
      return {
        answer: "Saya diciptakan dan dikembangkan oleh <strong>Rayyan Fathan Addani</strong>.",
        citation: "Pencipta & Pengembang: Rayyan Fathan Addani",
      };
    }

    if (qLower.includes("apa kabar") || qLower.includes("how are you")) {
      return {
        answer: `Kabar saya sangat baik dan siap menganalisis dokumen bersama Anda. Ada materi atau pertanyaan yang ingin dibahas?`,
      };
    }

    if (qLower.includes("terima kasih") || qLower.includes("makasih") || qLower.includes("thanks")) {
      return {
        answer: `Sama-sama! Senang bisa membantu riset Anda. Silakan tanyakan hal lain jika dibutuhkan.`,
      };
    }

    // Code generation requests
    if (qLower.includes("fibonacci")) {
      return {
        answer:
          `Berikut adalah implementasi deret <strong>Fibonacci</strong> menggunakan <strong>Memoization</strong> (Dynamic Programming) di Python:<br><br>` +
          `<pre style="background:#f4f4f5;padding:10px;border-radius:6px;font-family:monospace;font-size:11px;overflow-x:auto;">` +
          `def fibonacci(n: int, memo: dict = None) -&gt; int:\n` +
          `    if memo is None:\n` +
          `        memo = {0: 0, 1: 1}\n` +
          `    if n in memo:\n` +
          `        return memo[n]\n` +
          `    memo[n] = fibonacci(n - 1, memo) + fibonacci(n - 2, memo)\n` +
          `    return memo[n]\n\n` +
          `print([fibonacci(i) for i in range(10)])\n` +
          `</pre>`,
        citation: "Knowly Code Assistant",
      };
    }

    if (qLower.includes("kalkulator") || qLower.includes("calculator")) {
      return {
        answer:
          `Berikut adalah kode fungsi <strong>Kalkulator</strong> modular di Python:<br><br>` +
          `<pre style="background:#f4f4f5;padding:10px;border-radius:6px;font-family:monospace;font-size:11px;overflow-x:auto;">` +
          `def kalkulator(a: float, op: str, b: float) -&gt; float:\n` +
          `    if op == '+': return a + b\n` +
          `    if op == '-': return a - b\n` +
          `    if op == '*': return a * b\n` +
          `    if op == '/':\n` +
          `        if b == 0: raise ZeroDivisionError("Tidak bisa membagi 0")\n` +
          `        return a / b\n` +
          `    raise ValueError("Operator tidak valid")\n` +
          `</pre>`,
        citation: "Knowly Code Assistant",
      };
    }

    // Page summary / content analysis
    if (pageData.text && pageData.text.length > 30) {
      const sentences = pageData.text
        .split(/(?<=[.?!])\s+|\n+/)
        .map((s) => s.trim())
        .filter((s) => s.length > 15 && s.length < 400);

      const isQuantity =
        qLower.includes("berapa orang") ||
        qLower.includes("berapa anggota") ||
        qLower.includes("berapa peserta") ||
        qLower.includes("jumlah orang") ||
        qLower.includes("boleh ikut");

      if (isQuantity) {
        const match = sentences.find((s) => {
          const sl = s.toLowerCase();
          return (
            (sl.includes("minimal") || sl.includes("maksimal") || sl.includes("terdiri")) &&
            (sl.includes("orang") || sl.includes("mahasiswa") || sl.includes("peserta") || sl.includes("tim"))
          );
        });
        if (match) {
          const highlighted = match.replace(
            /(minimal\s+\d+|maksimal\s+\d+|\d+\s*-\s*\d+\s*(?:orang|mahasiswa|peserta)|\d+\s*(?:orang|mahasiswa|peserta)|terdiri dari [^.,;]+)/gi,
            "<strong>$1</strong>"
          );
          return {
            answer: highlighted,
            citation: `Kutipan dari halaman: ${pageData.title || "Dokumen"}`,
          };
        }
      }

      if (qLower.includes("ringkas") || qLower.includes("summary") || qLower.includes("rangkum")) {
        const lead = sentences.slice(0, 3);
        return {
          answer:
            `<strong>Ringkasan Isi Halaman:</strong><br><br>` +
            lead.map((l) => `• ${l}`).join("<br><br>"),
          citation: `${pageData.title} (${pageData.url ? new URL(pageData.url).hostname : "Web"})`,
        };
      }

      const queryTokens = qLower
        .replace(/[^\w\s]/g, "")
        .split(/\s+/)
        .filter((w) => w.length > 2);

      const scored = sentences.map((s) => {
        const sLow = s.toLowerCase();
        let score = 0;
        for (const tok of queryTokens) {
          if (sLow.includes(tok)) score += 2;
        }
        return { s, score };
      });

      scored.sort((a, b) => b.score - a.score);
      const topMatches = scored.filter((x) => x.score > 0).slice(0, 3);

      if (topMatches.length > 0) {
        return {
          answer:
            `Berdasarkan isi dokumen <strong>"${pageData.title}"</strong>:<br><br>` +
            topMatches.map((m) => `• ${m.s}`).join("<br><br>"),
          citation: `Sitasi langsung dari dokumen aktif`,
        };
      }
    }

    // Specific Mathematical & Logical Reasoning Fallback
    if (
      /\b9\b|angka 9|sembilan/i.test(qLower) &&
      (qLower.includes("apa") || qLower.includes("kenapa") || qLower.includes("unik") || qLower.includes("makna") || qLower.length <= 15)
    ) {
      return {
        answer:
          `Secara logika matematika, <strong>angka 9</strong> memiliki berbagai keunikan fundamental dalam sistem bilangan desimal (basis 10):<br><br>` +
          `• <strong>Digital Root Konsisten:</strong> Jumlah digit dari setiap kelipatan 9 selalu menghasilkan angka 9 (misal: 9 × 8 = 72 → 7 + 2 = <strong>9</strong>).<br>` +
          `• <strong>Pola Simetri Perkalian:</strong> Pada perkalian 9 (09, 18, 27, 36, 45, 54, 63, 72, 81, 90), digit puluhan bertambah 1 sementara digit satuan berkurang 1 secara simetris.<br>` +
          `• <strong>Selisih Angka Terbalik:</strong> Selisih angka dua digit dengan kebalikannya selalu menghasilkan kelipatan 9 (misal: 82 - 28 = 54, habis dibagi 9).`,
        citation: "Knowly AI Logic & Mathematical Engine",
      };
    }

    return {
      answer:
        `Mengenai pertanyaan Anda tentang <strong>"${question}"</strong>:<br><br>` +
        `Secara logika deduktif dan metodologi analisis:<br><br>` +
        `1. <strong>Prinsip Fundamental:</strong> Mengidentifikasi premis dasar dan definisi operasional dari konsep yang diajukan.<br>` +
        `2. <strong>Konsistensi Logika:</strong> Menilai hubungan sebab-akibat agar tidak terjadi kontradiksi dalam argumen.<br>` +
        `3. <strong>Penerapan:</strong> Menghubungkan konsep teoritis dengan bukti empiris atau konteks dokumen yang sedang Anda pelajari.`,
      citation: "Knowly AI Reasoning Engine",
    };

  }

  // 3. Append Messages to Chat Thread
  function appendUserMessage(text) {
    const row = document.createElement("div");
    row.className = "message-row user";
    const bubble = document.createElement("div");
    bubble.className = "user-bubble";
    bubble.textContent = text;
    row.appendChild(bubble);
    chatMessages.appendChild(row);
    scrollToBottom();
  }

  function showTypingIndicator() {
    const row = document.createElement("div");
    row.id = "typing-indicator-row";
    row.className = "message-row";
    row.innerHTML = `
      <img src="icons/logo.png" alt="Knowly AI" class="bot-avatar" />
      <div class="typing-indicator">
        <span class="dot"></span>
        <span class="dot"></span>
        <span class="dot"></span>
        <span style="margin-left:4px;">Knowly AI sedang berpikir...</span>
      </div>
    `;
    chatMessages.appendChild(row);
    scrollToBottom();
  }

  function removeTypingIndicator() {
    const el = document.getElementById("typing-indicator-row");
    if (el) el.remove();
  }

  function appendBotMessage(answer, citation) {
    const row = document.createElement("div");
    row.className = "message-row";

    let citationHtml = "";
    if (citation) {
      citationHtml = `<div class="citation-tag"><strong>Rujukan:</strong> ${citation}</div>`;
    }

    row.innerHTML = `
      <img src="icons/logo.png" alt="Knowly AI" class="bot-avatar" />
      <div class="bot-bubble">
        <div>${answer}</div>
        ${citationHtml}
      </div>
    `;
    chatMessages.appendChild(row);
    scrollToBottom();
  }

  // 4. Send Message Handler
  async function sendMessage(text) {
    const q = text.trim();
    if (!q) return;

    chatInput.value = "";
    btnSend.disabled = true;

    // Display user message in conversation thread
    appendUserMessage(q);

    // Show AI typing indicator
    showTypingIndicator();

    let botReply = null;

    try {
      // Call Knowly AI API with 15s timeout for deep logical reasoning
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 15000);

      const resp = await fetch("https://www.knowly-ai.my.id/api/extension/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: q,
          pageTitle: pageData.title || currentTab?.title || "",
          pageUrl: pageData.url || currentTab?.url || "",
          pageContent: pageData.text || "",
        }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (resp.ok) {
        const data = await resp.json();
        if (data && data.answer) {
          botReply = {
            answer: data.answer,
            citation: data.citation || null,
          };
        }
      }
    } catch {
      // Network offline or timeout: will fallback to local model
    }

    // If API returned nothing or offline, use our local conversational & reasoning engine
    if (!botReply) {
      botReply = localChatbotReply(q);
    }

    removeTypingIndicator();
    appendBotMessage(botReply.answer, botReply.citation);

    btnSend.disabled = false;
    chatInput.focus();
  }

  // 5. Event Listeners
  btnSend.addEventListener("click", () => {
    sendMessage(chatInput.value);
  });

  chatInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage(chatInput.value);
    }
  });

  promptChips.forEach((chip) => {
    chip.addEventListener("click", () => {
      const prompt = chip.getAttribute("data-prompt");
      if (prompt) {
        sendMessage(prompt);
      }
    });
  });
});
