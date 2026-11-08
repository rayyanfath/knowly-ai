"""URL content ingestion for Web articles and YouTube video transcripts."""

from __future__ import annotations

import html
import json
import logging
import re
from urllib.parse import parse_qs, urlparse

import httpx

logger = logging.getLogger(__name__)


def is_youtube_url(url: str) -> str | None:
    """Returns video ID if URL is a YouTube video, otherwise None."""
    parsed = urlparse(url)
    hostname = (parsed.hostname or "").lower()

    if "youtube.com" in hostname:
        if parsed.path == "/watch":
            qs = parse_qs(parsed.query)
            v = qs.get("v")
            if v and len(v[0]) >= 5:
                return v[0]
        elif parsed.path.startswith("/shorts/"):
            return parsed.path.split("/")[2]
        elif parsed.path.startswith("/embed/"):
            return parsed.path.split("/")[2]
    elif "youtu.be" in hostname:
        parts = parsed.path.strip("/").split("/")
        if parts and len(parts[0]) >= 5:
            return parts[0]

    return None


async def fetch_youtube_content(url: str, video_id: str) -> tuple[str, bytes]:
    """Fetches YouTube video metadata and transcript/subtitles, returning (filename, bytes)."""
    title = f"YouTube Video ({video_id})"
    transcript_text = ""

    headers = {
        "User-Agent": (
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
            "(KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
        ),
        "Accept-Language": "en-US,en;q=0.9,id;q=0.8",
    }

    async with httpx.AsyncClient(headers=headers, follow_redirects=True, timeout=15.0) as client:
        # 1. Fetch video page to get title and caption tracks
        try:
            resp = await client.get(f"https://www.youtube.com/watch?v={video_id}")
            if resp.status_code == 200:
                html_text = resp.text

                # Extract title
                title_match = re.search(r"<title>(.*?)</title>", html_text, re.IGNORECASE)
                if title_match:
                    raw_title = title_match.group(1).replace("- YouTube", "").strip()
                    if raw_title:
                        title = html.unescape(raw_title)

                # Look for player response JSON containing captions
                captions_match = re.search(r'"captionTracks":\s*(\[.*?\])', html_text)
                if captions_match:
                    try:
                        tracks = json.loads(captions_match.group(1))
                        if tracks:
                            # Prefer Indonesian or English track, or fallback to first
                            selected_track = tracks[0]
                            for t in tracks:
                                lang_code = t.get("languageCode", "").lower()
                                if lang_code in ("id", "en"):
                                    selected_track = t
                                    break

                            base_url = selected_track.get("baseUrl")
                            if base_url:
                                sub_resp = await client.get(base_url)
                                if sub_resp.status_code == 200:
                                    # Timedtext XML contains <text start="..." dur="...">content</text>
                                    texts = re.findall(r"<text[^>]*>(.*?)</text>", sub_resp.text)
                                    clean_texts = [html.unescape(re.sub(r"<[^>]+>", "", t)).strip() for t in texts]
                                    clean_texts = [t for t in clean_texts if t]
                                    if clean_texts:
                                        transcript_text = "\n\n".join(clean_texts)
                    except Exception as e:
                        logger.warning("youtube_captions_parse_failed", extra={"ctx": {"error": str(e)}})

                # Fallback: extract video description if transcript wasn't found
                if not transcript_text:
                    desc_match = re.search(r'"shortDescription":"(.*?)"', html_text)
                    if desc_match:
                        raw_desc = desc_match.group(1)
                        # Unescape unicode escapes
                        try:
                            desc_text = bytes(raw_desc, "utf-8").decode("unicode_escape")
                            if len(desc_text.strip()) > 30:
                                transcript_text = f"Deskripsi Video:\n\n{desc_text.strip()}"
                        except Exception:
                            pass
        except Exception as e:
            logger.warning("youtube_fetch_failed", extra={"ctx": {"error": str(e)}})

    safe_title = re.sub(r'[\\/*?:"<>|]', "", title)[:80].strip() or f"youtube_{video_id}"
    filename = f"[YouTube] {safe_title}.txt"

    content = f"# {title}\n"
    content += f"Tautan Asli: {url}\n"
    content += f"ID Video: {video_id}\n\n"
    content += "## Transkrip & Konten Pembahasan Video\n\n"
    if transcript_text:
        content += transcript_text
    else:
        content += (
            f"Video YouTube '{title}' berhasil dihubungkan ke Knowly AI.\n"
            "Gunakan ruang kerja ini untuk menganalisis, merangkum, dan mendiskusikan topik video ini."
        )

    return filename, content.encode("utf-8")


def extract_webpage_article(url: str, html_text: str) -> tuple[str, bytes]:
    """Extracts readable article content from HTML, returning (filename, bytes)."""
    # 1. Extract page title
    title = "Halaman Web"
    title_match = re.search(r"<title[^>]*>(.*?)</title>", html_text, re.IGNORECASE | re.DOTALL)
    if title_match:
        raw_title = title_match.group(1).strip()
        raw_title = re.sub(r"\s+", " ", raw_title)
        title = html.unescape(raw_title)

    # 2. Strip scripts, styles, svg, noscript, nav, footer
    cleaned = re.sub(r"<(script|style|svg|noscript|header|footer|nav)[^>]*>.*?</\1>", " ", html_text, flags=re.IGNORECASE | re.DOTALL)

    # 3. Extract text from paragraph and header tags
    blocks = re.findall(r"<(p|h1|h2|h3|h4|h5|h6|li|blockquote)[^>]*>(.*?)</\1>", cleaned, flags=re.IGNORECASE | re.DOTALL)
    text_parts: list[str] = []
    for tag, content in blocks:
        # Strip internal tags like <a>, <span>, <strong>
        inner = re.sub(r"<[^>]+>", "", content)
        inner = html.unescape(inner).strip()
        inner = re.sub(r"\s+", " ", inner)
        if len(inner) > 15:
            if tag.startswith("h"):
                text_parts.append(f"\n### {inner}\n")
            else:
                text_parts.append(inner)

    if not text_parts:
        # Fallback to general stripped text
        stripped = re.sub(r"<[^>]+>", " ", cleaned)
        stripped = html.unescape(stripped)
        lines = [line.strip() for line in stripped.splitlines() if len(line.strip()) > 25]
        text_parts = lines[:200]

    article_text = "\n\n".join(text_parts).strip()
    if not article_text:
        article_text = f"Konten dari tautan web {url}."

    safe_title = re.sub(r'[\\/*?:"<>|]', "", title)[:80].strip() or "web_article"
    filename = f"[Web] {safe_title}.txt"

    document_body = f"# {title}\n"
    document_body += f"Sumber URL: {url}\n\n"
    document_body += "## Isi Artikel Web\n\n"
    document_body += article_text

    return filename, document_body.encode("utf-8")
