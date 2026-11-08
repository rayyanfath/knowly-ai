import fs from "node:fs";
import path from "node:path";

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5MB

const SENSITIVE_FILENAME_PATTERNS = [
  /^\.env(?:\..+)?$/i,
  /^id_rsa(?:\.pub)?$/i,
  /^id_ed25519(?:\.pub)?$/i,
  /\.pem$/i,
  /\.key$/i,
  /\.pfx$/i,
  /\.pkcs12$/i,
  /credentials(?:\.json|\.ini|\.xml)?$/i,
  /service-account.*\.json$/i,
  /client_secrets?\.json$/i,
];

export interface SafeFileResult {
  filePath: string;
  fileName: string;
  content: string;
  sizeBytes: number;
  isSensitive: boolean;
  sensitiveReason?: string;
}

/**
 * Checks if a buffer represents binary data (null bytes or high control char ratio).
 */
export function isBinaryBuffer(buffer: Buffer): boolean {
  const bytesToCheck = Math.min(buffer.length, 1024);
  if (bytesToCheck === 0) return false;

  let controlChars = 0;
  for (let i = 0; i < bytesToCheck; i++) {
    const byte = buffer[i];
    // If null byte found, definitely binary
    if (byte === 0x00) return true;
    // Check non-printable control characters excluding \t, \n, \r
    if (byte < 0x09 || (byte > 0x0d && byte < 0x20)) {
      controlChars++;
    }
  }

  return controlChars / bytesToCheck > 0.3;
}

/**
 * Checks whether a given filename or path points to a sensitive credential file.
 */
export function checkSensitiveFile(filePath: string): { isSensitive: boolean; reason?: string } {
  const baseName = path.basename(filePath);

  for (const pattern of SENSITIVE_FILENAME_PATTERNS) {
    if (pattern.test(baseName)) {
      return {
        isSensitive: true,
        reason: `Berkas '${baseName}' terdeteksi sebagai berkas kredensial/kunci rahasia sensitif.`,
      };
    }
  }

  return { isSensitive: false };
}

/**
 * Securely reads a local file for prompt context:
 * - Resolves symlinks and canonical path
 * - Validates file existence and type
 * - Enforces size limit (5MB)
 * - Rejects binary files
 * - Warns if sensitive credential file
 */
export function readSafeFile(rawPath: string, allowSensitive = false): SafeFileResult {
  const resolvedPath = path.resolve(process.cwd(), rawPath);

  if (!fs.existsSync(resolvedPath)) {
    throw new Error(`Berkas tidak ditemukan: ${rawPath}`);
  }

  // Resolve real canonical path (detect symlinks)
  let realPath: string;
  try {
    realPath = fs.realpathSync(resolvedPath);
  } catch (err) {
    throw new Error(`Gagal memverifikasi symlink berkas: ${err}`);
  }

  const stat = fs.statSync(realPath);
  if (!stat.isFile()) {
    throw new Error(`Jalur '${rawPath}' bukan berkas biasa.`);
  }

  if (stat.size > MAX_FILE_SIZE_BYTES) {
    throw new Error(`Ukuran berkas ${path.basename(realPath)} melebihi batas 5MB (${(stat.size / 1024 / 1024).toFixed(2)} MB).`);
  }

  const sensitiveCheck = checkSensitiveFile(realPath);
  if (sensitiveCheck.isSensitive && !allowSensitive) {
    throw new Error(
      `Peringatan Keamanan: ${sensitiveCheck.reason}\n` +
      `Demi keamanan Anda, Knowly AI tidak mengunggah berkas rahasia ini ke konteks prompt.`
    );
  }

  // Read initial slice to test for binary
  const buffer = fs.readFileSync(realPath);
  if (isBinaryBuffer(buffer)) {
    throw new Error(`Berkas '${path.basename(realPath)}' terdeteksi sebagai berkas biner (gambar/arsip/executable), bukan berkas teks.`);
  }

  return {
    filePath: realPath,
    fileName: path.basename(realPath),
    content: buffer.toString("utf-8"),
    sizeBytes: stat.size,
    isSensitive: sensitiveCheck.isSensitive,
    sensitiveReason: sensitiveCheck.reason,
  };
}
