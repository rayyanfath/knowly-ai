"""Centralized subscription business logic: tier limits, quota enforcement, and usage tracking."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any


@dataclass(frozen=True)
class TierLimits:
    """Defines the hard limits for each subscription tier."""
    name: str
    credits_per_month: int
    max_uploads_per_month: int        # -1 = unlimited
    max_file_size_mb: int
    max_pages_per_pdf: int
    max_documents_total: int          # -1 = unlimited
    chat_history_days: int            # -1 = forever
    multi_pdf_workspace: int          # max docs in one workspace
    can_export: bool
    can_compare_docs: bool
    priority_level: str               # "standard" | "fast" | "fastest"
    support_level: str


TIER_LIMITS: dict[str, TierLimits] = {
    "free": TierLimits(
        name="Rhea (Free)",
        credits_per_month=50,
        max_uploads_per_month=3,
        max_file_size_mb=10,
        max_pages_per_pdf=50,
        max_documents_total=5,
        chat_history_days=7,
        multi_pdf_workspace=1,
        can_export=False,
        can_compare_docs=False,
        priority_level="standard",
        support_level="Komunitas",
    ),
    "pro": TierLimits(
        name="Athena",
        credits_per_month=500,
        max_uploads_per_month=30,
        max_file_size_mb=50,
        max_pages_per_pdf=300,
        max_documents_total=-1,
        chat_history_days=-1,
        multi_pdf_workspace=5,
        can_export=True,
        can_compare_docs=False,
        priority_level="fast",
        support_level="Email",
    ),
    "unlimited": TierLimits(
        name="Prometheus",
        credits_per_month=999999,
        max_uploads_per_month=-1,
        max_file_size_mb=200,
        max_pages_per_pdf=1000,
        max_documents_total=-1,
        chat_history_days=-1,
        multi_pdf_workspace=20,
        can_export=True,
        can_compare_docs=True,
        priority_level="fastest",
        support_level="Prioritas 24/7",
    ),
}


def get_tier_limits(tier: str) -> TierLimits:
    return TIER_LIMITS.get(tier.lower(), TIER_LIMITS["free"])


def get_tier_features(tier: str) -> list[str]:
    """Returns a human-readable feature list for the given tier (Indonesian)."""
    limits = get_tier_limits(tier)
    features: list[str] = []

    if tier == "free":
        features = [
            f"{limits.credits_per_month} Kredit AI / bulan",
            f"Maksimal {limits.max_uploads_per_month} unggahan PDF / bulan ({limits.max_file_size_mb} MB/dokumen)",
            f"Halaman maks. {limits.max_pages_per_pdf} per PDF",
            "Model AI Standar (Knowly 2.5 & MiniLM)",
            "Grounded Verifiable Page Citations",
            f"Riwayat chat {limits.chat_history_days} hari",
            "Akses via web, mobile, dan desktop",
        ]
    elif tier == "pro":
        features = [
            f"{limits.credits_per_month} Kredit AI / bulan",
            f"Hingga {limits.max_uploads_per_month} unggahan PDF / bulan ({limits.max_file_size_mb} MB/dokumen)",
            f"Halaman maks. {limits.max_pages_per_pdf} per PDF",
            "Akses Model Flagship (Knowly-4.3 Q-Jel & 3.1 GP)",
            "High-speed vector ingestion & deep search",
            f"Multi-PDF workspace (hingga {limits.multi_pdf_workspace} dokumen)",
            "Ekspor sesi chat ke Markdown, PDF & JSON",
            "Riwayat chat selamanya",
            "Memori percakapan lintas dokumen",
        ]
    else:  # unlimited
        features = [
            "Kredit AI Tanpa Batas (Unlimited)",
            f"Unggahan PDF tanpa batas ({limits.max_file_size_mb} MB/dokumen)",
            f"Halaman maks. {limits.max_pages_per_pdf} per PDF",
            "Dedicated high-speed inference node",
            "Akses prioritas saat traffic tinggi (No queue)",
            f"Multi-dokumen cross-synthesis (hingga {limits.multi_pdf_workspace} dokumen)",
            "Bandingkan dua dokumen side-by-side",
            "Early access ke model Knowly AI generasi terbaru",
            "Audit log keamanan & dukungan prioritas 24/7",
        ]

    return features
