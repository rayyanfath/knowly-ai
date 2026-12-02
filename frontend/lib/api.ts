import { z } from "zod";
import {
  documentListSchema,
  documentSchema,
  errorBodySchema,
  googleUrlSchema,
  oauthUrlSchema,
  messageResponseSchema,
  messageSchema,
  sendMessageSchema,
  sessionSchema,
  tokenSchema,
  userSchema,
  subscriptionInfoSchema,
  upgradeSubscriptionSchema,
  invoiceSchema,
  usageStatsSchema,
  apiKeyItemSchema,
  createApiKeyResponseSchema,
  type DocumentStatus,
} from "./schemas";

const BASE_URL = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api/v1").replace(/\/$/, "");
const TOKEN_KEY = "knowly_token";
export const UNAUTHORIZED_EVENT = "knowly:unauthorized";

// The token lives in localStorage: simple for an MVP, but readable by any script on this
// origin. Keep the app free of untrusted script and move to httpOnly cookies if that changes.
export const tokenStore = {
  get: (): string | null => (typeof window === "undefined" ? null : window.localStorage.getItem(TOKEN_KEY)),
  set: (token: string): void => window.localStorage.setItem(TOKEN_KEY, token),
  clear: (): void => window.localStorage.removeItem(TOKEN_KEY),
};

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

interface RequestOptions {
  method?: "GET" | "POST" | "DELETE";
  json?: unknown;
  form?: FormData;
  signal?: AbortSignal;
  auth?: boolean;
}

async function send(path: string, opts: RequestOptions): Promise<Response> {
  const headers: Record<string, string> = {};
  const token = tokenStore.get();
  if (opts.auth !== false && token) headers.Authorization = `Bearer ${token}`;
  let body: BodyInit | undefined;
  if (opts.json !== undefined) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(opts.json);
  } else if (opts.form) {
    body = opts.form; // the browser sets the multipart boundary
  }

  let response: Response;
  try {
    response = await fetch(`${BASE_URL}${path}`, { method: opts.method ?? "GET", headers, body, signal: opts.signal });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw new ApiError(0, "network", "Tidak dapat terhubung ke server. Periksa koneksi Anda lalu coba lagi.");
  }

  if (!response.ok) {
    let code = "http_error";
    let message = `Permintaan gagal (${response.status}).`;
    try {
      const parsed = errorBodySchema.safeParse(await response.json());
      if (parsed.success) {
        code = parsed.data.error.code;
        message = parsed.data.error.message;
      }
    } catch {
      /* non-JSON error body: keep the generic message */
    }
    if (response.status === 401 && opts.auth !== false) {
      tokenStore.clear();
      window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
    }
    throw new ApiError(response.status, code, message);
  }
  return response;
}

async function request<S extends z.ZodTypeAny>(path: string, schema: S, opts: RequestOptions = {}): Promise<z.infer<S>> {
  const response = await send(path, opts);
  const parsed = schema.safeParse(await response.json());
  if (!parsed.success) {
    throw new ApiError(response.status, "invalid_response", "Server mengirim data yang tidak dikenali.");
  }
  return parsed.data;
}

export const api = {
  async register(email: string, password: string, cfTurnstileToken?: string) {
    return request("/auth/register", userSchema, {
      method: "POST",
      json: { email, password, cf_turnstile_token: cfTurnstileToken || null },
      auth: false,
    });
  },
  async login(email: string, password: string, cfTurnstileToken?: string): Promise<void> {
    const { access_token } = await request("/auth/login", tokenSchema, {
      method: "POST",
      json: { email, password, cf_turnstile_token: cfTurnstileToken || null },
      auth: false,
    });
    tokenStore.set(access_token);
  },
  async forgotPassword(email: string, cfTurnstileToken?: string): Promise<{ message: string }> {
    return request("/auth/forgot-password", messageResponseSchema, {
      method: "POST",
      json: { email, cf_turnstile_token: cfTurnstileToken || null },
      auth: false,
    });
  },
  async resetPassword(token: string, newPassword: string, cfTurnstileToken?: string): Promise<{ message: string }> {
    return request("/auth/reset-password", messageResponseSchema, {
      method: "POST",
      json: { token, new_password: newPassword, cf_turnstile_token: cfTurnstileToken || null },
      auth: false,
    });
  },
  async getGoogleAuthUrl(redirectUri: string): Promise<string> {
    const { url } = await request(`/auth/google/url?redirect_uri=${encodeURIComponent(redirectUri)}`, googleUrlSchema, {
      auth: false,
    });
    return url;
  },
  async googleCallback(code: string, redirectUri: string): Promise<void> {
    const { access_token } = await request("/auth/google/callback", tokenSchema, {
      method: "POST",
      json: { code, redirect_uri: redirectUri },
      auth: false,
    });
    tokenStore.set(access_token);
  },
  async getGithubAuthUrl(redirectUri: string): Promise<string> {
    const { url } = await request(`/auth/github/url?redirect_uri=${encodeURIComponent(redirectUri)}`, oauthUrlSchema, {
      auth: false,
    });
    return url;
  },
  async githubCallback(code: string, redirectUri: string): Promise<void> {
    const { access_token } = await request("/auth/github/callback", tokenSchema, {
      method: "POST",
      json: { code, redirect_uri: redirectUri },
      auth: false,
    });
    tokenStore.set(access_token);
  },
  async getMicrosoftAuthUrl(redirectUri: string): Promise<string> {
    const { url } = await request(`/auth/microsoft/url?redirect_uri=${encodeURIComponent(redirectUri)}`, oauthUrlSchema, {
      auth: false,
    });
    return url;
  },
  async microsoftCallback(code: string, redirectUri: string): Promise<void> {
    const { access_token } = await request("/auth/microsoft/callback", tokenSchema, {
      method: "POST",
      json: { code, redirect_uri: redirectUri },
      auth: false,
    });
    tokenStore.set(access_token);
  },
  me: (signal?: AbortSignal) => request("/auth/me", userSchema, { signal }),
  async logout(): Promise<void> {
    try {
      await send("/auth/logout", { method: "POST" });
    } finally {
      tokenStore.clear();
    }
  },

  listDocuments: (params: { q?: string; status?: DocumentStatus | ""; limit?: number; offset?: number }, signal?: AbortSignal) => {
    const query = new URLSearchParams();
    if (params.q) query.set("q", params.q);
    if (params.status) query.set("status", params.status);
    query.set("limit", String(params.limit ?? 50));
    query.set("offset", String(params.offset ?? 0));
    return request(`/documents?${query}`, documentListSchema, { signal });
  },
  getDocument: (id: string, signal?: AbortSignal) => request(`/documents/${id}`, documentSchema, { signal }),
  uploadDocument(file: File) {
    const form = new FormData();
    form.append("file", file);
    return request("/documents", documentSchema, { method: "POST", form });
  },
  uploadFromUrl(url: string, filename?: string) {
    return request("/documents/from-url", documentSchema, { method: "POST", json: { url, filename } });
  },
  async deleteDocument(id: string): Promise<void> {
    await send(`/documents/${id}`, { method: "DELETE" });
  },
  async fetchDocumentFile(id: string, signal?: AbortSignal): Promise<Blob> {
    return (await send(`/documents/${id}/file`, { signal })).blob();
  },

  listSessions: (documentId?: string, signal?: AbortSignal) => {
    const url = documentId
      ? `/chat/sessions?document_id=${documentId}&limit=50`
      : `/chat/sessions?limit=50`;
    return request(url, z.array(sessionSchema), { signal });
  },
  createSession: (documentId: string) =>
    request("/chat/sessions", sessionSchema, { method: "POST", json: { document_id: documentId } }),
  listMessages: (sessionId: string, signal?: AbortSignal) =>
    request(`/chat/sessions/${sessionId}/messages`, z.array(messageSchema), { signal }),
  sendMessage: (sessionId: string, content: string, agentId?: string, lang?: string) =>
    request(`/chat/sessions/${sessionId}/messages`, sendMessageSchema, {
      method: "POST",
      json: { content, agent_id: agentId, lang },
    }),

  // Subscriptions & Quota
  getSubscription: (signal?: AbortSignal) =>
    request("/subscription/me", subscriptionInfoSchema, { signal }),
  upgradeSubscription: (tier: string, billingCycle: "monthly" | "yearly" = "monthly") =>
    request("/subscription/upgrade", upgradeSubscriptionSchema, {
      method: "POST",
      json: { tier, billing_cycle: billingCycle },
    }),
  getInvoices: (signal?: AbortSignal) =>
    request("/subscription/invoices", z.array(invoiceSchema), { signal }),
  refillCredits: () =>
    request("/subscription/refill", subscriptionInfoSchema, { method: "POST" }),
  getUsageStats: (signal?: AbortSignal) =>
    request("/subscription/usage", usageStatsSchema, { signal }),
  getQrisSession: (tier: string, billingCycle: "monthly" | "yearly" = "monthly", signal?: AbortSignal) =>
    request(
      `/subscription/qris/session?tier=${encodeURIComponent(tier)}&billing_cycle=${encodeURIComponent(billingCycle)}`,
      z.object({
        qr_id: z.string(),
        order_id: z.string(),
        tier: z.string(),
        billing_cycle: z.string(),
        amount: z.number(),
        payload: z.string(),
        qr_image_base64: z.string(),
        created_at: z.number(),
        expires_at: z.number(),
        seconds_remaining: z.number(),
        status: z.string(),
      }),
      { signal }
    ),
  checkQrisStatus: (qrId: string, signal?: AbortSignal) =>
    request(
      `/subscription/qris/status/${encodeURIComponent(qrId)}`,
      z.object({
        qr_id: z.string(),
        order_id: z.string(),
        status: z.string(),
        is_valid: z.boolean(),
        seconds_remaining: z.number(),
        paid_at: z.number().nullable().optional(),
      }),
      { signal }
    ),
  simulateQrisPayment: (qrId: string, paidAmount: number) =>
    request("/subscription/qris/simulate-payment", z.any(), {
      method: "POST",
      json: { qr_id: qrId, paid_amount: paidAmount },
    }),
  createDokuCheckout: (tier: string, billingCycle: "monthly" | "yearly" = "monthly") =>
    request("/subscription/doku/checkout", z.any(), {
      method: "POST",
      json: { tier, billing_cycle: billingCycle },
    }),

  // API Keys (server-to-server integrations)
  listApiKeys: (signal?: AbortSignal) =>
    request("/api-keys", z.array(apiKeyItemSchema), { signal }),
  createApiKey: (name: string, expiresInDays?: number | null) =>
    request("/api-keys", createApiKeyResponseSchema, {
      method: "POST",
      json: {
        name,
        ...(expiresInDays ? { expires_in_days: expiresInDays } : {}),
      },
    }),
  async revokeApiKey(id: string): Promise<void> {
    await send(`/api-keys/${encodeURIComponent(id)}`, { method: "DELETE" });
  },
};
