"""Comprehensive unit tests for Knowly AI CLI modules:
config, formatter, client, and interactive REPL.
"""

from __future__ import annotations

import io
import json
import os
import sys
from pathlib import Path
from unittest.mock import MagicMock, patch

import pytest

from app.cli.client import (
    AuthError,
    CLIError,
    KnowlyAIClient,
    NetworkError,
    RateLimitError,
    ServerError,
)
from app.cli.config import CLIConfig
from app.cli.formatter import render_markdown, style
from app.cli.main import _read_file_context, _read_stdin, build_prompt_parser, build_subcommands_parser
from app.cli.repl import InteractiveSession


def test_config_priority(tmp_path: Path):
    """Verifies that flags take priority over config files, which take priority over defaults."""
    cfg_file = tmp_path / "config.json"
    cfg_file.write_text(json.dumps({"model": "model-from-file", "api_key": "key-from-file"}))

    with patch("app.cli.config.CONFIG_FILE", cfg_file):
        # 1. From file
        cfg = CLIConfig.load()
        assert cfg.model == "model-from-file"
        assert cfg.api_key == "key-from-file"

        # 2. Flag overrides file
        cfg_flag = CLIConfig.load(flag_model="flag-model", flag_api_key="flag-key")
        assert cfg_flag.model == "flag-model"
        assert cfg_flag.api_key == "flag-key"


def test_config_validate_api_key_raises_when_empty():
    cfg = CLIConfig(api_key=None)
    with pytest.raises(ValueError, match="API key tidak ditemukan"):
        cfg.validate_api_key()


def test_markdown_rendering():
    raw = "# Header 1\n- Item 1\n* Item 2\n```python\nprint('hello')\n```\n**bold text** and `code`"
    rendered = render_markdown(raw)
    assert "Header 1" in rendered
    assert "Item 1" in rendered
    assert "print('hello')" in rendered
    assert "bold text" in rendered


def test_read_file_context(tmp_path: Path):
    sample_file = tmp_path / "sample.py"
    sample_file.write_text("def add(a, b): return a + b\n")

    context = _read_file_context(str(sample_file))
    assert "sample.py" in context
    assert "def add(a, b): return a + b" in context


def test_read_stdin_pipe():
    with patch("sys.stdin.isatty", return_value=False):
        with patch("sys.stdin.read", return_value="Error: Connection refused\n"):
            piped = _read_stdin()
            assert piped == "Error: Connection refused"


def test_repl_slash_commands():
    cfg = CLIConfig(model="gpt-4o-mini", api_key="test-key")
    mock_client = MagicMock()
    session = InteractiveSession(mock_client, cfg)

    # 1. /model command with alias resolution
    session.handle_slash_command("/model gp")
    assert session.model == "Knowly-3.1 GP"
    session.handle_slash_command("/model q-jel")
    assert session.model == "Knowly-4.3 Q-Jel"

    # 1b. /lang command
    session.handle_slash_command("/lang id")
    assert "Bahasa Indonesia" in session.system_prompt
    session.handle_slash_command("/lang en")
    assert "English" in session.system_prompt

    # 2. /clear command
    session.messages.append({"role": "user", "content": "Hai"})
    session.messages.append({"role": "assistant", "content": "Halo"})
    assert len(session.messages) == 3
    session.handle_slash_command("/clear")
    assert len(session.messages) == 1  # Only system prompt remains

    # 3. /system command
    session.handle_slash_command("/system Kamu asisten fisika")
    assert session.messages[0]["content"] == "Kamu asisten fisika"

    # 4. /save command
    save_path = Path("test_save_chat.md")
    try:
        session.handle_slash_command(f"/save {save_path}")
        assert save_path.exists()
        content = save_path.read_text(encoding="utf-8")
        assert "Sesi Percakapan Knowly AI" in content
    finally:
        if save_path.exists():
            save_path.unlink()


def test_client_stream_sse_parsing():
    cfg = CLIConfig(api_key="test-key", base_url="http://test.api/v1")
    client = KnowlyAIClient(cfg)

    # Mock SSE stream response
    sse_lines = [
        b'data: {"choices":[{"delta":{"content":"Halo"}}]}\n',
        b'data: {"choices":[{"delta":{"content":" dari"}}]}\n',
        b'data: {"choices":[{"delta":{"content":" Knowly"}}]}\n',
        b'data: [DONE]\n',
    ]

    mock_resp = MagicMock()
    mock_resp.status_code = 200
    mock_resp.iter_lines.return_value = [l.decode("utf-8") for l in sse_lines]

    mock_stream = MagicMock()
    mock_stream.__enter__.return_value = mock_resp

    with patch.object(client._http, "stream", return_value=mock_stream):
        tokens = list(client.stream_chat([{"role": "user", "content": "Hi"}]))
        assert tokens == ["Halo", " dari", " Knowly"]


def test_client_error_classification():
    cfg = CLIConfig(api_key="test-key", base_url="http://test.api/v1")
    client = KnowlyAIClient(cfg)

    # 401 Auth error
    mock_resp_401 = MagicMock()
    mock_resp_401.status_code = 401
    mock_stream_401 = MagicMock()
    mock_stream_401.__enter__.return_value = mock_resp_401

    with patch.object(client._http, "stream", return_value=mock_stream_401):
        with pytest.raises(AuthError):
            list(client.stream_chat([{"role": "user", "content": "Hi"}]))

    # 429 Rate limit error
    mock_resp_429 = MagicMock()
    mock_resp_429.status_code = 429
    mock_stream_429 = MagicMock()
    mock_stream_429.__enter__.return_value = mock_resp_429

    with patch.object(client._http, "stream", return_value=mock_stream_429):
        with pytest.raises(RateLimitError):
            list(client.stream_chat([{"role": "user", "content": "Hi"}]))


def test_model_alias_and_display_name_resolution():
    from app.cli.config import get_model_display_name, normalize_model_choice, resolve_model_id

    # Test Q-Jel
    assert resolve_model_id("Q-Jel") == "cx/gpt-6-luna"
    assert resolve_model_id("q-jel") == "cx/gpt-6-luna"
    assert resolve_model_id("Knowly-4.3 Q-Jel") == "cx/gpt-6-luna"
    assert "Knowly-4.3 Q-Jel" in get_model_display_name("cx/gpt-6-luna")

    # Test GP
    assert resolve_model_id("gp") == "cx/gpt-5.6-terra"
    assert resolve_model_id("Knowly-3.1 GP") == "cx/gpt-5.6-terra"

    # Test Knowly 2.5
    assert resolve_model_id("Knowly 2.5") == "cx/gpt-5.6-luna"
    assert resolve_model_id("claude-3.5") == "cx/gpt-5.6-luna"

    # Test MiniLM
    assert resolve_model_id("minilm") == "ag/gemini-3.8-flash-low"
    assert resolve_model_id("local-minilm") == "ag/gemini-3.8-flash-low"

    # Normalization
    assert normalize_model_choice("1") == "Knowly-4.3 Q-Jel"
    assert normalize_model_choice("2") == "Knowly-3.1 GP"
