import pytest

from app.rag.chunking import chunk_pages, split_text
from app.rag.extraction import (
    PageText,
    PyMuPDFExtractor,
    sanitize_filename,
    validate_document_bytes,
    validate_pdf_bytes,
)
from app.rag.types import ExtractionError


def words(n: int, prefix: str = "w") -> str:
    return " ".join(f"{prefix}{i}" for i in range(n))


def test_short_text_is_single_chunk():
    assert split_text("satu dua tiga", 10, 2) == ["satu dua tiga"]


def test_empty_and_whitespace_produce_no_chunks():
    assert split_text("", 10, 2) == []
    assert split_text("  \n\t ", 10, 2) == []


def test_chunk_size_and_overlap():
    chunks = split_text(words(25), size=10, overlap=3)
    assert [len(c.split()) for c in chunks] == [10, 10, 10, 4]
    # consecutive chunks share exactly `overlap` words
    assert chunks[0].split()[-3:] == chunks[1].split()[:3]
    assert chunks[1].split()[-3:] == chunks[2].split()[:3]


def test_every_word_is_covered_and_no_tiny_duplicate_tail():
    text = words(20)
    chunks = split_text(text, size=10, overlap=4)
    covered = set()
    for c in chunks:
        covered.update(c.split())
    assert covered == set(text.split())
    # last chunk ends exactly at the final word and is not fully contained in the previous one
    assert chunks[-1].split()[-1] == "w19"
    assert set(chunks[-1].split()) - set(chunks[-2].split())


def test_exact_multiple_does_not_emit_redundant_chunk():
    chunks = split_text(words(10), size=10, overlap=2)
    assert len(chunks) == 1


def test_preserves_inner_line_breaks():
    assert split_text("a b\nc d", 10, 0) == ["a b\nc d"]


def test_invalid_overlap_rejected():
    with pytest.raises(ValueError):
        split_text("a b c", 5, 5)
    with pytest.raises(ValueError):
        split_text("a b c", 5, -1)


def test_chunks_never_span_pages_and_keep_page_numbers():
    pages = [PageText(1, words(12, "a")), PageText(2, ""), PageText(3, words(5, "c"))]
    drafts = chunk_pages(pages, size=10, overlap=2)
    assert [d.chunk_index for d in drafts] == list(range(len(drafts)))
    for d in drafts:
        prefix = d.content.split()[0][0]
        assert (d.page_number == 1 and prefix == "a") or (d.page_number == 3 and prefix == "c")
    assert {d.page_number for d in drafts} == {1, 3}  # empty page 2 yields nothing


def test_validate_pdf_bytes():
    validate_pdf_bytes(b"%PDF-1.7 hello", 1000)
    with pytest.raises(ExtractionError):
        validate_pdf_bytes(b"", 1000)
    with pytest.raises(ExtractionError):
        validate_pdf_bytes(b"MZ\x90\x00 not a pdf", 1000)
    with pytest.raises(ExtractionError):
        validate_pdf_bytes(b"%PDF-" + b"x" * 2000, 1000)


def test_sanitize_filename_strips_paths_and_control_chars():
    assert sanitize_filename("../../etc/passwd") == "passwd"
    assert sanitize_filename("C:\\Users\\a\\modul.pdf") == "modul.pdf"
    assert sanitize_filename("a\x00b\n.pdf") == "ab.pdf"
    assert sanitize_filename("") == "dokumen.pdf"
    assert sanitize_filename(None) == "dokumen.pdf"
    assert len(sanitize_filename("x" * 500 + ".pdf")) == 200


def test_validate_and_extract_text_and_docx():
    import io
    import zipfile

    # TXT test
    txt_data = b"Ini adalah berkas teks dokumen untuk pengujian sistem RAG Knowly AI."
    validate_document_bytes(txt_data, "catatan.txt", 10_000)
    extractor = PyMuPDFExtractor()
    pages = extractor.extract(txt_data, 5, "catatan.txt")
    assert len(pages) == 1
    assert "Knowly AI" in pages[0].text

    # DOCX test
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w") as z:
        z.writestr(
            "word/document.xml",
            '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">'
            "<w:body><w:p><w:r><w:t>Ini adalah paragraf berkas Word yang valid untuk ekstraksi teks.</w:t></w:r></w:p>"
            "</w:body></w:document>",
        )
    docx_data = buf.getvalue()
    validate_document_bytes(docx_data, "proposal.docx", 10_000)
    pages = extractor.extract(docx_data, 5, "proposal.docx")
    assert len(pages) == 1
    assert "paragraf berkas Word" in pages[0].text

    # Image test with Vision extractor
    class FakeVisionLLM:
        def complete_vision(self, system, prompt, image_bytes, mime_type="image/png", model=None):
            return "Hasil ekstraksi teks dari gambar: Soal Matematika 1 + 1 = 2 dan penjelasan grafik lengkap."

    img_data = b"\x89PNG\r\n\x1a\n" + b"\x00" * 50
    validate_document_bytes(img_data, "soal.png", 10_000)
    vision_extractor = PyMuPDFExtractor(llm=FakeVisionLLM())
    pages = vision_extractor.extract(img_data, 5, "soal.png")
    assert len(pages) == 1
    assert "Soal Matematika 1 + 1 = 2" in pages[0].text
