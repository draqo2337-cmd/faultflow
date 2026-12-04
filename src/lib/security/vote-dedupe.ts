import { createHash, randomUUID } from "node:crypto";

export const VOTER_COOKIE_NAME = "faultflow_voter";
export const VOTER_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365;

function sha256(value: string): string {
  return createHash("sha256").update(value, "utf8").digest("hex");
}

function readCookie(request: Request, name: string): string | undefined {
  const header = request.headers.get("cookie");
  if (!header) return undefined;
  for (const part of header.split(";")) {
    const separator = part.indexOf("=");
    if (separator < 0) continue;
    const key = part.slice(0, separator).trim();
    if (key !== name) continue;
    try {
      return decodeURIComponent(part.slice(separator + 1).trim());
    } catch {
      return undefined;
    }
  }
  return undefined;
}

export function getVoterCookie(request: Request): string | undefined {
  const token = readCookie(request, VOTER_COOKIE_NAME);
  return token && /^[a-zA-Z0-9_-]{16,128}$/.test(token) ? token : undefined;
}

export function createVoterToken(): string {
  return randomUUID();
}

/**
 * Network fingerprints are used transiently for rate limiting and as a
 * fallback for clients that do not return the voter cookie. Only this salted
 * hash reaches the limiter/database; the raw address is never persisted.
 * In production, the deployment proxy must overwrite forwarding headers.
 */
export function getNetworkKey(request: Request, salt: string): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const address = forwarded || request.headers.get("x-real-ip")?.trim() || "unknown";
  const userAgent = request.headers.get("user-agent")?.slice(0, 256) || "unknown";
  return sha256(`${salt}|network|${address}|${userAgent}`);
}

/**
 * A returning voter is identified by the random HttpOnly cookie. Without one,
 * the network fingerprint is the fallback identity, so cookie-less repeat
 * submissions still receive duplicate protection.
 */
export function getVoterIdentity(request: Request, networkKey: string): {
  identity: string;
  cookieToken: string;
  shouldSetCookie: boolean;
} {
  const existing = getVoterCookie(request);
  return {
    identity: existing ?? networkKey,
    cookieToken: existing ?? createVoterToken(),
    shouldSetCookie: !existing,
  };
}

export function computeVoterHash(
  salt: string,
  identity: string,
  treeId: string,
  nodeId: string,
): string {
  return sha256(`${salt}|vote|${identity}|${treeId}|${nodeId}`);
}
