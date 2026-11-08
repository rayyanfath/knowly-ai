"""Knowly AI — Command Line Interface package."""

__version__ = "1.0.0"

from app.cli.main import build_parser, main

__all__ = ["main", "build_parser", "__version__"]
