// @vitest-environment node
import { describe, expect, it } from "vitest";
import { isAdminAuthorized, constantTimeTokenEqual } from "@/lib/security/auth-guard";
import { createRateLimiter } from "@/lib/security/rate-limit";
import { computeVoterHash, getNetworkKey, getVoterIdentity, getVoterCookie } from "@/lib/security/vote-dedupe";

describe("rate limiter", () => {
  it("allows up to the limit then blocks with a retry window", () => {
    const limiter = createRateLimiter({ limit: 3, windowMs: 60000 });
    expect(limiter.consume("client-a").allowed).toBe(true);
    expect(limiter.consume("client-a").allowed).toBe(true);
    expect(limiter.consume("client-a").allowed).toBe(true);
    const blocked = limiter.consume("client-a");
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
    expect(limiter.consume("client-b").allowed).toBe(true);
  });

  it("expires old timestamps in the sliding window", () => {
    let clock = 1_000_000;
    const limiter = createRateLimiter({ limit: 2, windowMs: 1000, now: () => clock });
    limiter.consume("client-a");
    limiter.consume("client-a");
    expect(limiter.consume("client-a").allowed).toBe(false);
    clock += 1001;
    expect(limiter.consume("client-a").allowed).toBe(true);
  });
});

describe("vote dedupe helpers", () => {
  const salt = "unit-test-salt-32-characters-long!!";

  it("never stores the raw network identity", () => {
    const request = new Request("http://localhost:3000/api/votes", {
      headers: { "x-forwarded-for": "203.0.113.7", "user-agent": "vitest" },
    });
    const key = getNetworkKey(request, salt);
    expect(key).not.toContain("203.0.113.7");
    expect(key).toMatch(/^[a-f0-9]{64}$/);
  });

  it("produces distinct hashes per tree and node", () => {
    const request = new Request("http://localhost:3000/api/votes", { headers: { cookie: "faultflow_voter=voter-000000000001" } });
    expect(computeVoterHash(salt, "voter-1", "tree", "node-a")).not.toBe(computeVoterHash(salt, "voter-1", "tree", "node-b"));
    expect(computeVoterHash(salt, "voter-1", "tree", "node-a")).toBe(computeVoterHash(salt, "voter-1", "tree", "node-a"));
  });

  it("prefers the cookie identity and flags when a cookie must be set", () => {
    const withCookie = getVoterIdentity(
      new Request("http://localhost:3000/api/votes", { headers: { cookie: "faultflow_voter=voter-000000000001" } }),
      "network-key",
    );
    expect(withCookie).toMatchObject({ identity: "voter-000000000001", shouldSetCookie: false });

    const withoutCookie = getVoterIdentity(new Request("http://localhost:3000/api/votes"), "network-key");
    expect(withoutCookie.shouldSetCookie).toBe(true);
    expect(withoutCookie.cookieToken).toMatch(/^[a-zA-Z0-9_-]{16,128}$/);
  });

  it("rejects malformed voter cookies", () => {
    const request = new Request("http://localhost:3000/api/votes", { headers: { cookie: "faultflow_voter=x!" } });
    expect(getVoterCookie(request)).toBeUndefined();
  });
});

describe("admin guard", () => {
  it("compares tokens in constant time and fails closed", () => {
    expect(constantTimeTokenEqual("token-123", "token-123")).toBe(true);
    expect(constantTimeTokenEqual("token-123", "token-124")).toBe(false);
    expect(constantTimeTokenEqual("short", "longer-token")).toBe(false);

    const request = new Request("http://localhost:3000/api/admin", { headers: { authorization: "Bearer admin-secret" } });
    expect(isAdminAuthorized(request, "admin-secret")).toBe(true);
    expect(isAdminAuthorized(request, "other-secret")).toBe(false);
    expect(isAdminAuthorized(new Request("http://localhost:3000/api/admin"), "admin-secret")).toBe(false);
    expect(isAdminAuthorized(request, undefined as unknown as string)).toBe(false);
  });
});
