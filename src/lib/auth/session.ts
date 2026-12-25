import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { verifyPasswordHash } from "./password";

export const ADMIN_SESSION_COOKIE = "hvc_admin_session";
export const ADMIN_SESSION_MAX_AGE_SECONDS = 8 * 60 * 60;

function getAdminPasswordHash() {
  return process.env.ADMIN_PASSWORD_HASH ?? "";
}

function getSessionSecret() {
  const secret = process.env.SESSION_SECRET ?? "";
  return secret.length >= 32 ? secret : null;
}

// The password hash is part of the signed data, so changing the admin password
// ends every session that was issued before the change.
function signSession(payload: string, secret: string, passwordHash: string) {
  return createHmac("sha256", secret)
    .update(`admin-session:${payload}:${passwordHash}`)
    .digest("hex");
}

export async function verifyAdminPassword(input: string) {
  const storedHash = getAdminPasswordHash();

  if (!storedHash) {
    return false;
  }

  return verifyPasswordHash(input, storedHash);
}

export function createAdminSessionToken() {
  const secret = getSessionSecret();

  if (!secret) {
    throw new Error("SESSION_SECRET must be at least 32 characters.");
  }

  const expiresAt = Date.now() + ADMIN_SESSION_MAX_AGE_SECONDS * 1000;
  const payload = `${expiresAt}.${randomBytes(16).toString("hex")}`;

  return `${payload}.${signSession(payload, secret, getAdminPasswordHash())}`;
}

function isValidSessionToken(token: string) {
  const secret = getSessionSecret();
  const passwordHash = getAdminPasswordHash();
  const match = /^((\d+)\.[a-f0-9]{32})\.([a-f0-9]{64})$/.exec(token);

  if (!secret || !passwordHash || !match) {
    return false;
  }

  const [, payload, expiresAt, signature] = match;
  const expected = signSession(payload, secret, passwordHash);

  return (
    timingSafeEqual(Buffer.from(signature), Buffer.from(expected)) &&
    Date.now() < Number(expiresAt)
  );
}

export async function hasAdminSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;

  return token ? isValidSessionToken(token) : false;
}

export async function setAdminSession() {
  const cookieStore = await cookies();
  cookieStore.set(ADMIN_SESSION_COOKIE, createAdminSessionToken(), {
    httpOnly: true,
    maxAge: ADMIN_SESSION_MAX_AGE_SECONDS,
    path: "/",
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production"
  });
}

export async function clearAdminSession() {
  const cookieStore = await cookies();
  cookieStore.delete(ADMIN_SESSION_COOKIE);
}
