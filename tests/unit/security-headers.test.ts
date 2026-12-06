import { describe, expect, it } from "vitest";
import { buildSecurityHeaders } from "@/lib/security/headers";

function valuesFor(options: { development: boolean; production: boolean; analyticsEnabled: boolean }) {
  return Object.fromEntries(buildSecurityHeaders(options).map(({ key, value }) => [key, value]));
}

describe("production security headers", () => {
  it("sets the required production headers and keeps the fixed inline theme bootstrap compatible", () => {
    const headers = valuesFor({ development: false, production: true, analyticsEnabled: false });
    expect(headers["Strict-Transport-Security"]).toBe("max-age=31536000");
    expect(headers["X-Content-Type-Options"]).toBe("nosniff");
    expect(headers["X-Frame-Options"]).toBe("DENY");
    expect(headers["Referrer-Policy"]).toBe("strict-origin-when-cross-origin");
    expect(headers["Permissions-Policy"]).toBe("camera=(self), microphone=(), geolocation=(), payment=()");
    expect(headers["Content-Security-Policy"]).toContain("script-src 'self' 'unsafe-inline'");
    expect(headers["Content-Security-Policy"]).not.toContain("'unsafe-eval'");
    expect(headers["Content-Security-Policy"]).toContain("frame-ancestors 'none'");
  });

  it("allows development refresh sockets without shipping HSTS in development", () => {
    const headers = valuesFor({ development: true, production: false, analyticsEnabled: false });
    expect(headers["Strict-Transport-Security"]).toBeUndefined();
    expect(headers["Content-Security-Policy"]).toContain("'unsafe-eval'");
    expect(headers["Content-Security-Policy"]).toContain("ws: wss:");
  });

  it("allows the configured Plausible origin only when optional analytics is enabled", () => {
    const disabled = valuesFor({ development: false, production: true, analyticsEnabled: false });
    const enabled = valuesFor({ development: false, production: true, analyticsEnabled: true });
    expect(disabled["Content-Security-Policy"]).not.toContain("plausible.io");
    expect(enabled["Content-Security-Policy"]).toContain("script-src 'self' 'unsafe-inline' https://plausible.io");
    expect(enabled["Content-Security-Policy"]).toContain("connect-src 'self' https://plausible.io");
  });
});
