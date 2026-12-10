import { describe, expect, it } from "vitest";
import { buildSecurityHeaders } from "@/lib/security/headers";

function valuesFor(options: { development: boolean; production: boolean }) {
  return Object.fromEntries(buildSecurityHeaders(options).map(({ key, value }) => [key, value]));
}

function cspDirectives(csp: string): Map<string, string> {
  return new Map(csp.split(";").map((directive) => {
    const [name, ...sources] = directive.trim().split(/\s+/);
    return [name ?? "", sources.join(" ")];
  }));
}

describe("production security headers", () => {
  it("sets required production headers and permits only the explicit Google Tag hosts", () => {
    const headers = valuesFor({ development: false, production: true });
    const csp = headers["Content-Security-Policy"] as string;
    const directives = cspDirectives(csp);
    expect(headers["Strict-Transport-Security"]).toBe("max-age=31536000");
    expect(headers["X-Content-Type-Options"]).toBe("nosniff");
    expect(headers["X-Frame-Options"]).toBe("DENY");
    expect(headers["Referrer-Policy"]).toBe("strict-origin-when-cross-origin");
    expect(headers["Permissions-Policy"]).toBe("camera=(self), microphone=(), geolocation=(), payment=()");
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("base-uri 'self'");
    expect(csp).toContain("form-action 'self'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(directives.get("script-src-elem")).toContain("https://www.googletagmanager.com");
    expect(directives.get("script-src-elem")).toContain("https://www.googleadservices.com");
    expect(directives.get("script-src-elem")).toContain("https://www.google.com");
    for (const origin of [
      "https://www.googletagmanager.com",
      "https://www.googleadservices.com",
      "https://googleads.g.doubleclick.net",
      "https://pagead2.googlesyndication.com",
      "https://www.google.com",
    ]) expect(directives.get("img-src")).toContain(origin);
    for (const origin of [
      "https://www.googletagmanager.com",
      "https://www.googleadservices.com",
      "https://googleads.g.doubleclick.net",
      "https://pagead2.googlesyndication.com",
      "https://www.google.com",
      "https://ad.doubleclick.net",
    ]) expect(directives.get("connect-src")).toContain(origin);
    expect(directives.get("frame-src")).toContain("'self'");
    expect(directives.get("frame-src")).toContain("https://www.googletagmanager.com");
    expect(directives.get("frame-src")).toContain("https://www.googleadservices.com");
    expect(csp).not.toContain("'unsafe-eval'");
    expect(csp).not.toMatch(/(?:^|\s)https:(?:\s|;|$)/);
  });

  it("allows development refresh sockets without weakening script policy", () => {
    const headers = valuesFor({ development: true, production: false });
    expect(headers["Strict-Transport-Security"]).toBeUndefined();
    expect(headers["Content-Security-Policy"]).toContain("ws: wss:");
    expect(headers["Content-Security-Policy"]).not.toContain("'unsafe-eval'");
  });

  it("does not allow the retired automatic pageview provider", () => {
    const headers = valuesFor({ development: false, production: true });
    expect(headers["Content-Security-Policy"]).not.toContain("plausible.io");
    expect(headers["Content-Security-Policy"]).not.toContain("unsafe-eval");
  });
});
