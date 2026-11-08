"""Tiny Indonesian/English detector, used only to pick the wording of fixed messages."""

from __future__ import annotations

import re

_ID = {
    "yang", "dan", "di", "ke", "dari", "untuk", "dengan", "apa", "bagaimana", "siapa",
    "mengapa", "kenapa", "adalah", "itu", "ini", "pada", "dalam", "tidak", "bisa",
    "apakah", "jelaskan", "berapa", "kapan", "dimana", "saya", "anda", "akan", "atau",
    "oleh", "sebagai", "ada", "juga", "dokumen", "menurut",
}
_EN = {
    "the", "and", "of", "to", "in", "is", "are", "what", "how", "who", "why", "does",
    "do", "which", "for", "with", "that", "this", "can", "when", "where", "explain",
    "about", "from", "was", "not", "be", "document", "according",
}

NO_ANSWER = {
    "id": (
        "Maaf, dokumen ini tidak memuat informasi yang cukup untuk menjawab pertanyaan "
        "tersebut. Coba ubah pertanyaan atau pilih dokumen lain."
    ),
    "en": (
        "The document does not contain enough information to answer this question. "
        "Try rephrasing your question or choosing another document."
    ),
}


def detect_language(text: str) -> str:
    words = re.findall(r"[a-zA-Z']+", text.lower())
    id_hits = sum(w in _ID for w in words)
    en_hits = sum(w in _EN for w in words)
    return "en" if en_hits > id_hits else "id"


def no_answer_message(question: str) -> str:
    return NO_ANSWER[detect_language(question)]
