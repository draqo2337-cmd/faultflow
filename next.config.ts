import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";

// Content-Security-Policy applied to every route.
// - Dev: allows 'unsafe-eval' (React Refresh) and HMR websockets.
// - Prod: locked to 'self' plus the inline bootstrap scripts Next.js injects.
// - Privacy analytics (Plausible) is added only when NEXT_PUBLIC_ANALYTICS_DOMAIN is set.
// - Phase 6 will extend script-src/connect-src ONLY when ads are enabled
//   (NEXT_PUBLIC_ADS_ENABLED=true) — never load third-party ad scripts otherwise.
const analyticsOrigin = process.env.NEXT_PUBLIC_ANALYTICS_DOMAIN
  ? " https://plausible.io"
  : "";

const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}${analyticsOrigin}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  `connect-src 'self'${isDev ? " ws: wss:" : ""}${analyticsOrigin}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    // Screen Wake Lock (Workshop Mode) is intentionally left at its default
    // self-allowlist — do not add 'wake-lock=()' here.
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=()",
  },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  cacheComponents: true,
  partialPrefetching: true,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
