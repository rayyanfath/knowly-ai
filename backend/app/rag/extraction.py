"""Document validation and page-level text extraction (PDF, DOCX, TXT, MD, CSV, JSON, etc.)."""

from __future__ import annotations

import io
import logging
import re
import xml.etree.ElementTree as ET
import zipfile
from dataclasses import dataclass
from typing import Any, Protocol

from app.rag.types import ExtractionError

logger = logging.getLogger(__name__)

_MIN_TEXT_CHARS = 20
_CHARS_PER_PAGE = 2500


@dataclass(frozen=True)
class PageText:
    page_number: int  # 1-based, matches the page number in the original PDF
    text: str


class PdfExtractor(Protocol):
    def extract(self, data: bytes, max_pages: int, filename: str = ...) -> list[PageText]: ...


def sanitize_filename(name: str | None) -> str:
    """Display name only. Files are stored under a generated key, never this name."""
    base = (name or "").replace("\\", "/").split("/")[-1]
    base = re.sub(r"[\x00-\x1f\x7f]", "", base).strip()
    if not base:
        base = "dokumen.pdf"
    return base[:200]


def validate_pdf_bytes(data: bytes, max_bytes: int) -> None:
    """Cheap content checks before any parser touches the file."""
    if not data:
        raise ExtractionError("File kosong.")
    if len(data) > max_bytes:
        raise ExtractionError(
            f"Ukuran file melebihi batas {max_bytes // (1024 * 1024)} MB."
        )
    if b"%PDF-" not in data[:1024]:
        raise ExtractionError("File bukan PDF yang valid.")


ALLOWED_EXTENSIONS = (
    ".pdf", ".docx", ".pptx", ".txt", ".md", ".markdown", ".csv", ".json",
    ".xml", ".log", ".html", ".htm", ".epub",
    ".png", ".jpg", ".jpeg", ".webp", ".bmp", ".gif", ".svg",
)


def validate_document_bytes(data: bytes, filename: str, max_bytes: int) -> None:
    """Validates document bytes for PDF, DOCX, TXT, images, and other supported formats."""
    if not data:
        raise ExtractionError("File kosong.")
    if len(data) > max_bytes:
        raise ExtractionError(
            f"Ukuran file melebihi batas {max_bytes // (1024 * 1024)} MB."
        )

    # Reject binary executables / suspicious magic headers immediately
    exec_headers = (
        b"MZ",                     # Windows PE (.exe, .dll, .sys)
        b"\x7fELF",                # Linux ELF
        b"\xca\xfe\xba\xbe",        # Java .class / Mach-O Fat
        b"\xfe\xed\xfa\xce",        # Mach-O 32-bit
        b"\xfe\xed\xfa\xcf",        # Mach-O 64-bit
        b"\xce\xfa\xed\xfe",        # Mach-O reverse 32-bit
        b"\xcf\xfa\xed\xfe",        # Mach-O reverse 64-bit
    )
    if any(data.startswith(h) for h in exec_headers):
        raise ExtractionError("Berkas biner/program yang dapat dieksekusi dilarang.")

    lower = filename.lower()
    if not any(lower.endswith(ext) for ext in ALLOWED_EXTENSIONS):
        raise ExtractionError(
            "Format berkas tidak didukung. Unggah berkas dokumen (PDF, Word, teks) atau gambar."
        )

    image_extensions = (".png", ".jpg", ".jpeg", ".webp", ".bmp", ".gif", ".svg")
    if any(lower.endswith(ext) for ext in image_extensions):
        return
    if lower.endswith(".pdf"):
        if b"%PDF-" not in data[:1024]:
            raise ExtractionError("File bukan PDF yang valid.")
    elif lower.endswith(".docx"):
        try:
            with zipfile.ZipFile(io.BytesIO(data)) as z:
                if "word/document.xml" not in z.namelist():
                    raise ExtractionError("Berkas Word (DOCX) tidak valid atau rusak.")
        except Exception as exc:
            raise ExtractionError("Berkas Word (DOCX) tidak valid atau rusak.") from exc
    elif lower.endswith(".pptx"):
        try:
            with zipfile.ZipFile(io.BytesIO(data)) as z:
                if not any(n.startswith("ppt/") for n in z.namelist()):
                    raise ExtractionError("Berkas PowerPoint (PPTX) tidak valid atau rusak.")
        except Exception as exc:
            raise ExtractionError("Berkas PowerPoint (PPTX) tidak valid atau rusak.") from exc


def _paginate_text(text: str, max_pages: int) -> list[PageText]:
    """Divides arbitrary text into natural page-like chunks (~2500 chars)."""
    paragraphs = text.split("\n\n")
    pages: list[str] = []
    current_page: list[str] = []
    current_len = 0

    for p in paragraphs:
        p_clean = p.strip()
        if not p_clean:
            continue
        if current_len + len(p_clean) > _CHARS_PER_PAGE and current_page:
            pages.append("\n\n".join(current_page))
            current_page = [p_clean]
            current_len = len(p_clean)
        else:
            current_page.append(p_clean)
            current_len += len(p_clean)

    if current_page:
        pages.append("\n\n".join(current_page))

    if not pages:
        pages = [text.strip()] if text.strip() else []

    if len(pages) > max_pages:
        raise ExtractionError(
            f"Dokumen memiliki perkiraan {len(pages)} halaman; batas maksimum {max_pages}."
        )

    return [PageText(page_number=i + 1, text=p) for i, p in enumerate(pages)]


def _safe_xml_parse(xml_bytes: bytes) -> ET.Element:
    """Safely parse XML bytes, rejecting DTD entity expansion / XXE attacks."""
    if b"<!DOCTYPE" in xml_bytes or b"<!ENTITY" in xml_bytes:
        raise ExtractionError("Berkas dokumen mengandung entitas XML tidak aman (DTD/ENTITY).")
    return ET.fromstring(xml_bytes)


def _extract_docx(data: bytes, max_pages: int) -> list[PageText]:
    """Extracts text paragraphs from a Word .docx file via standard library."""
    try:
        with zipfile.ZipFile(io.BytesIO(data)) as z:
            xml_content = z.read("word/document.xml")
        tree = _safe_xml_parse(xml_content)
        ns = {"w": "http://schemas.openxmlformats.org/wordprocessingml/2006/main"}
        paragraphs: list[str] = []
        for p in tree.iterfind(".//w:p", ns):
            texts = [node.text for node in p.iterfind(".//w:t", ns) if node.text]
            if texts:
                paragraphs.append("".join(texts))
        full_text = "\n\n".join(paragraphs)
        if len(full_text.strip()) < _MIN_TEXT_CHARS:
            raise ExtractionError("Tidak ada teks yang dapat diekstrak dari berkas Word ini.")
        return _paginate_text(full_text, max_pages)
    except ExtractionError:
        raise
    except Exception as exc:
        raise ExtractionError("Gagal membaca berkas Word (DOCX).") from exc


def _extract_pptx(data: bytes, max_pages: int) -> list[PageText]:
    """Extracts slide text from a PowerPoint .pptx file via standard library."""
    try:
        with zipfile.ZipFile(io.BytesIO(data)) as z:
            slide_names = [n for n in z.namelist() if re.match(r"^ppt/slides/slide\d+\.xml$", n)]
            if not slide_names:
                raise ExtractionError("Berkas PowerPoint (PPTX) tidak memiliki slide yang dapat dibaca.")

            def _slide_num(name: str) -> int:
                m = re.search(r"slide(\d+)\.xml", name)
                return int(m.group(1)) if m else 999999

            slide_names.sort(key=_slide_num)

            if len(slide_names) > max_pages:
                raise ExtractionError(
                    f"Presentasi memiliki {len(slide_names)} slide; batas maksimum {max_pages}."
                )

            ns = {"a": "http://schemas.openxmlformats.org/drawingml/2006/main"}
            pages: list[PageText] = []

            for idx, slide_path in enumerate(slide_names, start=1):
                xml_content = z.read(slide_path)
                tree = _safe_xml_parse(xml_content)
                texts = [node.text for node in tree.iterfind(".//a:t", ns) if node.text]
                slide_text = " ".join("".join(texts).split()).strip()
                if not slide_text:
                    slide_text = f"[Slide {idx} - Tanpa teks / Gambar konten]"
                pages.append(PageText(page_number=idx, text=slide_text))

            total_text = "".join(p.text for p in pages if not p.text.startswith("[Slide"))
            if len(total_text.strip()) < _MIN_TEXT_CHARS:
                raise ExtractionError("Tidak ada teks yang dapat diekstrak dari berkas presentasi PPTX ini.")

            return pages
    except ExtractionError:
        raise
    except Exception as exc:
        raise ExtractionError("Gagal membaca berkas PowerPoint (PPTX).") from exc


class PyMuPDFExtractor:
    def __init__(self, llm: Any = None) -> None:
        self._llm = llm

    def extract(self, data: bytes, max_pages: int, filename: str = "") -> list[PageText]:
        lower = filename.lower()

        # Word document
        if lower.endswith(".docx"):
            return _extract_docx(data, max_pages)

        # PowerPoint presentation
        if lower.endswith(".pptx"):
            return _extract_pptx(data, max_pages)

        # Image formats (.png, .jpg, .jpeg, .webp, .bmp, .gif, .svg)
        image_extensions = (".png", ".jpg", ".jpeg", ".webp", ".bmp", ".gif", ".svg")
        if any(lower.endswith(ext) for ext in image_extensions):
            mime_map = {
                "png": "image/png",
                "jpg": "image/jpeg",
                "jpeg": "image/jpeg",
                "webp": "image/webp",
                "bmp": "image/bmp",
                "gif": "image/gif",
                "svg": "image/svg+xml",
            }
            ext = lower.rsplit(".", 1)[-1] if "." in lower else "png"
            mime_type = mime_map.get(ext, "image/png")

            # 1. Vision AI Extraction:
            if self._llm is not None and hasattr(self._llm, "complete_vision"):
                try:
                    vision_system = (
                        "Anda adalah sistem OCR dan analisis dokumen visual berakurasi tinggi. "
                        "Tugas Anda adalah membaca, mentranskripsikan, dan mendeskripsikan secara lengkap seluruh isi gambar/dokumen visual ini "
                        "secara teliti dan terstruktur dalam bahasa aslinya."
                    )
                    vision_prompt = (
                        f"Baca dan transkripsikan seluruh isi dari gambar '{filename}' ini secara menyeluruh:\n"
                        "1. Seluruh teks, tulisan tangan/ketikan, judul, soal, jawaban, nomor, rumus, kode, dan keterangan yang terlihat.\n"
                        "2. Jika terdapat tabel, diagram, bagan, grafik, atau formulir, transkripsikan struktur dan nilai setiap data dengan sangat jelas.\n"
                        "3. Berikan deskripsi konteks visual penting yang terkandung di dalam gambar.\n"
                        "PENTING: Jangan meringkas atau melewatkan teks penting, agar sistem pencarian dan tanya-jawab dapat memberikan jawaban yang akurat."
                    )
                    extracted = self._llm.complete_vision(
                        system=vision_system,
                        prompt=vision_prompt,
                        image_bytes=data,
                        mime_type=mime_type,
                    )
                    if extracted and len(extracted.strip()) >= _MIN_TEXT_CHARS:
                        return _paginate_text(extracted.strip(), max_pages)
                except Exception as exc:
                    logger.warning("vision_extraction_failed", extra={"ctx": {"filename": filename, "error": str(exc)}})

            # 2. PyMuPDF OCR / Text extraction fallback:
            import fitz
            try:
                img_doc = fitz.open(stream=data, filetype=ext)
                pdf_bytes = img_doc.convert_to_pdf()
                pdf_doc = fitz.open("pdf", pdf_bytes)
                text = ""
                if pdf_doc.page_count > 0:
                    page = pdf_doc.load_page(0)
                    text = page.get_text("text") or ""
                    if len(text.strip()) < _MIN_TEXT_CHARS and hasattr(page, "get_textpage_ocr"):
                        try:
                            tp = page.get_textpage_ocr(language="ind+eng")
                            text = page.get_text("text", textpage=tp) or ""
                        except Exception:
                            pass
                pdf_doc.close()
                img_doc.close()
                if len(text.strip()) >= _MIN_TEXT_CHARS:
                    return _paginate_text(text, max_pages)
            except Exception:
                pass

            # 3. Fallback info text:
            fallback = (
                f"[Dokumen Gambar: {filename}]\n"
                f"Ukuran: {len(data) // 1024} KB.\n"
                "Berkas gambar telah disimpan dan siap dianalisis oleh Knowly AI."
            )
            return [PageText(page_number=1, text=fallback)]

        # Plain text, Markdown, CSV, JSON, HTML
        text_extensions = (".txt", ".md", ".markdown", ".csv", ".json", ".html", ".htm", ".log", ".xml")
        if any(lower.endswith(ext) for ext in text_extensions):
            try:
                text = data.decode("utf-8")
            except UnicodeDecodeError:
                text = data.decode("latin-1", errors="replace")
            if len(text.strip()) < _MIN_TEXT_CHARS:
                raise ExtractionError("Tidak ada teks yang dapat diekstrak dari berkas teks ini.")
            return _paginate_text(text, max_pages)

        # PDF or formats handled by PyMuPDF (PDF, EPUB, XPS, etc.)
        import fitz  # PyMuPDF; imported lazily so the module loads without it

        is_pdf = b"%PDF-" in data[:1024] or lower.endswith(".pdf")
        filetype = "pdf" if is_pdf else (lower.rsplit(".", 1)[-1] if "." in lower else "pdf")

        try:
            doc = fitz.open(stream=data, filetype=filetype)
        except Exception:
            # Fallback to UTF-8 text if PyMuPDF cannot open
            try:
                text = data.decode("utf-8")
                if len(text.strip()) >= _MIN_TEXT_CHARS:
                    return _paginate_text(text, max_pages)
            except Exception:
                pass
            raise ExtractionError("Dokumen tidak dapat dibuka atau format berkas rusak.")

        try:
            if doc.needs_pass:
                raise ExtractionError("Dokumen dilindungi password dan tidak dapat diproses.")
            if doc.page_count > max_pages:
                raise ExtractionError(
                    f"Dokumen memiliki {doc.page_count} halaman; batas maksimum {max_pages}."
                )
            pages: list[PageText] = []
            for index in range(doc.page_count):
                text = doc.load_page(index).get_text("text") or ""
                pages.append(PageText(page_number=index + 1, text=text))
        except ExtractionError:
            raise
        except Exception as exc:
            raise ExtractionError("Dokumen tidak dapat dibaca.") from exc
        finally:
            doc.close()

        if sum(len(p.text.strip()) for p in pages) < _MIN_TEXT_CHARS:
            raise ExtractionError(
                "Tidak ada teks yang dapat diekstrak. Dokumen hasil scan (gambar) belum didukung."
            )
        return pages
