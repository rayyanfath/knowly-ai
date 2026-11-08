"""Minimal forward-only SQL migration runner.

Usage: python -m app.db.migrate
Applied migrations are recorded in schema_migrations and are never re-run.
"""

from __future__ import annotations

import logging
from pathlib import Path

import psycopg

from app.core.config import load_settings
from app.core.logging import configure_logging

logger = logging.getLogger(__name__)
MIGRATIONS_DIR = Path(__file__).resolve().parents[2] / "migrations"


def run_migrations(database_url: str, embedding_dim: int) -> list[str]:
    applied_now: list[str] = []
    with psycopg.connect(database_url, autocommit=False) as conn:
        conn.execute(
            "CREATE TABLE IF NOT EXISTS schema_migrations ("
            "version text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())"
        )
        # Serialize concurrent runners (e.g. several containers starting together).
        conn.execute("SELECT pg_advisory_xact_lock(727274)")
        done = {row[0] for row in conn.execute("SELECT version FROM schema_migrations")}
        for path in sorted(MIGRATIONS_DIR.glob("*.sql")):
            if path.name in done:
                continue
            sql = path.read_text(encoding="utf-8").replace("{{EMBEDDING_DIM}}", str(int(embedding_dim)))
            conn.execute(sql)
            conn.execute("INSERT INTO schema_migrations (version) VALUES (%s)", (path.name,))
            applied_now.append(path.name)
        conn.commit()
    return applied_now


def main() -> None:
    configure_logging()
    settings = load_settings()
    applied = run_migrations(settings.database_url, settings.embedding_dimension)
    logger.info("migrations_applied", extra={"ctx": {"applied": applied}})


if __name__ == "__main__":
    main()
