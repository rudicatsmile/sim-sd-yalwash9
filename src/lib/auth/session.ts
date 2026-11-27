import type { Peran } from "@prisma/client";

export const SESSION_COOKIE_NAME = "smp_session";
const SESSION_TTL_SECONDS = 60 * 60 * 12; // 12 jam

export interface SessionPayload {
  userId: string;
  peran: Peran;
  nama: string;
  exp: number;
}

function getSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 16) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("SESSION_SECRET wajib dikonfigurasi minimal 16 karakter di production.");
    }
    return "dev-fallback-session-secret-change-in-env";
  }
  return secret;
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(str: string): Uint8Array {
  const base64 = str.replace(/-/g, "+").replace(/_/g, "/");
  const pad = base64.length % 4 === 0 ? "" : "=".repeat(4 - (base64.length % 4));
  const binary = atob(base64 + pad);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function importHmacKey(secret: string): Promise<CryptoKey> {
  const enc = new TextEncoder();
  return globalThis.crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

export async function signSessionToken(
  data: Omit<SessionPayload, "exp">,
  ttlSeconds = SESSION_TTL_SECONDS
): Promise<string> {
  const payload: SessionPayload = {
    ...data,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const enc = new TextEncoder();
  const payloadB64 = toBase64Url(enc.encode(JSON.stringify(payload)));
  const key = await importHmacKey(getSecret());
  const sig = await globalThis.crypto.subtle.sign("HMAC", key, enc.encode(payloadB64));
  const sigB64 = toBase64Url(new Uint8Array(sig));
  return `${payloadB64}.${sigB64}`;
}

export async function verifySessionToken(token: string | undefined): Promise<SessionPayload | null> {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return null;

  try {
    const enc = new TextEncoder();
    const key = await importHmacKey(getSecret());
    const sigBytes = fromBase64Url(sigB64);
    const sigBuffer = new Uint8Array(sigBytes).buffer;
    const valid = await globalThis.crypto.subtle.verify(
      "HMAC",
      key,
      sigBuffer,
      enc.encode(payloadB64)
    );
    if (!valid) return null;

    const jsonStr = new TextDecoder().decode(fromBase64Url(payloadB64));
    const parsed = JSON.parse(jsonStr) as SessionPayload;
    if (!parsed.userId || !parsed.peran || !parsed.exp) return null;
    if (parsed.exp < Math.floor(Date.now() / 1000)) return null;
    return parsed;
  } catch (err) {
    console.error("[AUTH] verifySessionToken gagal:", err instanceof Error ? err.message : err);
    return null;
  }
}

export function isRequestHttps(req: {
  url: string;
  headers: { get(name: string): string | null };
}): boolean {
  const proto = req.headers.get("x-forwarded-proto") || "";
  const originOrReferer = req.headers.get("origin") || req.headers.get("referer") || "";
  return (
    proto.includes("https") ||
    originOrReferer.startsWith("https://") ||
    req.url.startsWith("https://") ||
    (process.env.NEXT_PUBLIC_APP_URL ?? "").startsWith("https://")
  );
}

export function getSessionCookieOptions(isHttpsOverride?: boolean) {
  const isHttps =
    typeof isHttpsOverride === "boolean"
      ? isHttpsOverride
      : process.env.NODE_ENV === "production" ||
        (process.env.NEXT_PUBLIC_APP_URL ?? "").startsWith("https://");
  return {
    name: SESSION_COOKIE_NAME,
    httpOnly: true,
    sameSite: "lax" as const,
    secure: isHttps,
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  };
}
