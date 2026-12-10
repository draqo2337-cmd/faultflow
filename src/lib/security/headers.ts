export type SecurityHeader = { key: string; value: string };

export function buildSecurityHeaders({
  development,
  production,
}: {
  development: boolean;
  production: boolean;
}): SecurityHeader[] {
  const googleScriptOrigins = " https://www.googletagmanager.com https://www.googleadservices.com https://www.google.com";
  const googleImageOrigins = " https://www.googletagmanager.com https://www.googleadservices.com https://googleads.g.doubleclick.net https://pagead2.googlesyndication.com https://www.google.com";
  const googleConnectOrigins = " https://www.googletagmanager.com https://www.googleadservices.com https://googleads.g.doubleclick.net https://pagead2.googlesyndication.com https://www.google.com https://ad.doubleclick.net";
  const googleFrameOrigins = " https://www.googletagmanager.com https://www.googleadservices.com";
  const csp = [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline'",
    `script-src-elem 'self' 'unsafe-inline'${googleScriptOrigins}`,
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: blob:${googleImageOrigins}`,
    "font-src 'self'",
    `connect-src 'self'${development ? " ws: wss:" : ""}${googleConnectOrigins}`,
    `frame-src 'self'${googleFrameOrigins}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");

  const headers: SecurityHeader[] = [
    { key: "Content-Security-Policy", value: csp },
    { key: "X-Frame-Options", value: "DENY" },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    {
      // Camera scanning and Screen Wake Lock stay limited to this origin.
      key: "Permissions-Policy",
      value: "camera=(self), microphone=(), geolocation=(), payment=()",
    },
  ];

  if (production) {
    headers.push({
      key: "Strict-Transport-Security",
      value: "max-age=31536000",
    });
  }

  return headers;
}
