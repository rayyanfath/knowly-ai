"""Terminal formatting, ANSI styling, and Markdown rendering for Knowly AI CLI."""

from __future__ import annotations

import os
import re
import sys

# Configure UTF-8 encoding on Windows console
if sys.platform == "win32":
    try:
        if hasattr(sys.stdout, "reconfigure"):
            sys.stdout.reconfigure(encoding="utf-8", errors="replace")
        if hasattr(sys.stderr, "reconfigure"):
            sys.stderr.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass

# Check if terminal supports color
def _supports_color() -> bool:
    if os.getenv("NO_COLOR"):
        return False
    if not hasattr(sys.stdout, "isatty") or not sys.stdout.isatty():
        return False
    return True

COLOR_ENABLED = _supports_color()

def style(text: str, *codes: str) -> str:
    if not COLOR_ENABLED:
        return text
    prefix = "".join(codes)
    return f"{prefix}{text}\033[0m"

# ANSI styles
RESET = "\033[0m"
BOLD = "\033[1m"
DIM = "\033[2m"
ITALIC = "\033[3m"
UNDERLINE = "\033[4m"

# Foreground colors
BLACK = "\033[30m"
RED = "\033[31m"
GREEN = "\033[32m"
YELLOW = "\033[33m"
BLUE = "\033[34m"
MAGENTA = "\033[35m"
CYAN = "\033[36m"
WHITE = "\033[37m"

# Background colors
BG_DARK = "\033[48;5;236m"
BG_BLUE = "\033[44m"

# Safe glyphs
IS_UTF8 = getattr(sys.stdout, "encoding", "").lower() in ("utf-8", "utf8")
CHECK = "✓" if IS_UTF8 else "[OK]"
CROSS = "✗" if IS_UTF8 else "[X]"
WARN = "!" if IS_UTF8 else "[!]"
BULLET = "•" if IS_UTF8 else "*"
ARROW = "→" if IS_UTF8 else "->"

LOGO_LINES_SNUG = [
    "  ZYM            &L",
    "OP   IF      QY78 F$",
    "5M    0   $#N    XYN   J3     L@V  F7F     4U      2CR9A    1NX    8F3    7M& 3D      WIN      K2         &L6      LCH",
    "BK    4 0F1     %FJT  $AYV   I7ZM  D%N2    Q8Z   IW4DI&J&0  HGH   JSLL0   JN9 U5O     QHXL    E6S        A*DVN     YZV",
    "ZY    0X8F    LCXZ2O  TOTG UNPYS   2F20Q   E6S  U48I   Q1S0  $KS  Y&$2M  YVM  WAW      SMK%  Q0O         0WZAH     68M",
    "A7     TK62N  Q0397   %$%&SMBG     TE#CD0  TX9 %#@S     MGZZ LQ3  VII2Y  09L  XQN       R3@YL4@         %4KE8P3    7AH",
    "VS     EVA*    8R%    A#U0QKI#     DZCDV6O 9SK 2D0       OMH 5KR RXE 9M9 LW8  FHI        IJ8FC          6YK WO$&   $KV",
    "DV      %        1M   TLHJ57A0Y    GP@ 2&FKK2X QU*       C#Z  BTKIAS 9SSH51   ECW         K&U          VUCYR$09J   BSZ",
    "06                OL  70DN  PQK@   G1A  @BMIL% TDQL     #1JA  C6Z2E   K*0V1   I4$         FX6          KO@5NG1$ML  I4P",
    "LQ                 K  768E   PP70  0Z7   9EPQU  @V5MG%BC1DU   MDSLR   QA@7S   MXHKWYJT7   QM2         DBWOJ&FYBWU  YP8",
    "JE      BBLN     OV$  QEA1    H1FX 519    Y9QU   WHR7PECOR     U$GR   T$$P    N227B&QEY   HBS        521U     6P&8 GSZ",
    "NE      #R35V  &FBD@                                F%I",
    "0M1*#BBHUNN%GA1SLISL",
    "@GTL0Y%GER7TQKRHC&E",
    "Q4ZIS&4N6  T2Q6Q%",
    "  L35JMV     6I",
]

ASCII_LOGO = "\n".join(LOGO_LINES_SNUG)

BANNER = f"""{style(ASCII_LOGO, CYAN, BOLD)}
{style(' Knowly AI — Intelligent Terminal & Coding Assistant', DIM)}
"""


def render_markdown(text: str) -> str:
    """Renders basic Markdown constructs to colorful ANSI terminal output."""
    if not COLOR_ENABLED:
        return text

    lines = text.split("\n")
    rendered: list[str] = []
    in_code_block = False
    code_lang = ""

    for line in lines:
        # Code block toggle
        if line.startswith("```"):
            if not in_code_block:
                in_code_block = True
                code_lang = line[3:].strip()
                tag = f" [{code_lang}]" if code_lang else ""
                rendered.append(style(f"─── Code{tag} " + "─" * max(10, 45 - len(tag)), CYAN, DIM))
            else:
                in_code_block = False
                rendered.append(style("─" * 52, CYAN, DIM))
            continue

        if in_code_block:
            # Highlight code lines with slight indent and green/cyan tint
            rendered.append(f"  {style(line, GREEN)}")
            continue

        # Headers
        if line.startswith("# "):
            rendered.append(f"\n{style(line[2:], BOLD, CYAN, UNDERLINE)}")
            continue
        elif line.startswith("## "):
            rendered.append(f"\n{style(line[3:], BOLD, CYAN)}")
            continue
        elif line.startswith("### "):
            rendered.append(f"\n{style(line[4:], BOLD, YELLOW)}")
            continue

        # Bullet points
        if line.startswith("- ") or line.startswith("* "):
            content = line[2:]
            rendered.append(f"  {style(BULLET, CYAN)} {_format_inline(content)}")
            continue

        # Numbered list
        m = re.match(r"^(\d+)\.\s+(.*)$", line)
        if m:
            num, content = m.group(1), m.group(2)
            rendered.append(f"  {style(num + '.', CYAN)} {_format_inline(content)}")
            continue

        # Blockquote
        if line.startswith("> "):
            rendered.append(f"  {style('│', DIM)} {style(line[2:], ITALIC, DIM)}")
            continue

        # Regular lines
        rendered.append(_format_inline(line))

    return "\n".join(rendered)


def _format_inline(text: str) -> str:
    """Format bold, italic, and inline code with ANSI escape codes."""
    if not COLOR_ENABLED:
        return text

    # Inline code `code`
    text = re.sub(r"`([^`]+)`", lambda m: style(f" {m.group(1)} ", YELLOW, BG_DARK), text)

    # Bold **text**
    text = re.sub(r"\*\*([^\*]+)\*\*", lambda m: style(m.group(1), BOLD), text)

    # Italic *text*
    text = re.sub(r"\*([^\*]+)\*", lambda m: style(m.group(1), ITALIC), text)

    return text


def print_error(message: str) -> None:
    """Format and print an error message."""
    print(f"\n{style(CROSS, RED, BOLD)} {style('Error:', RED, BOLD)} {message}\n", file=sys.stderr)


def print_success(message: str) -> None:
    """Format and print a success message."""
    print(f"{style(CHECK, GREEN, BOLD)} {message}")


def print_warning(message: str) -> None:
    """Format and print a warning message."""
    print(f"{style(WARN, YELLOW, BOLD)} {message}")


def print_info(message: str) -> None:
    """Format and print an info message."""
    print(f"{style(BULLET, CYAN)} {message}")
