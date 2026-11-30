import { describe, it, expect, vi, afterEach } from "vitest";
import {
  generateCSRFToken,
  getCookieValue,
  validateCSRFToken,
  validateCSRFRequest,
  assertSameOrigin,
  CSRF_COOKIE_NAME,
  CSRF_HEADER_NAME,
} from "@/lib/csrf";

const headersMock = vi.hoisted(() => vi.fn());

vi.mock("next/headers", () => ({
  headers: headersMock,
}));

afterEach(() => {
  headersMock.mockReset();
});

function postRequest(headers: Record<string, string>) {
  return new Request("http://localhost:3000/api/auth/forgot-password", {
    method: "POST",
    headers,
  });
}

describe("csrf token generation", () => {
  it("creates a random 64-char hex token each time", () => {
    const first = generateCSRFToken();
    const second = generateCSRFToken();
    expect(first).toMatch(/^[0-9a-f]{64}$/);
    expect(first).not.toBe(second);
  });
});

describe("csrf double-submit validation", () => {
  it("accepts a matching header and cookie", () => {
    const token = generateCSRFToken();
    expect(validateCSRFToken(token, token)).toBe(true);
  });

  it("rejects a mismatched header and cookie", () => {
    expect(validateCSRFToken(generateCSRFToken(), generateCSRFToken())).toBe(false);
    expect(validateCSRFToken("abc", "abcd")).toBe(false);
    expect(validateCSRFToken("abc", "xyz")).toBe(false);
  });

  it("rejects when the cookie is missing", () => {
    const token = generateCSRFToken();
    expect(validateCSRFToken(token, null)).toBe(false);
    expect(validateCSRFToken(token, undefined)).toBe(false);
    expect(validateCSRFToken(token, "")).toBe(false);
  });

  it("rejects when the header is missing", () => {
    const token = generateCSRFToken();
    expect(validateCSRFToken(null, token)).toBe(false);
    expect(validateCSRFToken(undefined, token)).toBe(false);
  });
});

describe("csrf request validation", () => {
  it("accepts a request carrying both cookie and header", () => {
    const token = generateCSRFToken();
    const request = postRequest({
      cookie: `${CSRF_COOKIE_NAME}=${token}`,
      [CSRF_HEADER_NAME]: token,
    });
    expect(validateCSRFRequest(request)).toBe(true);
  });

  it("rejects a request without the cookie", () => {
    const token = generateCSRFToken();
    const request = postRequest({ [CSRF_HEADER_NAME]: token });
    expect(validateCSRFRequest(request)).toBe(false);
  });

  it("rejects a request without the header", () => {
    const token = generateCSRFToken();
    const request = postRequest({ cookie: `${CSRF_COOKIE_NAME}=${token}` });
    expect(validateCSRFRequest(request)).toBe(false);
  });

  it("rejects a request where cookie and header differ", () => {
    const request = postRequest({
      cookie: `${CSRF_COOKIE_NAME}=${generateCSRFToken()}`,
      [CSRF_HEADER_NAME]: generateCSRFToken(),
    });
    expect(validateCSRFRequest(request)).toBe(false);
  });
});

describe("cookie parsing", () => {
  it("reads a named cookie among others", () => {
    expect(getCookieValue(`a=1; ${CSRF_COOKIE_NAME}=abc123; b=2`, CSRF_COOKIE_NAME)).toBe(
      "abc123",
    );
  });

  it("returns null when the cookie or header is absent", () => {
    expect(getCookieValue(null, CSRF_COOKIE_NAME)).toBeNull();
    expect(getCookieValue("a=1; b=2", CSRF_COOKIE_NAME)).toBeNull();
  });
});

describe("same-origin guard for server actions", () => {
  function mockHeaders(values: Record<string, string>) {
    headersMock.mockResolvedValue({
      get: (name: string) => values[name.toLowerCase()] ?? null,
    });
  }

  it("accepts a request whose origin matches the host", async () => {
    mockHeaders({ origin: "http://localhost:3000", host: "localhost:3000" });
    await expect(assertSameOrigin()).resolves.toBeUndefined();
  });

  it("accepts a request behind a proxy using x-forwarded-host", async () => {
    mockHeaders({
      origin: "https://chineh.example",
      "x-forwarded-host": "chineh.example",
    });
    await expect(assertSameOrigin()).resolves.toBeUndefined();
  });

  it("rejects a cross-origin request", async () => {
    mockHeaders({ origin: "https://evil.example", host: "localhost:3000" });
    await expect(assertSameOrigin()).rejects.toThrow("ORIGIN_MISMATCH");
  });

  it("rejects a malformed origin header", async () => {
    mockHeaders({ origin: "not-a-url", host: "localhost:3000" });
    await expect(assertSameOrigin()).rejects.toThrow("ORIGIN_MISMATCH");
  });

  it("allows requests without an origin header (non-browser clients)", async () => {
    mockHeaders({ host: "localhost:3000" });
    await expect(assertSameOrigin()).resolves.toBeUndefined();
  });
});