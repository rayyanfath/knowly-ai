"""Configuration manager for Knowly AI CLI.

Handles reading and persisting settings from:
1. Command line flags
2. Environment variables (KNOWLY_*, OPENAI_*, LLM_*)
3. Project .env files
4. User config file (~/.knowly/config.json)
"""

from __future__ import annotations

import json
import os
import socket
import subprocess
import sys
import time
from dataclasses import asdict, dataclass, field
from pathlib import Path
from typing import Any

CONFIG_DIR = Path.home() / ".knowly"
CONFIG_FILE = CONFIG_DIR / "config.json"

DEFAULT_MODEL = "Knowly-4.3 Q-Jel"
DEFAULT_BASE_URL = "http://127.0.0.1:20128/v1"
DEFAULT_API_KEY = "sk-6c73303e4816cc31-7mt93u-9ca827ed"
DEFAULT_BACKEND_URL = "http://localhost:8000"
DEFAULT_SYSTEM_PROMPT = (
    "You are Knowly AI, an expert software engineer and helpful AI assistant. "
    "You provide accurate, concise, and clean answers. When writing code, write complete, "
    "modular, and well-explained solutions with proper error handling."
)

MODEL_CATALOG: list[dict[str, Any]] = [
    {
        "name": "Knowly-4.3 Q-Jel",
        "short_name": "Q-Jel",
        "router_id": "cx/gpt-6-luna",
        "desc": "Flagship serba bisa & cepat",
        "aliases": ["q-jel", "qjel", "knowly-4.3", "knowly-4.3 q-jel", "gpt-6-luna", "1"],
    },
    {
        "name": "Knowly-3.1 GP",
        "short_name": "GP",
        "router_id": "cx/gpt-5.6-terra",
        "desc": "Penalaran analitis mendalam",
        "aliases": ["gp", "knowly-3.1", "knowly-3.1 gp", "gpt-5.6", "2"],
    },
    {
        "name": "Knowly 2.5",
        "short_name": "Knowly 2.5",
        "router_id": "cx/gpt-5.6-luna",
        "desc": "Sintesis konteks & teks panjang",
        "aliases": ["knowly 2.5", "knowly-2.5", "claude-3.5", "claude", "3"],
    },
    {
        "name": "Knowly MiniLM",
        "short_name": "MiniLM",
        "router_id": "ag/gemini-3.8-flash-low",
        "desc": "Model lokal berkecepatan tinggi",
        "aliases": ["minilm", "local-minilm", "knowly minilm", "fast", "4"],
    },
]


def resolve_model_id(input_name: str | None) -> str:
    """Resolves a friendly website name or alias into the exact 9Router model ID."""
    if not input_name:
        return "cx/gpt-6-luna"
    cleaned = input_name.strip().lower()
    for m in MODEL_CATALOG:
        if (
            cleaned == m["name"].lower()
            or cleaned == m["short_name"].lower()
            or cleaned in m["aliases"]
            or cleaned == m["router_id"].lower()
        ):
            return m["router_id"]
    return input_name.strip()


def get_model_display_name(model_id_or_name: str | None) -> str:
    """Returns the friendly display name for CLI UI presentation."""
    if not model_id_or_name:
        return "Knowly-4.3 Q-Jel (Q-Jel)"
    cleaned = model_id_or_name.strip().lower()
    for m in MODEL_CATALOG:
        if (
            cleaned == m["name"].lower()
            or cleaned == m["short_name"].lower()
            or cleaned in m["aliases"]
            or cleaned == m["router_id"].lower()
        ):
            return f"{m['name']} ({m['short_name']})"
    return model_id_or_name.strip()


def normalize_model_choice(input_name: str | None) -> str:
    """Normalizes any input (like '1', 'q-jel', 'gp', 'gpt-6-luna') to canonical name."""
    if not input_name:
        return DEFAULT_MODEL
    cleaned = input_name.strip().lower()
    for m in MODEL_CATALOG:
        if (
            cleaned == m["name"].lower()
            or cleaned == m["short_name"].lower()
            or cleaned in m["aliases"]
            or cleaned == m["router_id"].lower()
        ):
            return m["name"]
    return input_name.strip()


def ensure_9router_running(base_url: str = DEFAULT_BASE_URL) -> bool:
    """Ensures 9Router gateway is running if base_url is pointing to local port 20128."""
    if "20128" not in base_url or ("127.0.0.1" not in base_url and "localhost" not in base_url):
        return True

    # 1. Check if port 20128 is already listening
    s = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    s.settimeout(0.4)
    try:
        s.connect(("127.0.0.1", 20128))
        s.close()
        return True
    except Exception:
        pass
    finally:
        s.close()

    # 2. Attempt to launch 9router in the background
    try:
        flags = 0
        if sys.platform == "win32":
            flags = getattr(subprocess, "CREATE_NO_WINDOW", 0x08000000) | getattr(
                subprocess, "DETACHED_PROCESS", 0x00000008
            )
        subprocess.Popen(
            ["9router", "-p", "20128", "-n", "-t"],
            creationflags=flags,
            shell=True,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        for _ in range(12):
            time.sleep(0.25)
            s = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
            s.settimeout(0.4)
            try:
                s.connect(("127.0.0.1", 20128))
                s.close()
                return True
            except Exception:
                pass
            finally:
                s.close()
    except Exception:
        pass
    return False


def _read_env_file(path: Path) -> dict[str, str]:
    """Parse simple key=value pairs from a .env file."""
    values: dict[str, str] = {}
    if not path.is_file():
        return values
    try:
        with open(path, "r", encoding="utf-8") as f:
            for line in f:
                line = line.strip()
                if not line or line.startswith("#") or "=" not in line:
                    continue
                k, v = line.split("=", 1)
                k = k.strip()
                v = v.strip().strip("'\"")
                if k:
                    values[k] = v
    except Exception:
        pass
    return values


@dataclass
class CLIConfig:
    api_key: str | None = None
    base_url: str = DEFAULT_BASE_URL
    model: str = DEFAULT_MODEL
    backend_url: str = DEFAULT_BACKEND_URL
    jwt_token: str | None = None
    user_email: str | None = None
    system_prompt: str = DEFAULT_SYSTEM_PROMPT
    temperature: float = 0.2
    stream: bool = True
    timeout: float = 60.0

    @classmethod
    def load(
        cls,
        flag_api_key: str | None = None,
        flag_model: str | None = None,
        flag_base_url: str | None = None,
        flag_backend_url: str | None = None,
        flag_no_stream: bool = False,
    ) -> CLIConfig:
        """Load configuration respecting cascading priority."""
        # 1. Start from disk config file
        data: dict[str, Any] = {}
        if CONFIG_FILE.is_file():
            try:
                with open(CONFIG_FILE, "r", encoding="utf-8") as f:
                    data = json.load(f)
            except Exception:
                pass

        # 2. Layer project .env file values
        cwd = Path.cwd()
        env_files = [
            cwd / ".env",
            cwd / "backend" / ".env",
            cwd.parent / ".env",
        ]
        file_env: dict[str, str] = {}
        for ef in env_files:
            file_env.update(_read_env_file(ef))

        # 3. Layer values with proper cascading priority:
        # Flag -> Shell OS Environment -> User ~/.knowly/config.json -> Project .env -> Defaults
        def get_val(data_key: str, *env_keys: str, default: str | None = None) -> str | None:
            for k in env_keys:
                if k in os.environ and os.environ[k].strip():
                    return os.environ[k].strip()
            if data_key in data and str(data[data_key]).strip():
                return str(data[data_key]).strip()
            for k in env_keys:
                if k in file_env and file_env[k].strip():
                    return file_env[k].strip()
            return default

        api_key = (
            flag_api_key
            or get_val("api_key", "KNOWLY_API_KEY", "LLM_API_KEY", "OPENAI_API_KEY", default=DEFAULT_API_KEY)
        )

        base_url = (
            flag_base_url
            or get_val("base_url", "KNOWLY_BASE_URL", "LLM_BASE_URL", "OPENAI_BASE_URL", default=DEFAULT_BASE_URL)
        )

        raw_model = (
            flag_model
            or get_val("model", "KNOWLY_MODEL", "LLM_MODEL", "OPENAI_MODEL", default=DEFAULT_MODEL)
        )
        # Migrate legacy model names (e.g. gpt-4o, gpt-4o-mini) to canonical website model
        if raw_model in ("gpt-4o", "gpt-4o-mini", "default", None):
            model = DEFAULT_MODEL
        else:
            model = normalize_model_choice(raw_model)

        backend_url = (
            flag_backend_url
            or get_val("backend_url", "KNOWLY_API_URL", "KNOWLY_BACKEND_URL", default=DEFAULT_BACKEND_URL)
        )

        jwt_token = (
            get_val("jwt_token", "KNOWLY_TOKEN", "KNOWLY_JWT_TOKEN")
            or data.get("token")
        )

        user_email = data.get("user_email") or data.get("email")
        system_prompt = data.get("system_prompt") or DEFAULT_SYSTEM_PROMPT

        # Determine streaming flag
        stream = not flag_no_stream
        if "stream" in data and flag_no_stream is False:
            stream = bool(data["stream"])

        return cls(
            api_key=api_key,
            base_url=base_url.rstrip("/"),
            model=model,
            backend_url=backend_url.rstrip("/"),
            jwt_token=jwt_token,
            user_email=user_email,
            system_prompt=system_prompt,
            stream=stream,
        )

    def save(self) -> None:
        """Persist current settings to ~/.knowly/config.json."""
        CONFIG_DIR.mkdir(parents=True, exist_ok=True)
        with open(CONFIG_FILE, "w", encoding="utf-8") as f:
            json.dump(asdict(self), f, indent=2)

    def validate_api_key(self) -> str:
        """Ensure an API key is available or raise a helpful error."""
        if self.api_key and self.api_key.strip():
            return self.api_key.strip()
        msg = (
            "API key tidak ditemukan!\n\n"
            "Silakan konfigurasi API key dengan salah satu cara berikut:\n"
            "  1. Jalankan: knowly config set api_key <kunci-api-anda>\n"
            "  2. Set environment variable: export KNOWLY_API_KEY='sk-...'\n"
            "     (Windows CMD: set KNOWLY_API_KEY=sk-...)\n"
            "     (PowerShell : $env:KNOWLY_API_KEY='sk-...')\n"
            "  3. Berikan flag: knowly --api-key <kunci-api-anda> \"pertanyaan\"\n"
            "  4. Tambahkan LLM_API_KEY=... di file .env project."
        )
        raise ValueError(msg)
