import { describe, it, expect, vi, afterEach } from "vitest";
import {
  generateCSRFToken,
  getCookieValue,
  validateCSRFToken,
  validateCSRFRequest,
  assertSameOrigin,
  createCsrfToken,
  validateCsrfToken,
  assertCsrfToken,
  CSRF_COOKIE_NAME,
  CSRF_HEADER_NAME,
  CSRF_FORM_FIELD,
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

describe("form csrf token (session-bound synchronizer token)", () => {
  const USER = "user-123";
  const OTHER_USER = "user-456";
  const NOW = Date.UTC(2026, 0, 1, 12, 0, 0);

  it("creates a deterministic token for the same user and time bucket", () => {
    expect(createCsrfToken(USER, NOW)).toBe(createCsrfToken(USER, NOW));
  });

  it("creates different tokens for different users", () => {
    expect(createCsrfToken(USER, NOW)).not.toBe(createCsrfToken(OTHER_USER, NOW));
  });

  it("validates a freshly created token", () => {
    expect(validateCsrfToken(createCsrfToken(USER, NOW), USER, NOW)).toBe(true);
  });

  it("rejects a token issued for another user", () => {
    expect(validateCsrfToken(createCsrfToken(OTHER_USER, NOW), USER, NOW)).toBe(false);
  });

  it("rejects a missing or malformed token", () => {
    expect(validateCsrfToken(null, USER, NOW)).toBe(false);
    expect(validateCsrfToken("", USER, NOW)).toBe(false);
    expect(validateCsrfToken("not-a-token", USER, NOW)).toBe(false);
  });

  it("accepts a token from the previous bucket (grace window) but not an old one", () => {
    const oneHour = 60 * 60 * 1000;
    const previousBucketToken = createCsrfToken(USER, NOW - oneHour);
    const oldToken = createCsrfToken(USER, NOW - 5 * oneHour);
    expect(validateCsrfToken(previousBucketToken, USER, NOW)).toBe(true);
    expect(validateCsrfToken(oldToken, USER, NOW)).toBe(false);
  });

  it("asserts a valid token from form data", () => {
    const formData = new FormData();
    formData.set(CSRF_FORM_FIELD, createCsrfToken(USER, NOW));
    expect(() => assertCsrfToken(formData, USER, NOW)).not.toThrow();
  });

  it("throws when the token is missing or belongs to another user", () => {
    const missing = new FormData();
    expect(() => assertCsrfToken(missing, USER, NOW)).toThrow("CSRF_TOKEN_INVALID");

    const foreign = new FormData();
    foreign.set(CSRF_FORM_FIELD, createCsrfToken(OTHER_USER, NOW));
    expect(() => assertCsrfToken(foreign, USER, NOW)).toThrow("CSRF_TOKEN_INVALID");
  });
});