/**
 * Sanitizes untrusted model/server output before terminal presentation.
 * 
 * Mitigations:
 * 1. Strips dangerous OSC sequences (e.g. OSC 52 clipboard hijacking, title modification).
 * 2. Strips risky CSI sequences (e.g. cursor positioning to overwrite terminal history,
 *    alternate screen buffer switches, keyboard remapping).
 * 3. Preserves standard safe styling (colors, bold, dim, underline).
 * 4. Limits response buffer to prevent memory exhaustion (DoS).
 */

const MAX_OUTPUT_BYTES = 5 * 1024 * 1024; // 5MB max safe output buffer

// OSC (Operating System Command) regex: \x1b] ... (\x07 | \x1b\)
// Example attacks: \x1b]52;c;... (clipboard write), \x1b]0;fake title\x07
const OSC_REGEX = /\x1b\][^\x07\x1b]*(?:\x07|\x1b\\)/g;

// Dangerous CSI (Control Sequence Introducer) commands:
// - Cursor position manipulation (H, f, A, B, C, D, E, F, G)
// - Screen/line clear (J, K)
// - Device status / query (n, c)
// - Mode set/reset (h, l) e.g. private modes like bracketed paste toggle, alternate screen
// - Keyboard remapping (p, q)
const DANGEROUS_CSI_REGEX = /\x1b\[[0-9;?]*[HfABCDEFGJKnclhpq]/g;

// Dangerous control characters (Bell, Backspace, Vertical Tab, Form Feed)
const DANGEROUS_CTRL_CHARS_REGEX = /[\x00-\x08\x0B\x0C\x0E-\x1A\x1C-\x1F\x7F]/g;

/**
 * Sanitizes a streaming token or complete string from an untrusted LLM source.
 */
export function sanitizeOutput(text: string): string {
  if (!text) return "";

  // Buffer truncation defense against memory exhaustion
  let clean = text;
  if (Buffer.byteLength(clean, "utf-8") > MAX_OUTPUT_BYTES) {
    clean = clean.slice(0, MAX_OUTPUT_BYTES) + "\n\n[Peringatan: Output terpotong karena melebihi batas 5MB]";
  }

  // 1. Strip all OSC sequences (e.g. OSC 52 clipboard injection)
  clean = clean.replace(OSC_REGEX, "");

  // 2. Strip dangerous cursor/screen/terminal manipulation CSI sequences
  clean = clean.replace(DANGEROUS_CSI_REGEX, "");

  // 3. Strip dangerous non-printable ASCII control characters (preserving \t, \n, \r)
  clean = clean.replace(DANGEROUS_CTRL_CHARS_REGEX, "");

  return clean;
}

/**
 * Completely strips all ANSI sequences when running in non-TTY, pipe, or NO_COLOR mode.
 */
export function stripAllAnsi(text: string): string {
  // eslint-disable-next-line no-control-regex
  return text.replace(/\x1b\[[0-9;]*[a-zA-Z]/g, "").replace(OSC_REGEX, "");
}
