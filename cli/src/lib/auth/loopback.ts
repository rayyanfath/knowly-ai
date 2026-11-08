import http from "node:http";
import { validateState } from "./pkce.js";

export interface LoopbackResult {
  code: string;
  state: string;
}

export interface LoopbackServerInstance {
  port: number;
  redirectUri: string;
  waitForCallback: () => Promise<LoopbackResult>;
  close: () => void;
}

const SUCCESS_HTML = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <title>Knowly AI — Login Berhasil</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #0f172a; color: #f8fafc; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0; }
    .card { background: #1e293b; padding: 2.5rem; border-radius: 1rem; border: 1px solid #334155; text-align: center; max-width: 420px; box-shadow: 0 20px 25px -5px rgba(0,0,0,0.5); }
    h1 { color: #38bdf8; font-size: 1.5rem; margin-bottom: 0.75rem; }
    p { color: #94a3b8; font-size: 0.95rem; line-height: 1.5; margin-bottom: 1.5rem; }
    .badge { display: inline-block; background: #064e3b; color: #34d399; padding: 0.35rem 0.75rem; border-radius: 9999px; font-size: 0.85rem; font-weight: 600; }
  </style>
</head>
<body>
  <div class="card">
    <div class="badge">&#10003; Berhasil Diotentikasi</div>
    <h1>Masuk ke Knowly AI Berhasil</h1>
    <p>Otentikasi terminal selesai. Anda dapat menutup tab browser ini dan kembali ke terminal Anda.</p>
  </div>
</body>
</html>`;

const ERROR_HTML = (msg: string) => `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <title>Knowly AI — Login Gagal</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #0f172a; color: #f8fafc; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0; }
    .card { background: #1e293b; padding: 2.5rem; border-radius: 1rem; border: 1px solid #7f1d1d; text-align: center; max-width: 420px; }
    h1 { color: #f87171; font-size: 1.5rem; margin-bottom: 0.75rem; }
    p { color: #94a3b8; font-size: 0.95rem; line-height: 1.5; }
  </style>
</head>
<body>
  <div class="card">
    <h1>Otentikasi Gagal</h1>
    <p>${msg}</p>
  </div>
</body>
</html>`;

/**
 * Creates an ephemeral, single-use loopback server bound strictly to 127.0.0.1 (RFC 8252 Section 7.3).
 */
export function createLoopbackServer(expectedState: string, timeoutMs = 120000): Promise<LoopbackServerInstance> {
  return new Promise((resolveServer, rejectServer) => {
    let server: http.Server | null = null;
    let timer: NodeJS.Timeout | null = null;
    let callbackPromiseResolve: (res: LoopbackResult) => void;
    let callbackPromiseReject: (err: Error) => void;

    const callbackPromise = new Promise<LoopbackResult>((res, rej) => {
      callbackPromiseResolve = res;
      callbackPromiseReject = rej;
    });

    const cleanup = () => {
      if (timer) clearTimeout(timer);
      if (server) {
        try {
          server.close();
        } catch {
          // ignore
        }
        server = null;
      }
    };

    server = http.createServer((req, res) => {
      const parsedUrl = new URL(req.url || "/", "http://127.0.0.1");

      if (parsedUrl.pathname !== "/callback") {
        res.writeHead(404, { "Content-Type": "text/plain" });
        res.end("Not Found");
        return;
      }

      const code = parsedUrl.searchParams.get("code") || "";
      const state = parsedUrl.searchParams.get("state") || "";
      const error = parsedUrl.searchParams.get("error");
      const errorDesc = parsedUrl.searchParams.get("error_description") || "Otentikasi ditolak oleh server OAuth.";

      // Security check: Validate state parameter with constant-time equality
      if (!validateState(expectedState, state)) {
        res.writeHead(400, { "Content-Type": "text/html; charset=utf-8" });
        res.end(ERROR_HTML("State parameter tidak cocok (kemungkinan serangan CSRF). Proses dibatalkan."));
        cleanup();
        callbackPromiseReject(new Error("Validasi OAuth state gagal: CSRF terdeteksi."));
        return;
      }

      if (error || !code) {
        res.writeHead(400, { "Content-Type": "text/html; charset=utf-8" });
        res.end(ERROR_HTML(String(errorDesc)));
        cleanup();
        callbackPromiseReject(new Error(`Otentikasi gagal: ${errorDesc}`));
        return;
      }

      // Successful authorization code received!
      // Notice: Response page DOES NOT expose code or token
      res.writeHead(200, {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store, no-cache, must-revalidate",
        "Pragma": "no-cache",
      });
      res.end(SUCCESS_HTML);

      // Single-hit: immediately shutdown server
      cleanup();
      callbackPromiseResolve({ code, state });
    });

    // Timeout defense: close server if no callback received within timeout
    timer = setTimeout(() => {
      cleanup();
      callbackPromiseReject(new Error("Waktu tunggu login browser habis (timeout 2 menit)."));
    }, timeoutMs);

    // Bind strictly to 127.0.0.1 with port 0 (OS assigns random free port)
    server.listen(0, "127.0.0.1", () => {
      const addr = server?.address();
      if (!addr || typeof addr === "string") {
        cleanup();
        rejectServer(new Error("Gagal menginisialisasi loopback server."));
        return;
      }

      const port = addr.port;
      const redirectUri = `http://127.0.0.1:${port}/callback`;

      resolveServer({
        port,
        redirectUri,
        waitForCallback: () => callbackPromise,
        close: cleanup,
      });
    });

    server.on("error", (err) => {
      cleanup();
      rejectServer(err);
    });
  });
}
