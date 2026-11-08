#!/usr/bin/env python3
"""Knowly AI — Command Line Interface Runner (Backend).

Run this script directly from the backend directory:
    python knowly.py status
    python knowly.py login
    python knowly.py docs
    python knowly.py upload path/to/document.pdf
    python knowly.py ask document.pdf "Apa ringkasan dokumen ini?"
    python knowly.py chat document.pdf
"""

import sys
from pathlib import Path

if sys.platform == "win32":
    try:
        if hasattr(sys.stdout, "reconfigure"):
            sys.stdout.reconfigure(encoding="utf-8", errors="replace")
        if hasattr(sys.stderr, "reconfigure"):
            sys.stderr.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass

# Ensure backend directory is on sys.path
backend_dir = Path(__file__).resolve().parent
if str(backend_dir) not in sys.path:
    sys.path.insert(0, str(backend_dir))

from app.cli import main

if __name__ == "__main__":
    main()
