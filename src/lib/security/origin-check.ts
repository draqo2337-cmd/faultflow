import { getPublicEnv } from "@/lib/env";

function hostMatches(value: string, requestHost: string, configuredHost: string): boolean {
  try {
    const host = new URL(value).host.toLowerCase();
    return host === requestHost.toLowerCase() || host === configuredHost.toLowerCase();
  } catch {
    return false;
  }
}

/**
 * Origin/Referer check for mutating routes. Requests without either header are
 * allowed for same-origin server/test clients; any supplied header must match
 * the request host or the configured public site host.
 */
export function isSameOriginRequest(request: Request): boolean {
  let requestHost = request.headers.get("host");
  if (!requestHost) {
    try {
      requestHost = new URL(request.url).host;
    } catch {
      return false;
    }
  }

  let configuredHost = requestHost;
  try {
    configuredHost = new URL(getPublicEnv().NEXT_PUBLIC_SITE_URL).host;
  } catch {
    // Fall back to the request host if public config is malformed; env
    // validation elsewhere will surface the configuration problem.
  }

  const origin = request.headers.get("origin");
  if (origin && !hostMatches(origin, requestHost, configuredHost)) return false;
  const referer = request.headers.get("referer");
  if (referer && !hostMatches(referer, requestHost, configuredHost)) return false;
  return true;
}
