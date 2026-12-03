from __future__ import annotations

import logging
import uuid
from datetime import timedelta

from app.core.errors import NotFound, ValidationFailed
from app.domain import Document
from app.rag.chunking import chunk_pages
from app.rag.embeddings import Embedder
from app.rag.extraction import PdfExtractor, sanitize_filename, validate_document_bytes, validate_pdf_bytes
from app.rag.types import EmbeddingError, ExtractionError, RagConfig
from app.services.alerts import AlertService
from app.services.repository import Repository
from app.services.storage import FileStorage

logger = logging.getLogger(__name__)

GENERIC_FAILURE = "Pemrosesan dokumen gagal. Coba unggah ulang atau hapus dokumen ini."
STALE_FAILURE = "Pemrosesan terhenti sebelum selesai. Hapus lalu unggah ulang dokumen ini."


class DocumentService:
    def __init__(
        self,
        repo: Repository,
        storage: FileStorage,
        embedder: Embedder,
        extractor: PdfExtractor,
        config: RagConfig,
        alerts: AlertService | None = None,
    ) -> None:
        self._repo = repo
        self._storage = storage
        self._embedder = embedder
        self._extractor = extractor
        self._cfg = config
        self._alerts = alerts

    def upload(self, user_id: uuid.UUID, filename: str | None, data: bytes) -> Document:
        """Validates and stores the file; processing happens later in ingest()."""
        clean_name = sanitize_filename(filename)
        try:
            validate_document_bytes(data, clean_name, self._cfg.max_upload_bytes)
        except ExtractionError as exc:
            raise ValidationFailed(str(exc)) from None

        ext = clean_name.rsplit(".", 1)[-1].lower() if "." in clean_name else "pdf"
        key = f"{uuid.uuid4().hex}.{ext}"
        doc = self._repo.create_document(user_id, clean_name, key, len(data))
        try:
            self._storage.save(key, data)
        except Exception:
            self._repo.delete_document(user_id, doc.id)
            raise
        self._repo.set_document_status(doc.id, "processing")
        return self._require(user_id, doc.id)

    def ingest(self, user_id: uuid.UUID, document_id: uuid.UUID) -> None:
        """Extract → chunk → embed → store. Safe to call twice: only `processing` docs run."""
        doc = self._repo.get_document(user_id, document_id)
        if doc is None or doc.status != "processing":
            return
        try:
            data = self._storage.load(doc.storage_key)
            try:
                pages = self._extractor.extract(data, self._cfg.max_pages, doc.filename)
            except TypeError:
                pages = self._extractor.extract(data, self._cfg.max_pages)
            drafts = chunk_pages(pages, self._cfg.chunk_size_tokens, self._cfg.chunk_overlap_tokens)
            if not drafts:
                raise ExtractionError("Tidak ada teks yang dapat diekstrak dari dokumen ini.")
            vectors = self._embedder.embed_documents([d.content for d in drafts])
            if len(vectors) != len(drafts) or any(len(v) != self._embedder.dimension for v in vectors):
                raise EmbeddingError("Embedding tidak sesuai dengan jumlah chunk atau dimensi model.")
            self._repo.complete_ingestion(
                document_id=doc.id,
                user_id=user_id,
                page_count=len(pages),
                chunks=drafts,
                embeddings=vectors,
                embedding_model=self._embedder.model_name,
                embedding_dim=self._embedder.dimension,
            )
        except ExtractionError as exc:
            self._repo.mark_document_failed(doc.id, str(exc))
        except Exception as exc:
            logger.error(
                "ingestion_failed",
                extra={"ctx": {"document_id": str(doc.id), "exc_type": type(exc).__name__}},
            )
            self._repo.mark_document_failed(doc.id, GENERIC_FAILURE)
            if self._alerts is not None:
                self._alerts.notify(
                    category="ingestion_error",
                    severity="WARNING",
                    title=f"Gagal Memproses Dokumen ({type(exc).__name__})",
                    summary="Terjadi error sistem tak terduga saat ekstraksi atau embedding dokumen.",
                    dedup_key=type(exc).__name__,
                    error_type=type(exc).__name__,
                    details=str(exc),
                    extra={"Document ID": str(doc.id)},
                )

    def get(self, user_id: uuid.UUID, document_id: uuid.UUID) -> Document:
        return self._require(user_id, document_id)

    def list(
        self, user_id: uuid.UUID, query: str | None, status: str | None, limit: int, offset: int
    ) -> tuple[list[Document], int]:
        return self._repo.list_documents(user_id, query, status, limit, offset)

    def read_file(self, user_id: uuid.UUID, document_id: uuid.UUID) -> tuple[Document, bytes]:
        doc = self._require(user_id, document_id)
        try:
            return doc, self._storage.load(doc.storage_key)
        except FileNotFoundError:
            raise NotFound("File dokumen tidak ditemukan.") from None

    def delete(self, user_id: uuid.UUID, document_id: uuid.UUID) -> None:
        deleted = self._repo.delete_document(user_id, document_id)
        if deleted is None:
            raise NotFound("Dokumen tidak ditemukan.")
        try:
            self._storage.delete(deleted.storage_key)
        except Exception:
            # The DB rows are already gone; an orphaned file is logged for later cleanup.
            logger.error(
                "orphaned_file_after_delete",
                extra={"ctx": {"document_id": str(deleted.id), "storage_key": deleted.storage_key}},
            )

    def recover_stuck(self, older_than_minutes: int) -> int:
        return self._repo.fail_stale_documents(timedelta(minutes=older_than_minutes), STALE_FAILURE)

    def _require(self, user_id: uuid.UUID, document_id: uuid.UUID) -> Document:
        doc = self._repo.get_document(user_id, document_id)
        if doc is None:
            raise NotFound("Dokumen tidak ditemukan.")
        return doc
