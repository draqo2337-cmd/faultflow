import { getServerEnv } from "@/lib/env";
import { logger } from "@/lib/logger";

export interface TurnstileResult {
  success: boolean;
  skipped: boolean;
}

/**
 * Optional Cloudflare Turnstile verification. Local development skips cleanly
 * when no secret is configured. Once a secret exists, missing tokens, network
 * failures, and unsuccessful verification all fail closed.
 */
export async function verifyTurnstile(
  token: string | undefined,
  secret = getServerEnv().TURNSTILE_SECRET_KEY,
): Promise<TurnstileResult> {
  if (!secret) return { success: true, skipped: true };
  if (!token) return { success: false, skipped: false };

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ secret, response: token }),
      signal: controller.signal,
      cache: "no-store",
    });
    const result = (await response.json()) as { success?: unknown };
    return { success: response.ok && result.success === true, skipped: false };
  } catch (error) {
    logger.warn("Turnstile verification failed closed", {
      errorName: error instanceof Error ? error.name : "UnknownError",
    });
    return { success: false, skipped: false };
  } finally {
    clearTimeout(timeout);
  }
}
