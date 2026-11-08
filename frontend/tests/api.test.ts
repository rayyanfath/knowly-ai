import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api, ApiError, tokenStore, UNAUTHORIZED_EVENT } from "@/lib/api";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

describe("api client", () => {
  beforeEach(() => window.localStorage.clear());
  afterEach(() => vi.unstubAllGlobals());

  it("maps the backend error shape to ApiError", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(json({ error: { code: "conflict", message: "Email sudah terdaftar." } }, 409)));
    await expect(api.register("a@b.co", "password123")).rejects.toMatchObject({ status: 409, code: "conflict", message: "Email sudah terdaftar." });
  });

  it("reports network failures in plain language", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("fetch failed")));
    await expect(api.listDocuments({})).rejects.toMatchObject({ status: 0, code: "network" });
  });

  it("clears the token and signals on 401", async () => {
    tokenStore.set("t");
    const listener = vi.fn();
    window.addEventListener(UNAUTHORIZED_EVENT, listener);
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(json({ error: { code: "unauthorized", message: "x" } }, 401)));
    await expect(api.me()).rejects.toBeInstanceOf(ApiError);
    expect(tokenStore.get()).toBeNull();
    expect(listener).toHaveBeenCalled();
    window.removeEventListener(UNAUTHORIZED_EVENT, listener);
  });

  it("rejects responses that do not match the schema", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(json({ unexpected: true })));
    await expect(api.me()).rejects.toMatchObject({ code: "invalid_response" });
  });

  it("sends the bearer token", async () => {
    tokenStore.set("abc");
    const fetchMock = vi.fn().mockResolvedValue(json({ id: "0b1d6a5e-9c1f-4f43-8b8e-0d9c9c3f1111", email: "a@b.co" }));
    vi.stubGlobal("fetch", fetchMock);
    await api.me();
    const init = fetchMock.mock.calls[0]![1] as RequestInit;
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer abc");
  });
});
