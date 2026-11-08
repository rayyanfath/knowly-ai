"""Interactive REPL (Read-Eval-Print Loop) mode for Knowly AI CLI."""

from __future__ import annotations

import os
import sys
import time
from pathlib import Path
from typing import Any

try:
    import readline  # type: ignore[import-untyped]
except ImportError:
    readline = None  # type: ignore[assignment]

from app.cli.client import CLIError, KnowlyAIClient
from app.cli.config import (
    CLIConfig,
    MODEL_CATALOG,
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
    MAGENTA,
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


class InteractiveSession:
    """Manages an ongoing interactive conversation session with the AI."""

    def __init__(self, client: KnowlyAIClient, config: CLIConfig) -> None:
        self.client = client
        self.config = config
        self.model = config.model
        self.system_prompt = config.system_prompt
        self.messages: list[dict[str, str]] = [
            {"role": "system", "content": self.system_prompt}
        ]

    def reset_history(self) -> None:
        """Clear conversation context."""
        self.messages = [{"role": "system", "content": self.system_prompt}]

    def handle_slash_command(self, cmd_line: str) -> bool:
        """Executes slash commands. Returns True if handled, False otherwise."""
        parts = cmd_line.strip().split(maxsplit=1)
        cmd = parts[0].lower()
        arg = parts[1].strip() if len(parts) > 1 else ""

        if cmd in ("/exit", "/quit", "/q"):
            print(f"\n{style('Sampai jumpa! Sesi Knowly AI selesai.', YELLOW)}\n")
            sys.exit(0)

        elif cmd == "/clear":
            self.reset_history()
            print_success("Riwayat percakapan sesi ini telah dibersihkan.")
            return True

        elif cmd == "/help":
            print(f"\n{style('=== Perintah Slash di Sesi Interaktif ===', BOLD, CYAN)}")
            print(f"  {style('/help', YELLOW)}            : Tampilkan bantuan ini")
            print(f"  {style('/clear', YELLOW)}           : Bersihkan riwayat percakapan sesi")
            print(f"  {style('/model [nama]', YELLOW)}    : Lihat atau ganti model aktif (Q-Jel, GP, Knowly 2.5, MiniLM)")
            print(f"  {style('/lang [id/en]', YELLOW)}    : Ganti bahasa respons AI (Bilingual: ID/EN)")
            print(f"  {style('/system [teks]', YELLOW)}   : Lihat atau ubah instruksi sistem")
            print(f"  {style('/save [nama.md]', YELLOW)}  : Simpan riwayat percakapan ke file")
            print(f"  {style('/stats', YELLOW)}           : Lihat ringkasan percakapan (jumlah pesan)")
            print(f"  {style('/exit', YELLOW)} / {style('/quit', YELLOW)}   : Keluar dari sesi interaktif\n")
            return True

        elif cmd == "/model":
            if arg:
                canonical = normalize_model_choice(arg)
                self.model = canonical
                print_success(f"Model diubah menjadi: {style(get_model_display_name(self.model), BOLD, GREEN)}")
            else:
                print(f"\n{style('=== Daftar Model Knowly AI ===', BOLD, CYAN)}")
                curr_canon = normalize_model_choice(self.model).lower()
                for i, m in enumerate(MODEL_CATALOG, 1):
                    is_active = curr_canon == m["name"].lower()
                    active_tag = f" {style('[AKTIF]', GREEN, BOLD)}" if is_active else ""
                    print(f"  {style(str(i), BOLD)}. {style(m['name'], BOLD)} ({style(m['short_name'], YELLOW)}){active_tag}")
                    print(f"     {style(m['desc'], DIM)}")
                print(f"\n{style('Ganti model dengan:', DIM)} {style('/model <nomor/nama>', YELLOW)} {style('(contoh: /model 2 atau /model gp)', DIM)}\n")
            return True

        elif cmd == "/lang":
            if arg:
                lang = arg.lower()
                if lang in ("id", "indonesia", "indo"):
                    self.system_prompt = "You are Knowly AI. Always respond in fluent and natural Bahasa Indonesia."
                    self.messages[0] = {"role": "system", "content": self.system_prompt}
                    print_success("Bahasa respons diatur ke: Bahasa Indonesia (ID)")
                elif lang in ("en", "english", "eng"):
                    self.system_prompt = "You are Knowly AI. Always respond in clear, professional English."
                    self.messages[0] = {"role": "system", "content": self.system_prompt}
                    print_success("Response language set to: English (EN)")
                else:
                    print_warning(f"Bahasa '{arg}' tidak didukung. Pilih 'id' atau 'en'.")
            else:
                print_info("Gunakan: /lang id (Bahasa Indonesia) atau /lang en (English)")
            return True

        elif cmd == "/system":
            if arg:
                self.system_prompt = arg
                self.messages[0] = {"role": "system", "content": self.system_prompt}
                print_success("System prompt berhasil diperbarui.")
            else:
                print(f"\n{style('System Prompt Aktif:', BOLD, CYAN)}")
                print(f"{style(self.system_prompt, DIM)}\n")
            return True

        elif cmd == "/save":
            filename = arg or f"knowly_chat_{int(time.time())}.md"
            filepath = Path(filename)
            try:
                with open(filepath, "w", encoding="utf-8") as f:
                    f.write(f"# Sesi Percakapan Knowly AI\n\n")
                    f.write(f"- **Waktu:** {time.strftime('%Y-%m-%d %H:%M:%S')}\n")
                    f.write(f"- **Model:** {get_model_display_name(self.model)}\n\n---\n\n")
                    for m in self.messages:
                        if m["role"] == "system":
                            continue
                        speaker = "**Kamu**" if m["role"] == "user" else "**Knowly AI**"
                        f.write(f"### {speaker}:\n\n{m['content']}\n\n")
                print_success(f"Percakapan berhasil disimpan ke: {style(str(filepath.resolve()), BOLD, GREEN)}")
            except Exception as e:
                print_error(f"Gagal menyimpan berkas: {e}")
            return True

        elif cmd == "/stats":
            user_msgs = sum(1 for m in self.messages if m["role"] == "user")
            ai_msgs = sum(1 for m in self.messages if m["role"] == "assistant")
            total_chars = sum(len(m["content"]) for m in self.messages)
            print(f"\n{style('=== Statistik Sesi Ini ===', BOLD, CYAN)}")
            print(f"  • Pesan Pengguna : {style(str(user_msgs), BOLD)}")
            print(f"  • Pesan AI       : {style(str(ai_msgs), BOLD)}")
            print(f"  • Total Karakter : {style(str(total_chars), BOLD)}")
            print(f"  • Model Aktif    : {style(get_model_display_name(self.model), GREEN)}\n")
            return True

        else:
            print_warning(f"Perintah '{cmd}' tidak dikenali. Ketik {style('/help', YELLOW)} untuk daftar perintah.")
            return True


def start_interactive_mode(client: KnowlyAIClient, config: CLIConfig) -> None:
    """Launches the interactive terminal REPL."""
    session = InteractiveSession(client, config)

    print(BANNER)
    print(f" {style('Model Aktif:', DIM)} {style(get_model_display_name(session.model), GREEN, BOLD)}")
    print(f" {style('Ketik', DIM)} {style('/help', YELLOW)} {style('untuk daftar perintah, atau', DIM)} {style('/exit', YELLOW)} {style('untuk keluar.', DIM)}\n")

    while True:
        try:
            # Prompt user
            prompt_symbol = style("knowly", CYAN, BOLD) + style(" > ", DIM)
            user_input = input(prompt_symbol).strip()
        except KeyboardInterrupt:
            # First Ctrl+C on prompt confirms exit
            print(f"\n{style('Tekan Ctrl+C lagi atau ketik /exit untuk keluar.', YELLOW)}")
            try:
                user_input = input(prompt_symbol).strip()
            except (KeyboardInterrupt, EOFError):
                print(f"\n{style('Keluar dari Knowly AI.', YELLOW)}")
                break
        except EOFError:
            print(f"\n{style('Keluar dari Knowly AI.', YELLOW)}")
            break

        if not user_input:
            continue

        # Handle slash commands
        if user_input.startswith("/"):
            session.handle_slash_command(user_input)
            continue

        # Append user message
        session.messages.append({"role": "user", "content": user_input})

        # Generate response
        print(f"\n{style('Knowly AI:', BOLD, GREEN)}")
        collected_tokens: list[str] = []

        try:
            if config.stream:
                for token in client.stream_chat(session.messages, model=session.model):
                    sys.stdout.write(token)
                    sys.stdout.flush()
                    collected_tokens.append(token)
                sys.stdout.write("\n\n")
                sys.stdout.flush()
            else:
                full_reply = client.complete_chat(session.messages, model=session.model)
                print(render_markdown(full_reply))
                print()
                collected_tokens.append(full_reply)

            # Store assistant response in history
            session.messages.append({"role": "assistant", "content": "".join(collected_tokens)})

        except KeyboardInterrupt:
            # User interrupted generation via Ctrl+C
            print(f"\n{style('[Generasi dihentikan oleh pengguna]', YELLOW)}\n")
            if collected_tokens:
                session.messages.append({"role": "assistant", "content": "".join(collected_tokens)})
        except CLIError as e:
            print_error(str(e))
            # Remove failed user message from context
            if session.messages and session.messages[-1]["role"] == "user":
                session.messages.pop()
        except Exception as e:
            print_error(f"Terjadi kesalahan: {e}")
            if session.messages and session.messages[-1]["role"] == "user":
                session.messages.pop()
