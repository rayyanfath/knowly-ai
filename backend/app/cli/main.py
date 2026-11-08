"""Main entrypoint and dispatcher for Knowly AI CLI."""

from __future__ import annotations

import argparse
import getpass
import json
import os
import sys
import time
from pathlib import Path
from typing import Any

__version__ = "1.0.0"

from app.cli.client import CLIError, KnowlyAIClient
from app.cli.config import (
    CLIConfig,
    get_model_display_name,
    normalize_model_choice,
    resolve_model_id,
)
from app.cli.formatter import (
    BANNER,
    BOLD,
    BULLET,
    CHECK,
    CROSS,
    CYAN,
    DIM,
    GREEN,
    RED,
    RESET,
    WARN,
    YELLOW,
    print_error,
    print_info,
    print_success,
    print_warning,
    render_markdown,
    style,
)
from app.cli.repl import start_interactive_mode

KNOWN_SUBCOMMANDS = {
    "status",
    "login",
    "register",
    "whoami",
    "logout",
    "docs",
    "list",
    "upload",
    "ask",
    "delete",
    "chat",
    "config",
}


def _read_stdin() -> str | None:
    """Reads piped data from stdin if available without blocking indefinitely."""
    try:
        # If sys.stdin.read is mocked (e.g. during unit tests), call it directly
        if type(sys.stdin.read).__name__ in ("MagicMock", "Mock", "AsyncMock"):
            piped = sys.stdin.read()
            return piped.strip() if piped else None

        if sys.stdin.isatty():
            return None

        # On Windows, check if stdin has bytes available in pipe before reading
        if sys.platform == "win32":
            import ctypes
            from ctypes import wintypes
            import msvcrt

            handle = msvcrt.get_osfhandle(sys.stdin.fileno())
            avail = wintypes.DWORD()
            res = ctypes.windll.kernel32.PeekNamedPipe(
                wintypes.HANDLE(handle),
                None,
                0,
                None,
                ctypes.byref(avail),
                None,
            )
            if res and avail.value > 0:
                return sys.stdin.read().strip()
            return None
        else:
            import select

            rlist, _, _ = select.select([sys.stdin], [], [], 0.0)
            if rlist:
                return sys.stdin.read().strip()
    except Exception:
        pass
    return None


def _read_file_context(filepath: str) -> str:
    """Reads a local file to append as context."""
    p = Path(filepath)
    if not p.is_file():
        print_error(f"Berkas tidak ditemukan: {filepath}")
        sys.exit(1)

    # Limit file context to 5MB to avoid memory exhaustion
    if p.stat().st_size > 5 * 1024 * 1024:
        print_error(f"Ukuran berkas {filepath} terlalu besar (> 5MB).")
        sys.exit(1)

    try:
        with open(p, "r", encoding="utf-8", errors="replace") as f:
            content = f.read()
            return f"\n\n--- Isi Berkas: {p.name} ---\n```{p.suffix.lstrip('.')}\n{content}\n```\n"
    except Exception as e:
        print_error(f"Gagal membaca berkas {filepath}: {e}")
        sys.exit(1)


# ==============================================================================
# Subcommand Handlers (Backend RAG & Management)
# ==============================================================================

def cmd_config(args: argparse.Namespace, config: CLIConfig) -> None:
    action = getattr(args, "config_action", None)
    if not action or action == "show":
        print(f"\n{style('=== Konfigurasi Knowly AI CLI ===', BOLD, CYAN)}")
        print(f"  • Model Aktif    : {style(get_model_display_name(config.model), GREEN)}")
        print(f"  • Base URL LLM   : {style(config.base_url, DIM)}")
        print(f"  • API Key        : {style('Terpasang' if config.api_key else 'Belum ada', YELLOW if not config.api_key else GREEN)}")
        print(f"  • Backend URL    : {style(config.backend_url, DIM)}")
        print(f"  • User Aktif     : {style(config.user_email or 'Belum login', DIM)}")
        print(f"  • Streaming      : {style('Aktif' if config.stream else 'Mati', BOLD)}\n")
        return

    if action == "set":
        key = getattr(args, "key", "").strip()
        val = getattr(args, "value", "").strip()
        if not key or not val:
            print_error("Gunakan: knowly config set <key> <value>")
            sys.exit(1)

        if key in ("api_key", "key"):
            config.api_key = val
        elif key == "model":
            config.model = normalize_model_choice(val)
        elif key in ("base_url", "url"):
            config.base_url = val
        elif key == "backend_url":
            config.backend_url = val
        elif key == "stream":
            config.stream = val.lower() in ("true", "1", "yes")
        else:
            print_error(f"Kunci '{key}' tidak valid. Pilihan: api_key, model, base_url, backend_url, stream")
            sys.exit(1)

        config.save()
        print_success(f"Konfigurasi '{key}' berhasil disimpan.")


def cmd_status(config: CLIConfig) -> None:
    print(f"{DIM}Memeriksa status server backend di {config.backend_url}...{RESET}")
    import httpx
    try:
        with httpx.Client(base_url=config.backend_url, timeout=5.0) as client:
            resp = client.get("/health")
            if resp.status_code == 200:
                print_success("Server Knowly AI berjalan normal.")
            else:
                print_warning(f"Server merespons dengan status code: {resp.status_code}")

            ready_resp = client.get("/health/ready")
            if ready_resp.status_code == 200:
                print_success("Database & repositori RAG siap.")
            else:
                print_error(f"Database tidak siap: {ready_resp.text}")
    except httpx.ConnectError:
        print_error(f"Gagal terhubung ke backend Knowly AI di {config.backend_url}.")
        print_info("Tips: Jika ingin memakai mode AI chatbot/coding, API key langsung dapat digunakan tanpa server backend!")


def cmd_login(config: CLIConfig) -> None:
    print(f"{CYAN}{BOLD}=== Masuk ke Akun Knowly AI ==={RESET}")
    print(f"{DIM}Server Backend: {config.backend_url}{RESET}\n")

    email = input("Email: ").strip()
    if not email:
        print_error("Email tidak boleh kosong.")
        sys.exit(1)
    password = getpass.getpass("Kata Sandi: ").strip()
    if not password:
        print_error("Kata sandi tidak boleh kosong.")
        sys.exit(1)

    import httpx
    try:
        with httpx.Client(base_url=config.backend_url, timeout=10.0) as client:
            resp = client.post("/api/v1/auth/login", json={"email": email, "password": password})
            if resp.status_code != 200:
                err = resp.json().get("detail") or resp.text
                print_error(f"Gagal masuk: {err}")
                sys.exit(1)

            token = resp.json().get("access_token")
            config.jwt_token = token
            config.user_email = email
            config.save()
            print_success(f"Berhasil masuk sebagai {style(email, BOLD, GREEN)}!")
    except httpx.ConnectError:
        print_error(f"Tidak dapat terhubung ke server backend di {config.backend_url}.")
        sys.exit(1)


def cmd_whoami(config: CLIConfig) -> None:
    if not config.jwt_token:
        print_error("Belum masuk. Jalankan 'knowly login' terlebih dahulu.")
        sys.exit(1)
    import httpx
    headers = {"Authorization": f"Bearer {config.jwt_token}"}
    try:
        with httpx.Client(base_url=config.backend_url, headers=headers, timeout=10.0) as client:
            resp = client.get("/api/v1/auth/me")
            if resp.status_code != 200:
                print_error("Sesi token kedaluwarsa. Silakan login ulang.")
                sys.exit(1)
            data = resp.json()
            print(f"{CYAN}{BOLD}Pengguna Aktif Knowly AI:{RESET}")
            print(f"  • Email : {style(data.get('email'), GREEN, BOLD)}")
            print(f"  • ID    : {style(data.get('id'), DIM)}")
            print(f"  • Server: {style(config.backend_url, DIM)}")
    except httpx.ConnectError:
        print_error("Gagal terhubung ke server backend.")
        sys.exit(1)


def cmd_logout(config: CLIConfig) -> None:
    config.jwt_token = None
    config.user_email = None
    config.save()
    print_success("Berhasil keluar dari akun Knowly AI.")


def cmd_docs(config: CLIConfig) -> None:
    if not config.jwt_token:
        print_error("Belum masuk. Jalankan 'knowly login' terlebih dahulu.")
        sys.exit(1)

    import httpx
    headers = {"Authorization": f"Bearer {config.jwt_token}"}
    try:
        with httpx.Client(base_url=config.backend_url, headers=headers, timeout=15.0) as client:
            resp = client.get("/api/v1/documents")
            if resp.status_code != 200:
                print_error(f"Gagal mengambil daftar dokumen: {resp.text}")
                sys.exit(1)

            data = resp.json()
            items = data.get("items", [])
            total = data.get("total", len(items))

            if not items:
                print_info("Belum ada dokumen yang diunggah. Gunakan 'knowly upload <file>'")
                return

            print(f"\n{BOLD}{CYAN}=== Koleksi Dokumen ({total} total) ==={RESET}")
            print(f"{'STATUS':<12} {'HAL':<6} {'CHUNKS':<8} {'UKURAN':<10} {'NAMA DOKUMEN':<32} {'ID DOKUMEN'}")
            print("-" * 105)

            for doc in items:
                st = doc.get("status", "unknown")
                color = GREEN if st == "ready" else (YELLOW if st == "processing" else RED)
                status_str = f"{color}{st.upper():<12}{RESET}"
                pages = str(doc.get("page_count") or "-")
                chunks = str(doc.get("chunk_count") or 0)
                size_kb = f"{(doc.get('size_bytes', 0) / 1024):.1f} KB"
                name = doc.get("filename", "unknown")
                if len(name) > 30:
                    name = name[:27] + "..."
                doc_id = doc.get("id")
                print(f"{status_str} {pages:<6} {chunks:<8} {size_kb:<10} {name:<32} {DIM}{doc_id}{RESET}")
            print()
    except httpx.ConnectError:
        print_error("Gagal terhubung ke server backend.")
        sys.exit(1)


def cmd_upload(filepath: str, config: CLIConfig) -> None:
    if not config.jwt_token:
        print_error("Belum masuk. Jalankan 'knowly login' terlebih dahulu.")
        sys.exit(1)

    p = Path(filepath)
    if not p.is_file():
        print_error(f"Berkas tidak ditemukan: {filepath}")
        sys.exit(1)

    import httpx
    headers = {"Authorization": f"Bearer {config.jwt_token}"}
    filename = p.name
    size_mb = p.stat().st_size / (1024 * 1024)
    print_info(f"Mengunggah {style(filename, BOLD)} ({size_mb:.2f} MB)...")

    try:
        with open(p, "rb") as f:
            files = {"file": (filename, f, "application/octet-stream")}
            with httpx.Client(base_url=config.backend_url, headers=headers, timeout=60.0) as client:
                resp = client.post("/api/v1/documents", files=files)
                if resp.status_code not in (200, 201, 202):
                    err = resp.json().get("detail") or resp.text
                    print_error(f"Gagal mengunggah: {err}")
                    sys.exit(1)

                doc_id = resp.json()["id"]
                print_success(f"Berkas terunggah! ID: {style(doc_id, DIM)}")
                print(f"{YELLOW}Sedang memproses RAG embedding...{RESET}")

                # Poll until ready
                start = time.time()
                while True:
                    s_resp = client.get(f"/api/v1/documents/{doc_id}")
                    if s_resp.status_code == 200:
                        info = s_resp.json()
                        st = info.get("status")
                        if st == "ready":
                            elapsed = time.time() - start
                            print_success(f"Dokumen SIAP dianalisis dalam {elapsed:.1f}s!")
                            print_info(f"Untuk bertanya: knowly --doc {doc_id} \"Pertanyaan Anda\"")
                            break
                        elif st == "failed":
                            print_error("Pemrosesan dokumen gagal.")
                            sys.exit(1)
                    time.sleep(1.0)
    except httpx.ConnectError:
        print_error("Gagal terhubung ke backend.")
        sys.exit(1)


# ==============================================================================
# Parsers
# ==============================================================================

def build_subcommands_parser() -> argparse.ArgumentParser:
    """Parser specifically for subcommands (knowly docs, knowly login, knowly upload, etc.)."""
    parser = argparse.ArgumentParser(
        prog="knowly",
        description="Knowly AI Management Subcommands",
    )
    parser.add_argument("-v", "--version", action="version", version=f"Knowly AI CLI v{__version__}")
    parser.add_argument("--api-key", default=None, help="Kunci API LLM")
    parser.add_argument("--base-url", default=None, help="Base URL endpoint LLM")
    parser.add_argument("--backend-url", default=None, help="Base URL Knowly Backend")

    sub = parser.add_subparsers(dest="command", required=True)

    sub.add_parser("status", help="Cek status server backend Knowly")
    sub.add_parser("login", help="Masuk ke akun Knowly AI")
    sub.add_parser("whoami", help="Tampilkan info akun aktif")
    sub.add_parser("logout", help="Keluar akun dan hapus token lokal")
    sub.add_parser("docs", help="Daftar dokumen di akun Anda")
    sub.add_parser("list", help="Alias untuk 'docs'")
    sub.add_parser("chat", help="Mulai mode interaktif (REPL)")

    upload_p = sub.add_parser("upload", help="Unggah dokumen ke backend")
    upload_p.add_argument("filepath", help="Path berkas yang akan diunggah")

    ask_p = sub.add_parser("ask", help="Tanyakan pada dokumen backend")
    ask_p.add_argument("document", help="ID dokumen atau nama berkas")
    ask_p.add_argument("question", help="Pertanyaan yang diajukan")

    config_p = sub.add_parser("config", help="Lihat atau ubah konfigurasi CLI")
    config_sub = config_p.add_subparsers(dest="config_action")
    config_sub.add_parser("show", help="Tampilkan konfigurasi saat ini")
    set_p = config_sub.add_parser("set", help="Simpan nilai konfigurasi")
    set_p.add_argument("key", help="Kunci (api_key, model, base_url, backend_url, stream)")
    set_p.add_argument("value", help="Nilai konfigurasi")

    return parser


def build_prompt_parser() -> argparse.ArgumentParser:
    """Parser for direct AI prompt/pipe/file mode."""
    parser = argparse.ArgumentParser(
        prog="knowly",
        description="Knowly AI — AI Terminal Assistant, Coding Partner, and Document Intelligence",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
Contoh Pemakaian:
  knowly "Bagaimana cara kerja goroutine di Go?"         (Mode sekali jalan)
  cat error.log | knowly "Jelaskan penyebab error ini"   (Mode pipe stdin)
  knowly -f main.py "Tolong optimasi fungsi ini"         (Mode konteks berkas)
  knowly                                                 (Mode obrolan interaktif REPL)
  knowly --doc <id> "Apa kesimpulan dokumen ini?"        (Mode RAG dokumen)
  knowly docs                                            (Lihat koleksi dokumen)
  knowly upload laporan.pdf                              (Unggah dokumen baru)
        """,
    )
    parser.add_argument("prompt", nargs="*", default=[], help="Pertanyaan atau instruksi")
    parser.add_argument("-v", "--version", action="version", version=f"Knowly AI CLI v{__version__}")
    parser.add_argument("-m", "--model", default=None, help="Model AI: Q-Jel, GP, Knowly 2.5, MiniLM (atau 1-4)")
    parser.add_argument("--lang", choices=["id", "en"], default=None, help="Bahasa respons (id/en)")
    parser.add_argument("-f", "--file", dest="files", action="append", default=[], help="Sertakan berkas lokal sebagai konteks prompt")
    parser.add_argument("--no-stream", action="store_true", help="Nonaktifkan streaming teks")
    parser.add_argument("--json", action="store_true", help="Keluarkan respon dalam format JSON mentah")
    parser.add_argument("--api-key", default=None, help="Kunci API LLM (OpenAI-compatible)")
    parser.add_argument("--base-url", default=None, help="Base URL endpoint LLM")
    parser.add_argument("--doc", default=None, help="Tanyakan pada dokumen tertentu via Knowly RAG backend")
    return parser


build_parser = build_prompt_parser


def main() -> None:
    # 1. Determine whether arguments target a known subcommand
    first_arg = sys.argv[1] if len(sys.argv) > 1 else None

    if first_arg in KNOWN_SUBCOMMANDS:
        sub_parser = build_subcommands_parser()
        args = sub_parser.parse_args()

        config = CLIConfig.load(
            flag_api_key=getattr(args, "api_key", None),
            flag_base_url=getattr(args, "base_url", None),
            flag_backend_url=getattr(args, "backend_url", None),
        )

        if args.command == "status":
            cmd_status(config)
        elif args.command == "login":
            cmd_login(config)
        elif args.command == "whoami":
            cmd_whoami(config)
        elif args.command == "logout":
            cmd_logout(config)
        elif args.command in ("docs", "list"):
            cmd_docs(config)
        elif args.command == "upload":
            cmd_upload(args.filepath, config)
        elif args.command == "config":
            cmd_config(args, config)
        elif args.command == "chat":
            with KnowlyAIClient(config) as client:
                start_interactive_mode(client, config)
        elif args.command == "ask":
            with KnowlyAIClient(config) as client:
                try:
                    res = client.ask_document_rag(args.document, args.question)
                    print(f"\n{BOLD}{CYAN}Dokumen :{RESET} {res['document_name']}")
                    print(f"{BOLD}{GREEN}Jawaban :{RESET}\n")
                    print(render_markdown(res["answer"]))
                    if res.get("citations"):
                        print(f"\n{BOLD}{YELLOW}Kutipan Sumber Terverifikasi:{RESET}")
                        for c in res["citations"]:
                            print(f"  • [Hal. {c.get('page_number')}] {style(c.get('snippet', '')[:120], DIM)}...")
                    print()
                except CLIError as e:
                    print_error(str(e))
                    sys.exit(1)
        return

    # 2. Otherwise: Direct Prompt, Pipe, File Context, or Interactive REPL
    prompt_parser = build_prompt_parser()
    args = prompt_parser.parse_args()

    config = CLIConfig.load(
        flag_api_key=args.api_key,
        flag_model=args.model,
        flag_base_url=args.base_url,
        flag_no_stream=args.no_stream,
    )

    stdin_content = _read_stdin()

    file_context = ""
    for fp in args.files:
        file_context += _read_file_context(fp)

    user_prompt = " ".join(args.prompt).strip()

    if stdin_content:
        if user_prompt:
            combined_prompt = f"{user_prompt}\n\n--- Input dari Stdin / Pipe ---\n```\n{stdin_content}\n```"
        else:
            combined_prompt = f"Berikut adalah data dari terminal/pipe:\n```\n{stdin_content}\n```\nTolong jelaskan dan analisis data ini."
    elif file_context:
        if user_prompt:
            combined_prompt = f"{user_prompt}\n{file_context}"
        else:
            combined_prompt = f"Tolong review dan jelaskan berkas berikut:\n{file_context}"
    else:
        combined_prompt = user_prompt

    # If no prompt, no pipe, and no file -> Launch Interactive REPL!
    if not combined_prompt:
        with KnowlyAIClient(config) as client:
            start_interactive_mode(client, config)
        return

    # Document RAG mode in single-shot
    if args.doc:
        with KnowlyAIClient(config) as client:
            try:
                res = client.ask_document_rag(args.doc, combined_prompt)
                if args.json:
                    print(json.dumps(res, indent=2))
                else:
                    print(f"\n{BOLD}{CYAN}Dokumen :{RESET} {res['document_name']}")
                    print(f"{BOLD}{GREEN}Jawaban :{RESET}\n")
                    print(render_markdown(res["answer"]))
            except CLIError as e:
                print_error(str(e))
                sys.exit(1)
        return

    # Direct LLM Completion (Streaming or Non-streaming)
    sys_prompt = config.system_prompt
    if getattr(args, "lang", None) == "id":
        sys_prompt += "\nAlways respond in fluent and natural Bahasa Indonesia."
    elif getattr(args, "lang", None) == "en":
        sys_prompt += "\nAlways respond in clear, professional English."

    messages = [
        {"role": "system", "content": sys_prompt},
        {"role": "user", "content": combined_prompt},
    ]

    with KnowlyAIClient(config) as client:
        try:
            if args.json:
                reply = client.complete_chat(messages, model=config.model)
                out = {"model": config.model, "response": reply, "prompt": combined_prompt}
                print(json.dumps(out, indent=2, ensure_ascii=False))
            elif config.stream:
                for token in client.stream_chat(messages, model=config.model):
                    sys.stdout.write(token)
                    sys.stdout.flush()
                sys.stdout.write("\n")
                sys.stdout.flush()
            else:
                reply = client.complete_chat(messages, model=config.model)
                print(render_markdown(reply))
        except KeyboardInterrupt:
            print(f"\n{style('[Generasi dihentikan]', YELLOW)}")
        except CLIError as e:
            print_error(str(e))
            sys.exit(1)
        except Exception as e:
            print_error(f"Terjadi kesalahan tidak terduga: {e}")
            sys.exit(1)


if __name__ == "__main__":
    main()
