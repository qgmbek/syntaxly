import { createHmac, timingSafeEqual } from "node:crypto";

export const ADMIN_SESSION_COOKIE = "syntaxly_admin_session";
export const ADMIN_SESSION_MAX_AGE = 60 * 60 * 12;
export const ADMIN_PERMISSIONS = new Set(["ULTIMATE", "EDITOR"]);

function getSigningSecret() {
  // MONGODB_URI is already a server-only secret. Deployments can override it
  // with a dedicated ADMIN_SESSION_SECRET to keep sessions across URI changes.
  return process.env.ADMIN_SESSION_SECRET || process.env.MONGODB_URI || "";
}

function sign(value) {
  const secret = getSigningSecret();
  if (!secret) return null;

  return createHmac("sha256", secret).update(value).digest("base64url");
}

export function createAdminSession(
  adminId,
  permission = "EDITOR",
  adminName = "",
) {
  if (!ADMIN_PERMISSIONS.has(permission)) return null;

  const payload = Buffer.from(
    JSON.stringify({
      sub: String(adminId),
      permission,
      ...(typeof adminName === "string" && adminName.trim()
        ? { name: adminName.trim().toUpperCase() }
        : {}),
      exp: Math.floor(Date.now() / 1000) + ADMIN_SESSION_MAX_AGE,
    }),
  ).toString("base64url");
  const signature = sign(payload);

  if (!signature) return null;
  return `${payload}.${signature}`;
}

function readCookie(request, name) {
  const cookieHeader = request.headers.get("cookie");
  if (!cookieHeader) return null;

  for (const part of cookieHeader.split(";")) {
    const separator = part.indexOf("=");
    if (separator < 0) continue;

    if (part.slice(0, separator).trim() === name) {
      return part.slice(separator + 1).trim();
    }
  }

  return null;
}

export function getAdminSession(request) {
  const token = readCookie(request, ADMIN_SESSION_COOKIE);
  if (!token || token.length > 1024) return null;

  const separator = token.lastIndexOf(".");
  if (separator <= 0) return null;

  const payload = token.slice(0, separator);
  const signature = token.slice(separator + 1);
  const expectedSignature = sign(payload);
  if (!expectedSignature) return null;

  const actualBytes = Buffer.from(signature);
  const expectedBytes = Buffer.from(expectedSignature);
  if (
    actualBytes.length !== expectedBytes.length ||
    !timingSafeEqual(actualBytes, expectedBytes)
  ) {
    return null;
  }

  try {
    const session = JSON.parse(Buffer.from(payload, "base64url").toString());
    if (
      typeof session.sub !== "string" ||
      session.sub.length === 0 ||
      !ADMIN_PERMISSIONS.has(session.permission) ||
      !Number.isInteger(session.exp) ||
      session.exp <= Math.floor(Date.now() / 1000)
    ) {
      return null;
    }

    return {
      id: session.sub,
      permission: session.permission,
      name: typeof session.name === "string" ? session.name : "",
    };
  } catch {
    return null;
  }
}

export function hasAdminPermission(request) {
  return Boolean(getAdminSession(request));
}

export function hasUltimatePermission(request) {
  return getAdminSession(request)?.permission === "ULTIMATE";
}

export function adminSessionCookie(
  token,
  secure = process.env.NODE_ENV === "production",
) {
  return [
    `${ADMIN_SESSION_COOKIE}=${token}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Strict",
    `Max-Age=${ADMIN_SESSION_MAX_AGE}`,
    ...(secure ? ["Secure"] : []),
  ].join("; ");
}

export function clearedAdminSessionCookie(
  secure = process.env.NODE_ENV === "production",
) {
  return [
    `${ADMIN_SESSION_COOKIE}=`,
    "Path=/",
    "HttpOnly",
    "SameSite=Strict",
    "Max-Age=0",
    ...(secure ? ["Secure"] : []),
  ].join("; ");
}
