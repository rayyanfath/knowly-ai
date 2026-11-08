import { DeviceCodeResponse, TokenResponse } from "../../types/index.js";

export interface DeviceFlowOptions {
  deviceCodeUrl: string;
  tokenUrl: string;
  clientId: string;
  scope?: string;
  onUserCode: (info: { userCode: string; verificationUri: string; verificationUriComplete?: string }) => void;
}

/**
 * Executes RFC 8628 Device Authorization Grant.
 */
export async function runDeviceFlow(options: DeviceFlowOptions): Promise<TokenResponse> {
  const { deviceCodeUrl, tokenUrl, clientId, scope = "openid profile email", onUserCode } = options;

  // 1. Request device code
  const initRes = await fetch(deviceCodeUrl, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: clientId, scope }).toString(),
  });

  if (!initRes.ok) {
    const errText = await initRes.text();
    throw new Error(`Gagal memulai Device Authorization Flow (${initRes.status}): ${errText}`);
  }

  const deviceData = (await initRes.json()) as DeviceCodeResponse;
  let interval = (deviceData.interval || 5) * 1000;
  const expiresAt = Date.now() + deviceData.expires_in * 1000;

  // 2. Notify CLI user with code and verification link
  onUserCode({
    userCode: deviceData.user_code,
    verificationUri: deviceData.verification_uri,
    verificationUriComplete: deviceData.verification_uri_complete,
  });

  // 3. Polling loop
  while (Date.now() < expiresAt) {
    await new Promise((r) => setTimeout(r, interval));

    const pollRes = await fetch(tokenUrl, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "urn:ietf:params:oauth:grant-type:device_code",
        device_code: deviceData.device_code,
        client_id: clientId,
      }).toString(),
    });

    if (pollRes.ok) {
      return (await pollRes.json()) as TokenResponse;
    }

    const pollData = (await pollRes.json().catch(() => ({}))) as { error?: string; error_description?: string };
    const errCode = pollData.error;

    if (errCode === "authorization_pending") {
      // Continue polling
      continue;
    } else if (errCode === "slow_down") {
      interval += 5000;
      continue;
    } else if (errCode === "expired_token") {
      throw new Error("Waktu verifikasi kode perangkat telah habis. Silakan coba login kembali.");
    } else if (errCode === "access_denied") {
      throw new Error("Otorisasi ditolak oleh pengguna pada browser.");
    } else {
      throw new Error(pollData.error_description || `Gagal mendapatkan token: ${errCode || pollRes.status}`);
    }
  }

  throw new Error("Waktu tunggu otorisasi perangkat telah habis.");
}
