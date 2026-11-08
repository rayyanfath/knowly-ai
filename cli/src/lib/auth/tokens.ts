import { DEFAULT_ROUTER_API_KEY } from "../../types/index.js";
import { clearCredentials, loadCredentials, saveCredentials, withRefreshLock } from "./storage.js";

/**
 * Resolves active API key or access token following cascading priority:
 * 1. CLI flag (handled by caller)
 * 2. Process Environment Variable (KNOWLY_API_KEY, LLM_API_KEY, OPENAI_API_KEY)
 * 3. Securely Stored Credentials (~/.knowly/credentials.enc)
 * 4. Default Local 9Router Key
 */
export function resolveApiKey(): { key: string; source: "env" | "stored" | "default" } {
  // 1. Process environment variable
  const envKey = process.env.KNOWLY_API_KEY || process.env.LLM_API_KEY || process.env.OPENAI_API_KEY;
  if (envKey && envKey.trim()) {
    return { key: envKey.trim(), source: "env" };
  }

  // 2. Stored credentials (access token or stored API key)
  const creds = loadCredentials();
  if (creds?.accessToken) {
    return { key: creds.accessToken, source: "stored" };
  }
  if (creds?.apiKey) {
    return { key: creds.apiKey, source: "stored" };
  }

  // 3. Fallback to default local 9Router key
  return { key: DEFAULT_ROUTER_API_KEY, source: "default" };
}

/**
 * RFC 7009 Token Revocation.
 * Calls server endpoint to revoke token upon logout, then wipes local store.
 */
export async function revokeAndClear(revocationUrl?: string, clientId?: string): Promise<void> {
  const creds = loadCredentials();
  if (creds?.accessToken && revocationUrl && clientId) {
    try {
      await fetch(revocationUrl, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          token: creds.accessToken,
          token_type_hint: "access_token",
          client_id: clientId,
        }).toString(),
      });
    } catch {
      // Best-effort revocation: even if network fails, local wipe MUST proceed
    }
  }

  clearCredentials();
}
