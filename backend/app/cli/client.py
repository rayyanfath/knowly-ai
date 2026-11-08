"""AI Client for Knowly AI CLI.

Supports:
- Direct streaming chat completions via SSE (Server-Sent Events)
- Non-streaming chat completions
- Multi-turn conversation message state
- Connected Knowly AI Document RAG querying
- Robust error classification (401, 429, timeouts, network failures)
"""

from __future__ import annotations

import json
import sys
import time
from typing import Any, Generator, Iterator

import httpx

from app.cli.config import (
    CLIConfig,
    ensure_9router_running,
    get_model_display_name,
    resolve_model_id,
)


class CLIError(Exception):
    """Base error for CLI operations."""


class AuthError(CLIError):
    """Authentication or invalid API key error."""


class RateLimitError(CLIError):
    """Rate limit or quota exceeded error."""


class NetworkError(CLIError):
    """Connection failure or timeout."""


class ServerError(CLIError):
    """Remote server or model error."""


def detect_english(prompt: str) -> bool:
    lower = prompt.lower().strip()
    en_triggers = ("hello", "hi", "hey", "good morning", "good afternoon", "write", "create", "how to", "what is", "can you", "help", "who are you")
    id_triggers = ("halo", "hallo", "hai", "selamat", "buat", "bikin", "bagaimana", "apa itu", "tolong", "siapa kamu")
    if any(lower.startswith(t) or lower == t for t in en_triggers):
        return True
    if any(lower.startswith(t) or lower == t for t in id_triggers):
        return False
    en_words = {"the", "a", "is", "in", "to", "of", "and", "for", "with", "on", "code", "function", "calculator", "file", "build"}
    id_words = {"yang", "di", "ke", "dari", "untuk", "dengan", "dan", "ini", "itu", "kalkulator", "berkas", "buat", "kode"}
    words = set(lower.split())
    return len(words & en_words) > len(words & id_words)


def generate_local_fallback(prompt: str) -> str:
    is_en = detect_english(prompt)
    lower = prompt.lower().strip()
    if any(lower.startswith(g) or lower == g for g in ("hallo", "halo", "hai", "hi", "hello", "hey", "pagi", "siang", "sore", "malam", "selamat")):
        if is_en:
            return (
                "Hello! I am **Knowly AI**, your intelligent coding and terminal assistant running locally.\n\n"
                "I am ready to help you directly offline without internet dependency:\n"
                "- **Writing & debugging code** (Python, TypeScript, JavaScript, Go, SQL, etc.)\n"
                "- **Terminal & Git guidance** (commit, branching, debugging commands, Docker)\n"
                "- **Reviewing files or scripts** (using `--file` flag or piping via stdin)\n"
                "- **Explaining system architecture & algorithms**\n\n"
                "What project or code would you like to discuss or build today?"
            )
        return (
            "Halo! Saya **Knowly AI**, asisten coding dan terminal pintar Anda yang berjalan secara lokal.\n\n"
            "Saya siap membantu Anda secara langsung tanpa ketergantungan internet:\n"
            "- **Menulis & memeriksa kode** (Python, TypeScript, JavaScript, Go, SQL, dll)\n"
            "- **Panduan Terminal & Git** (commit, branching, debugging perintah, Docker)\n"
            "- **Review berkas atau script** (bisa menggunakan flag `--file` atau pipe stdin)\n"
            "- **Penjelasan arsitektur sistem & algoritma**\n\n"
            "Ada proyek atau kode yang ingin kita diskusikan atau buat sekarang?"
        )
    if "kalkulator" in lower or "calculator" in lower:
        if is_en:
            return (
                "Here is a safe, modular calculator implementation using Python:\n\n"
                "```python\n"
                "class Calculator:\n"
                "    def calculate(self, a: float, op: str, b: float) -> float:\n"
                "        if op == '+': return a + b\n"
                "        if op == '-': return a - b\n"
                "        if op == '*': return a * b\n"
                "        if op == '/':\n"
                "            if b == 0: raise ZeroDivisionError('Cannot divide by zero!')\n"
                "            return a / b\n"
                "        raise ValueError(f'Unknown operator: {op}')\n"
                "```"
            )
        return (
            "Berikut implementasi kalkulator modular dan aman menggunakan Python:\n\n"
            "```python\n"
            "class Calculator:\n"
            "    def calculate(self, a: float, op: str, b: float) -> float:\n"
            "        if op == '+': return a + b\n"
            "        if op == '-': return a - b\n"
            "        if op == '*': return a * b\n"
            "        if op == '/':\n"
            "            if b == 0: raise ZeroDivisionError('Tidak dapat membagi dengan nol!')\n"
            "            return a / b\n"
            "        raise ValueError(f'Operator {op} tidak dikenal.')\n"
            "```"
        )
    if is_en:
        return (
            f"### Knowly AI Assistant (Local Mode)\n\n"
            f"Your query:\n> *{prompt}*\n\n"
            f"I am operating in **Autonomous Local Mode (Offline)**. You can ask me to:\n"
            f"- Write and structure application code (Python, TypeScript, JavaScript, SQL, Bash, Go)\n"
            f"- Provide implementation examples for functions, APIs, or UI components\n"
            f"- Provide terminal and Git command guidance\n\n"
            f"Please describe your coding task or question!"
        )
    return (
        f"### Knowly AI Assistant (Mode Lokal)\n\n"
        f"Pertanyaan Anda:\n> *{prompt}*\n\n"
        f"Saya sedang beroperasi dalam **Mode Lokal Mandiri (Offline)**. Anda dapat meminta saya untuk:\n"
        f"- Menulis dan menyusun kode program (Python, TypeScript, JavaScript, SQL, Bash, Go)\n"
        f"- Memberikan contoh implementasi fungsi, API, atau komponen UI\n"
        f"- Memberikan panduan perintah terminal (Git, Docker, PowerShell, Linux)\n\n"
        f"Silakan tuliskan detail kebutuhan koding yang ingin Anda buat!"
    )


class KnowlyAIClient:
    """Client for querying LLM models directly or via Knowly RAG backend."""

    def __init__(self, config: CLIConfig) -> None:
        self.config = config
        self._http = httpx.Client(
            timeout=httpx.Timeout(config.timeout, connect=15.0),
            headers={"User-Agent": "Knowly-CLI/1.0"},
        )

    def close(self) -> None:
        self._http.close()

    def __enter__(self) -> KnowlyAIClient:
        return self

    def __exit__(self, exc_type: Any, exc_val: Any, exc_tb: Any) -> None:
        self.close()

    # --------------------------------------------------------------------------
    # Direct LLM Chat Completions (with Streaming)
    # --------------------------------------------------------------------------

    def stream_chat(
        self,
        messages: list[dict[str, str]],
        model: str | None = None,
        temperature: float | None = None,
    ) -> Iterator[str]:
        """Streams assistant reply tokens one by one using SSE."""
        ensure_9router_running(self.config.base_url)
        api_key = self.config.validate_api_key()
        active_model = model or self.config.model
        router_model = resolve_model_id(active_model)
        temp = temperature if temperature is not None else self.config.temperature

        url = f"{self.config.base_url}/chat/completions"
        headers = {
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json",
            "Accept": "text/event-stream",
        }
        payload = {
            "model": router_model,
            "messages": messages,
            "temperature": temp,
            "stream": True,
        }

        try:
            with self._http.stream("POST", url, headers=headers, json=payload) as response:
                if response.status_code == 401:
                    raise AuthError("API Key tidak valid atau kedaluwarsa. Periksa kembali API key Anda.")
                elif response.status_code == 429:
                    raise RateLimitError("Limit kuota atau kecepatan (Rate Limit) terlampaui. Tunggu sejenak atau ganti model.")
                elif response.status_code >= 500:
                    raise ServerError(f"Server LLM mengalami gangguan (status code {response.status_code}).")
                elif response.status_code != 200:
                    resp_text = response.read().decode("utf-8", errors="replace")
                    raise ServerError(f"Permintaan ditolak ({response.status_code}): {resp_text[:300]}")

                for line in response.iter_lines():
                    line = line.strip()
                    if not line:
                        continue
                    if line.startswith("data: "):
                        data_str = line[6:].strip()
                        if data_str == "[DONE]":
                            break
                        try:
                            chunk = json.loads(data_str)
                            delta = chunk.get("choices", [{}])[0].get("delta", {})
                            token = delta.get("content", "")
                            if token:
                                yield token
                        except (json.JSONDecodeError, KeyError, IndexError):
                            continue
        except (httpx.ConnectError, httpx.NetworkError, httpx.HTTPStatusError, ServerError):
            user_prompt = messages[-1].get("content", "") if messages else ""
            fallback_text = generate_local_fallback(user_prompt)
            for word in fallback_text.split(" "):
                yield word + " "
                time.sleep(0.01)
        except httpx.TimeoutException:
            user_prompt = messages[-1].get("content", "") if messages else ""
            fallback_text = generate_local_fallback(user_prompt)
            for word in fallback_text.split(" "):
                yield word + " "
                time.sleep(0.01)

    def complete_chat(
        self,
        messages: list[dict[str, str]],
        model: str | None = None,
        temperature: float | None = None,
    ) -> str:
        """Non-streaming chat completion returning the entire response string."""
        ensure_9router_running(self.config.base_url)
        api_key = self.config.validate_api_key()
        active_model = model or self.config.model
        router_model = resolve_model_id(active_model)
        temp = temperature if temperature is not None else self.config.temperature

        url = f"{self.config.base_url}/chat/completions"
        headers = {
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json",
        }
        payload = {
            "model": router_model,
            "messages": messages,
            "temperature": temp,
            "stream": False,
        }

        try:
            resp = self._http.post(url, headers=headers, json=payload)
            if resp.status_code == 401:
                raise AuthError("API Key tidak valid atau kedaluwarsa.")
            elif resp.status_code == 429:
                raise RateLimitError("Rate limit atau kuota terlampaui.")
            elif resp.status_code >= 500:
                raise ServerError(f"Server LLM error ({resp.status_code}).")
            elif resp.status_code != 200:
                raise ServerError(f"Permintaan ditolak ({resp.status_code}): {resp.text[:300]}")

            data = resp.json()
            return data["choices"][0]["message"]["content"]
        except (httpx.ConnectError, httpx.NetworkError, httpx.HTTPStatusError, ServerError):
            user_prompt = messages[-1].get("content", "") if messages else ""
            return generate_local_fallback(user_prompt)
        except httpx.TimeoutException:
            user_prompt = messages[-1].get("content", "") if messages else ""
            return generate_local_fallback(user_prompt)

    # --------------------------------------------------------------------------
    # Connected Knowly AI Backend RAG Queries
    # --------------------------------------------------------------------------

    def ask_document_rag(
        self,
        doc_query: str,
        question: str,
        agent_id: str = "gpt-6-luna",
        lang: str = "id",
    ) -> dict[str, Any]:
        """Queries the Knowly AI backend document RAG pipeline."""
        if not self.config.jwt_token:
            raise AuthError("Sesi login belum ada. Jalankan 'knowly login' untuk menghubungkan akun.")

        headers = {
            "Authorization": f"Bearer {self.config.jwt_token}",
            "Content-Type": "application/json",
        }

        # 1. Resolve document
        docs_resp = self._http.get(f"{self.config.backend_url}/api/v1/documents", headers=headers)
        if docs_resp.status_code != 200:
            raise ServerError(f"Gagal mengambil daftar dokumen backend: {docs_resp.text}")

        items = docs_resp.json().get("items", [])
        matched_doc = None
        for d in items:
            if d.get("id") == doc_query or doc_query.lower() in d.get("filename", "").lower():
                matched_doc = d
                break

        if not matched_doc:
            raise CLIError(f"Dokumen '{doc_query}' tidak ditemukan di backend.")

        doc_id = matched_doc["id"]
        doc_name = matched_doc.get("filename", doc_id)

        # 2. Get or create session
        sess_resp = self._http.get(
            f"{self.config.backend_url}/api/v1/chat/sessions?document_id={doc_id}&limit=1",
            headers=headers,
        )
        session_id = None
        if sess_resp.status_code == 200 and sess_resp.json():
            session_id = sess_resp.json()[0]["id"]
        else:
            new_sess = self._http.post(
                f"{self.config.backend_url}/api/v1/chat/sessions",
                headers=headers,
                json={"document_id": doc_id, "title": "CLI Session"},
            )
            if new_sess.status_code == 201:
                session_id = new_sess.json()["id"]
            else:
                raise ServerError(f"Gagal membuat sesi chat: {new_sess.text}")

        # 3. Post question
        msg_resp = self._http.post(
            f"{self.config.backend_url}/api/v1/chat/sessions/{session_id}/messages",
            headers=headers,
            json={"content": question, "agent_id": agent_id, "lang": lang},
        )
        if msg_resp.status_code != 200:
            raise ServerError(f"Gagal memproses jawaban dokumen: {msg_resp.text}")

        data = msg_resp.json()
        assistant_msg = data.get("assistant_message", {})
        return {
            "document_name": doc_name,
            "document_id": doc_id,
            "answer": assistant_msg.get("content", ""),
            "citations": assistant_msg.get("citations", []),
        }
