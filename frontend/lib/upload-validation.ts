export const MAX_UPLOAD_MB = 20;

export interface UploadCandidate {
  name: string;
  size: number;
  type: string;
}

export const ALLOWED_EXTENSIONS = [
  ".pdf",
  ".docx",
  ".doc",
  ".pptx",
  ".ppt",
  ".txt",
  ".md",
  ".markdown",
  ".csv",
  ".json",
  ".epub",
  ".html",
  ".htm",
  ".png",
  ".jpg",
  ".jpeg",
  ".webp",
  ".bmp",
  ".gif",
  ".svg",
];

export const ACCEPT_FILE_TYPES =
  ".pdf,.docx,.doc,.pptx,.ppt,.txt,.md,.markdown,.csv,.json,.epub,.html,.htm,.png,.jpg,.jpeg,.webp,.bmp,.gif,.svg,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/msword,application/vnd.openxmlformats-officedocument.presentationml.presentation,application/vnd.ms-powerpoint,text/plain,text/markdown,text/csv,application/json,application/epub+zip,text/html,image/png,image/jpeg,image/webp,image/gif,image/bmp,image/svg+xml";

/** Fast client-side feedback only. The server re-validates file content and limits. */
export function validatePdfFile(file: UploadCandidate, maxMb: number = MAX_UPLOAD_MB): string | null {
  const looksLikePdf = file.type === "application/pdf" || /\.pdf$/i.test(file.name);
  if (!looksLikePdf) return "Hanya file PDF yang didukung.";
  if (file.size === 0) return "File kosong.";
  if (file.size > maxMb * 1024 * 1024) return `Ukuran file melebihi batas ${maxMb} MB.`;
  return null;
}

export function validateUploadFile(file: UploadCandidate, maxMb: number = MAX_UPLOAD_MB): string | null {
  if (file.size === 0) return "File kosong.";
  if (file.size > maxMb * 1024 * 1024) return `Ukuran file melebihi batas ${maxMb} MB.`;
  const ext = file.name.includes(".") ? `.${file.name.split(".").pop()?.toLowerCase()}` : "";
  const isAllowedExt = ALLOWED_EXTENSIONS.includes(ext);
  const isAllowedMime =
    file.type === "application/pdf" ||
    file.type.startsWith("image/") ||
    file.type.startsWith("text/") ||
    file.type.includes("word") ||
    file.type.includes("presentation") ||
    file.type.includes("powerpoint") ||
    file.type.includes("json") ||
    file.type.includes("epub");

  if (!isAllowedExt && !isAllowedMime) {
    return "Format file belum didukung. Gunakan Gambar (PNG, JPG), PDF, Word (DOCX), TXT, Markdown, CSV, atau JSON.";
  }
  return null;
}
