import type { NextConfig } from "next";
import { buildSecurityHeaders } from "./src/lib/security/headers";

const isDev = process.env.NODE_ENV === "development";
const securityHeaders = buildSecurityHeaders({
  development: isDev,
  production: process.env.NODE_ENV === "production",
  analyticsEnabled: Boolean(process.env.NEXT_PUBLIC_ANALYTICS_DOMAIN),
});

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
