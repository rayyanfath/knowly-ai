import open from "open";
import readline from "node:readline";
import { generateCodeChallenge, generateCodeVerifier, generateState } from "../lib/auth/pkce.js";
import { createLoopbackServer } from "../lib/auth/loopback.js";
import { runDeviceFlow } from "../lib/auth/device.js";
import { loadCredentials, saveCredentials } from "../lib/auth/storage.js";
import { revokeAndClear } from "../lib/auth/tokens.js";
import { theme } from "../lib/ui/theme.js";
import { CLIConfig, StoredCredentials } from "../types/index.js";

export interface LoginOptions {
  device?: boolean;
  apiKey?: boolean;
  clientId?: string;
}

export async function handleLoginCommand(config: CLIConfig, options: LoginOptions): Promise<void> {
  const backendBase = config.backendUrl.replace(/\/+$/, "");
  const clientId = options.clientId || "knowly-cli-client";

  // Mode 1: --api-key (Secure stdin / prompt input, never command line flags)
  if (options.apiKey) {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    const key = await new Promise<string>((resolve) => {
      rl.question(`${theme.bold("Masukkan API Key Anda: ")}`, (ans) => {
        rl.close();
        resolve(ans.trim());
      });
    });

    if (!key) {
      console.error(theme.error("API Key tidak boleh kosong."));
      process.exit(1);
    }

    saveCredentials({ apiKey: key });
    console.log(theme.success("API Key berhasil disimpan dengan aman di penyimpanan terenkripsi."));
    return;
  }

  // Mode 2: --device (RFC 8628 Device Authorization Flow)
  if (options.device) {
    console.log(theme.info("Memulai Device Authorization Flow (RFC 8628)..."));
    try {
      const tokens = await runDeviceFlow({
        deviceCodeUrl: `${backendBase}/api/v1/auth/oauth/device/code`,
        tokenUrl: `${backendBase}/api/v1/auth/oauth/token`,
        clientId,
        onUserCode: (info) => {
          console.log(`\n${theme.bold(theme.brand("=== Verifikasi Perangkat Anda ==="))}`);
          console.log(`  Buka URL berikut di peramban Anda:`);
          console.log(`  ${theme.cyan(info.verificationUriComplete || info.verificationUri)}\n`);
          console.log(`  Masukkan Kode Perangkat: ${theme.accent(info.userCode)}\n`);
          console.log(theme.dim("Menunggu otorisasi pengguna..."));
        },
      });

      saveCredentials({
        accessToken: tokens.access_token,
        refreshToken: tokens.refresh_token,
        expiresAt: Date.now() + (tokens.expires_in || 3600) * 1000,
        scope: tokens.scope,
      });

      console.log(theme.success("Otentikasi perangkat berhasil! Kredensial disimpan dengan aman."));
    } catch (err: unknown) {
      console.error(theme.error(`Device Flow gagal: ${err instanceof Error ? err.message : String(err)}`));
      process.exit(1);
    }
    return;
  }

  // Mode 3: Default - Authorization Code with PKCE (RFC 8252)
  console.log(theme.info("Mempersiapkan otentikasi browser aman (RFC 8252 PKCE S256)..."));

  const verifier = generateCodeVerifier(64);
  const challenge = generateCodeChallenge(verifier);
  const state = generateState(32);

  const loopback = await createLoopbackServer(state);

  const authParams = new URLSearchParams({
    response_type: "code",
    client_id: clientId,
    redirect_uri: loopback.redirectUri,
    code_challenge: challenge,
    code_challenge_method: "S256",
    state,
    scope: "openid profile email",
  });

  const authUrl = `${backendBase}/api/v1/auth/oauth/authorize?${authParams.toString()}`;

  console.log(`Membuka browser ke: ${theme.cyan(authUrl)}`);
  try {
    await open(authUrl);
  } catch {
    console.log(`Buka tautan berikut secara manual jika browser tidak otomatis terbuka:\n${authUrl}`);
  }

  try {
    const { code } = await loopback.waitForCallback();

    // Exchange authorization code + code_verifier for tokens
    const tokenRes = await fetch(`${backendBase}/api/v1/auth/oauth/token`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        code,
        redirect_uri: loopback.redirectUri,
        code_verifier: verifier,
        client_id: clientId,
      }).toString(),
    });

    if (!tokenRes.ok) {
      const errText = await tokenRes.text();
      throw new Error(`Pertukaran kode token gagal (${tokenRes.status}): ${errText}`);
    }

    const tokenData = (await tokenRes.json()) as {
      access_token: string;
      refresh_token?: string;
      expires_in?: number;
      scope?: string;
      email?: string;
    };

    saveCredentials({
      accessToken: tokenData.access_token,
      refreshToken: tokenData.refresh_token,
      expiresAt: Date.now() + (tokenData.expires_in || 3600) * 1000,
      scope: tokenData.scope,
      email: tokenData.email,
    });

    console.log(theme.success("Login berhasil! Kredensial telah disimpan di penyimpanan aman (0600)."));
  } catch (err: unknown) {
    console.error(theme.error(`Login gagal: ${err instanceof Error ? err.message : String(err)}`));
    process.exit(1);
  } finally {
    loopback.close();
  }
}

export async function handleLogoutCommand(config: CLIConfig): Promise<void> {
  const backendBase = config.backendUrl.replace(/\/+$/, "");
  const revocationUrl = `${backendBase}/api/v1/auth/oauth/revoke`;

  console.log(theme.dim("Mencabut token sesi di server dan membersihkan penyimpanan lokal..."));
  await revokeAndClear(revocationUrl, "knowly-cli-client");
  console.log(theme.success("Logout berhasil. Seluruh sesi dan kredensial lokal telah dihapus."));
}

export function handleWhoamiCommand(): void {
  const creds = loadCredentials();

  console.log(`\n${theme.bold(theme.brand("=== Status Autentikasi Knowly AI ==="))}`);
  if (!creds || (!creds.accessToken && !creds.apiKey)) {
    console.log(`  • Status  : ${theme.yellow("Belum login (Mode Lokal)")}`);
    console.log(`  • Tips    : Jalankan ${theme.cyan("knowly login")} untuk masuk ke akun Anda.\n`);
    return;
  }

  console.log(`  • Status  : ${theme.green("Terotentikasi")}`);
  if (creds.email) console.log(`  • Akun    : ${theme.bold(creds.email)}`);
  if (creds.scope) console.log(`  • Scope   : ${theme.dim(creds.scope)}`);
  if (creds.expiresAt) {
    const expired = creds.expiresAt < Date.now();
    const expStr = new Date(creds.expiresAt).toLocaleString();
    console.log(`  • Kadaluarsa: ${expired ? theme.red(`${expStr} (Expired)`) : theme.dim(expStr)}`);
  }
  if (creds.apiKey) {
    console.log(`  • Tipe Auth : ${theme.dim("API Key Manual")}`);
  }
  console.log(`  • Token   : ${theme.dim("[Tersimpan aman di ~/.knowly/credentials.enc (0600)]")}\n`);
}
