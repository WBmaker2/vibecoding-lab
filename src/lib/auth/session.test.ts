import { createHash } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  ADMIN_SESSION_COOKIE,
  ADMIN_SESSION_MAX_AGE_SECONDS,
  createAdminSessionToken,
  hasAdminSession,
  setAdminSession,
  verifyAdminPassword
} from "./session";
import { createPasswordHash } from "./password";

const VALID_SECRET = "0123456789abcdef0123456789abcdef";
const LOGIN_TIME = new Date("2026-12-25T00:00:00.000Z");

const mocks = vi.hoisted(() => ({
  cookies: vi.fn(),
  cookieStore: {
    delete: vi.fn(),
    get: vi.fn(),
    set: vi.fn()
  }
}));

vi.mock("next/headers", () => ({
  cookies: mocks.cookies
}));

describe("session helpers", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.cookies.mockResolvedValue(mocks.cookieStore);
    delete process.env.SESSION_SECRET;
    process.env.ADMIN_PASSWORD_HASH = "scrypt:fixedsalt:aabbcc";
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("accepts the configured password", async () => {
    process.env.ADMIN_PASSWORD_HASH = createPasswordHash(
      "very-secret-password",
      "fixedsalt"
    );

    await expect(
      verifyAdminPassword("very-secret-password")
    ).resolves.toBe(true);
  });

  it("rejects a wrong password", async () => {
    process.env.ADMIN_PASSWORD_HASH = createPasswordHash(
      "very-secret-password",
      "fixedsalt"
    );

    await expect(verifyAdminPassword("wrong-password")).resolves.toBe(false);
  });

  it("creates a different token for every login", () => {
    process.env.SESSION_SECRET = VALID_SECRET;
    vi.useFakeTimers();
    vi.setSystemTime(LOGIN_TIME);

    expect(ADMIN_SESSION_COOKIE).toBe("hvc_admin_session");
    expect(createAdminSessionToken()).not.toBe(createAdminSessionToken());
  });

  it("rejects a token once its lifetime has passed", async () => {
    process.env.SESSION_SECRET = VALID_SECRET;
    vi.useFakeTimers();
    vi.setSystemTime(LOGIN_TIME);
    mocks.cookieStore.get.mockReturnValue({ value: createAdminSessionToken() });

    vi.setSystemTime(LOGIN_TIME.getTime() + 8 * 60 * 60 * 1000 - 1);
    await expect(hasAdminSession()).resolves.toBe(true);

    vi.setSystemTime(LOGIN_TIME.getTime() + 8 * 60 * 60 * 1000);
    await expect(hasAdminSession()).resolves.toBe(false);
  });

  it("rejects a token whose expiry was extended", async () => {
    process.env.SESSION_SECRET = VALID_SECRET;
    const [expiresAt, nonce, signature] = createAdminSessionToken().split(".");
    mocks.cookieStore.get.mockReturnValue({
      value: `${Number(expiresAt) + 60_000}.${nonce}.${signature}`
    });

    await expect(hasAdminSession()).resolves.toBe(false);
  });

  it("rejects the fixed token issued by earlier versions", async () => {
    process.env.SESSION_SECRET = VALID_SECRET;
    mocks.cookieStore.get.mockReturnValue({
      value: createHash("sha256").update(`admin:${VALID_SECRET}`).digest("hex")
    });

    await expect(hasAdminSession()).resolves.toBe(false);
  });

  it.each(["scrypt:othersalt:ddeeff", ""])(
    "rejects existing tokens when the password hash becomes %j",
    async (nextHash) => {
      process.env.SESSION_SECRET = VALID_SECRET;
      mocks.cookieStore.get.mockReturnValue({
        value: createAdminSessionToken()
      });
      await expect(hasAdminSession()).resolves.toBe(true);

      process.env.ADMIN_PASSWORD_HASH = nextHash;
      await expect(hasAdminSession()).resolves.toBe(false);
    }
  );

  it("sets a protected cookie that expires with the token", async () => {
    process.env.SESSION_SECRET = VALID_SECRET;
    await setAdminSession();

    expect(ADMIN_SESSION_MAX_AGE_SECONDS).toBe(8 * 60 * 60);
    expect(mocks.cookieStore.set).toHaveBeenCalledWith(
      ADMIN_SESSION_COOKIE,
      expect.any(String),
      expect.objectContaining({
        httpOnly: true,
        maxAge: ADMIN_SESSION_MAX_AGE_SECONDS,
        sameSite: "lax"
      })
    );
  });

  it.each([undefined, "too-short"]) (
    "fails closed when SESSION_SECRET is %s",
    async (secret) => {
      if (secret === undefined) {
        delete process.env.SESSION_SECRET;
      } else {
        process.env.SESSION_SECRET = secret;
      }

      mocks.cookieStore.get.mockReturnValue({
        value: "invalid-session-token"
      });

      await expect(hasAdminSession()).resolves.toBe(false);
      expect(() => createAdminSessionToken()).toThrow(
        "SESSION_SECRET must be at least 32 characters."
      );
      await expect(setAdminSession()).rejects.toThrow(
        "SESSION_SECRET must be at least 32 characters."
      );
      expect(mocks.cookieStore.set).not.toHaveBeenCalled();
    }
  );

  it("accepts only the exact valid session token", async () => {
    process.env.SESSION_SECRET = VALID_SECRET;
    const validToken = createAdminSessionToken();

    mocks.cookieStore.get.mockReturnValue({ value: validToken });
    await expect(hasAdminSession()).resolves.toBe(true);

    mocks.cookieStore.get.mockReturnValue({ value: `${validToken}x` });
    await expect(hasAdminSession()).resolves.toBe(false);

    mocks.cookieStore.get.mockReturnValue({ value: validToken.slice(0, 8) });
    await expect(hasAdminSession()).resolves.toBe(false);
  });

  it.each([
    [31, false],
    [32, true]
  ])("honors the %s-character session secret boundary", (length, valid) => {
    process.env.SESSION_SECRET = "s".repeat(length);

    if (valid) {
      expect(createAdminSessionToken()).toEqual(expect.any(String));
    } else {
      expect(() => createAdminSessionToken()).toThrow(
        "SESSION_SECRET must be at least 32 characters."
      );
    }
  });
});
