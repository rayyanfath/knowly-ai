"""Embedding providers behind one small interface."""

from __future__ import annotations

import hashlib
import math
import re
from typing import Protocol

from app.rag.types import EmbeddingError


class Embedder(Protocol):
    model_name: str
    dimension: int

    def embed_documents(self, texts: list[str]) -> list[list[float]]: ...

    def embed_query(self, text: str) -> list[float]: ...


def _normalize(vec: list[float]) -> list[float]:
    norm = math.sqrt(sum(v * v for v in vec))
    return [v / norm for v in vec] if norm else vec


class HashingEmbedder:
    """Deterministic bag-of-words feature hashing.

    Needs no model download. Matches on shared words only (not semantics), so it is
    meant for tests and offline development, not production quality.
    """

    def __init__(self, dimension: int = 384) -> None:
        self.dimension = dimension
        self.model_name = f"hashing-{dimension}"

    def _embed(self, text: str) -> list[float]:
        vec = [0.0] * self.dimension
        for word in re.findall(r"\w+", text.lower()):
            digest = hashlib.blake2b(word.encode("utf-8"), digest_size=8).digest()
            bucket = int.from_bytes(digest[:4], "big") % self.dimension
            sign = 1.0 if digest[4] % 2 == 0 else -1.0
            vec[bucket] += sign
        return _normalize(vec)

    def embed_documents(self, texts: list[str]) -> list[list[float]]:
        return [self._embed(t) for t in texts]

    def embed_query(self, text: str) -> list[float]:
        return self._embed(text)


class SentenceTransformerEmbedder:
    def __init__(self, model_name: str, dimension: int) -> None:
        from sentence_transformers import SentenceTransformer  # lazy: heavy import

        self.model_name = model_name
        self._model = SentenceTransformer(model_name)
        actual = self._model.get_sentence_embedding_dimension()
        if actual != dimension:
            raise EmbeddingError(
                f"EMBEDDING_DIMENSION={dimension} tidak cocok dengan model {model_name} "
                f"(dimensi {actual})."
            )
        self.dimension = dimension

    def embed_documents(self, texts: list[str]) -> list[list[float]]:
        vectors = self._model.encode(texts, normalize_embeddings=True, batch_size=32)
        return [v.tolist() for v in vectors]

    def embed_query(self, text: str) -> list[float]:
        return self.embed_documents([text])[0]


class OpenAICompatEmbedder:
    def __init__(
        self, base_url: str, api_key: str, model_name: str, dimension: int, timeout: float = 60.0
    ) -> None:
        import httpx

        self.model_name = model_name
        self.dimension = dimension
        self._client = httpx.Client(
            base_url=base_url.rstrip("/"),
            headers={"Authorization": f"Bearer {api_key}"},
            timeout=timeout,
        )

    def embed_documents(self, texts: list[str]) -> list[list[float]]:
        out: list[list[float]] = []
        for i in range(0, len(texts), 64):
            batch = texts[i : i + 64]
            try:
                resp = self._client.post("/embeddings", json={"model": self.model_name, "input": batch})
                resp.raise_for_status()
                data = sorted(resp.json()["data"], key=lambda d: d["index"])
            except Exception as exc:  # network, HTTP status, or malformed payload
                raise EmbeddingError("Layanan embedding gagal merespons.") from exc
            out.extend(_normalize([float(x) for x in d["embedding"]]) for d in data)
        return out

    def embed_query(self, text: str) -> list[float]:
        return self.embed_documents([text])[0]


def build_embedder(provider: str, model: str, dimension: int, base_url: str, api_key: str) -> Embedder:
    if provider == "hashing":
        return HashingEmbedder(dimension)
    if provider == "sentence-transformers":
        return SentenceTransformerEmbedder(model, dimension)
    if provider == "openai":
        return OpenAICompatEmbedder(base_url, api_key, model, dimension)
    raise ValueError(f"Unknown embedding provider: {provider}")
