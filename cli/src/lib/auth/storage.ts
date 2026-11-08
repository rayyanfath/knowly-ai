import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { StoredCredentials } from "../../types/index.js";

const KNOWLY_DIR = path.join(os.homedir(), ".knowly");
const CREDS_FILE = path.join(KNOWLY_DIR, "credentials.enc");
const LOCK_FILE = path.join(KNOWLY_DIR, "credentials.lock");

/**
 * Derives a deterministic machine-scoped key for encrypting credentials.
 */
function getDerivedKey(): Buffer {
  const machineIdentity = `${os.hostname()}:${os.userInfo().username}:${os.platform()}`;
  return crypto.scryptSync(machineIdentity, "knowly-salt-v1-storage", 32);
}

/**
 * Ensures ~/.knowly directory has strict permissions (0700).
 */
export function ensureSecureDirectory(): void {
  if (!fs.existsSync(KNOWLY_DIR)) {
    fs.mkdirSync(KNOWLY_DIR, { recursive: true, mode: 0o700 });
  } else if (process.platform !== "win32") {
    try {
      fs.chmodSync(KNOWLY_DIR, 0o700);
    } catch {
      // ignore
    }
  }
}

/**
 * Checks file permissions and warns if too permissive on POSIX.
 */
export function checkFilePermissions(filePath: string): boolean {
  if (process.platform === "win32" || !fs.existsSync(filePath)) {
    return true;
  }

  const stat = fs.statSync(filePath);
  const mode = stat.mode & 0o777;
  // Must not have group or other permissions (e.g. 0600 is required)
  return (mode & 0o077) === 0;
}

/**
 * Encrypts and saves credentials with strict 0600 permission.
 */
export function saveCredentials(creds: StoredCredentials): void {
  ensureSecureDirectory();

  const key = getDerivedKey();
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);

  const jsonStr = JSON.stringify(creds);
  const encrypted = Buffer.concat([cipher.update(jsonStr, "utf-8"), cipher.final()]);
  const authTag = cipher.getAuthTag();

  const payload = Buffer.concat([iv, authTag, encrypted]);

  // Write with strict 0600 permissions
  fs.writeFileSync(CREDS_FILE, payload, { mode: 0o600 });
  if (process.platform !== "win32") {
    try {
      fs.chmodSync(CREDS_FILE, 0o600);
    } catch {
      // ignore
    }
  }
}

/**
 * Loads and decrypts credentials.
 */
export function loadCredentials(): StoredCredentials | null {
  if (!fs.existsSync(CREDS_FILE)) {
    return null;
  }

  try {
    const raw = fs.readFileSync(CREDS_FILE);
    if (raw.length < 32) return null; // Needs at least IV (16) + Tag (16)

    const iv = raw.subarray(0, 16);
    const authTag = raw.subarray(16, 32);
    const encrypted = raw.subarray(32);

    const key = getDerivedKey();
    const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
    decipher.setAuthTag(authTag);

    const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]).toString("utf-8");
    return JSON.parse(decrypted) as StoredCredentials;
  } catch {
    // Return null if decryption fails (e.g. tampered or invalid machine)
    return null;
  }
}

/**
 * Removes credentials securely (wipe).
 */
export function clearCredentials(): void {
  if (fs.existsSync(CREDS_FILE)) {
    try {
      // Overwrite with random bytes before unlink (shred)
      const len = fs.statSync(CREDS_FILE).size;
      fs.writeFileSync(CREDS_FILE, crypto.randomBytes(len));
      fs.unlinkSync(CREDS_FILE);
    } catch {
      // ignore
    }
  }
}

/**
 * Acquires a cross-process lock for token refresh.
 */
export async function withRefreshLock<T>(fn: () => Promise<T>): Promise<T> {
  ensureSecureDirectory();
  const maxWaitMs = 10000;
  const start = Date.now();

  while (Date.now() - start < maxWaitMs) {
    try {
      // 'wx' flag fails if file already exists (atomic lock)
      fs.writeFileSync(LOCK_FILE, String(process.pid), { flag: "wx" });
      break;
    } catch {
      await new Promise((r) => setTimeout(r, 200));
    }
  }

  try {
    return await fn();
  } finally {
    try {
      if (fs.existsSync(LOCK_FILE)) {
        fs.unlinkSync(LOCK_FILE);
      }
    } catch {
      // ignore
    }
  }
}
