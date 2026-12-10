import { z } from "zod";

/**
 * Central environment-variable validation (Zod).
 *
 * SECURITY BOUNDARY:
 * - `getServerEnv()` MUST only be called from server-side code (route handlers,
 *   Server Components, server-only libs). It throws when called in the browser.
 * - `getPublicEnv()` exposes ONLY `NEXT_PUBLIC_*` variables and is safe anywhere.
 * - Secrets are never prefixed with `NEXT_PUBLIC_` and never imported into
 *   Client Components.
 */

const serverEnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  /** Prisma connection (required from Phase 4; SQLite dev / PostgreSQL prod). */
  DATABASE_URL: z.string().min(1).optional(),
  /** Salt for privacy-preserving vote dedupe hashes (required from Phase 4). */
  VOTE_HASH_SALT: z.string().min(16).optional(),
  /** Cloudflare Turnstile server key (optional; verification skipped cleanly when unset). */
  TURNSTILE_SECRET_KEY: z.string().min(1).optional(),
  /** Constant-time-compare token for future admin/moderation API routes. */
  ADMIN_API_TOKEN: z.string().min(1).optional(),
  /** Log verbosity override: debug | info | warn | error. */
  LOG_LEVEL: z.enum(["debug", "info", "warn", "error"]).optional(),
});

const publicEnvSchema = z.object({
  NEXT_PUBLIC_SITE_URL: z.url().default("http://localhost:3000"),
  /** Display ads stay disabled until production approval (blueprint §11). */
  NEXT_PUBLIC_ADS_ENABLED: z.enum(["true", "false"]).default("false"),
  /** Dev-only ad layout wireframes; requires NODE_ENV=development. */
  NEXT_PUBLIC_SHOW_AD_WIREFRAMES: z.enum(["true", "false"]).default("false"),
  /** Optional Google Ads conversion ID. Empty or unset disables Google Tag. */
  NEXT_PUBLIC_GOOGLE_ADS_ID: z.string().optional().transform((value) => value?.trim() || undefined),
  /** Turnstile site key (public by design; only needed when Turnstile is enabled). */
  NEXT_PUBLIC_TURNSTILE_SITE_KEY: z.string().min(1).optional(),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;
export type PublicEnv = z.infer<typeof publicEnvSchema>;

export type RequiredServerSecretName =
  | "DATABASE_URL"
  | "VOTE_HASH_SALT"
  | "TURNSTILE_SECRET_KEY"
  | "ADMIN_API_TOKEN";

function formatIssues(error: z.ZodError): string {
  return error.issues
    .map((issue) => `${issue.path.join(".") || "(root)"}: ${issue.message}`)
    .join("; ");
}

let cachedServerEnv: ServerEnv | undefined;

export function getServerEnv(): ServerEnv {
  if (typeof window !== "undefined") {
    throw new Error("getServerEnv() must only be called on the server.");
  }
  if (cachedServerEnv === undefined) {
    const parsed = serverEnvSchema.safeParse(process.env);
    if (!parsed.success) {
      throw new Error(
        `Invalid server environment variables: ${formatIssues(parsed.error)}`,
      );
    }
    cachedServerEnv = parsed.data;
  }
  return cachedServerEnv;
}

/**
 * Public env is read field-by-field so Next.js build-time inlining works in
 * browser bundles (referencing `process.env` as a whole object would not be
 * inlined on the client).
 */
let cachedPublicEnv: PublicEnv | undefined;

export function getPublicEnv(): PublicEnv {
  if (cachedPublicEnv === undefined) {
    const parsed = publicEnvSchema.safeParse({
      NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
      NEXT_PUBLIC_ADS_ENABLED: process.env.NEXT_PUBLIC_ADS_ENABLED,
      NEXT_PUBLIC_SHOW_AD_WIREFRAMES: process.env.NEXT_PUBLIC_SHOW_AD_WIREFRAMES,
      NEXT_PUBLIC_GOOGLE_ADS_ID: process.env.NEXT_PUBLIC_GOOGLE_ADS_ID,
      NEXT_PUBLIC_TURNSTILE_SITE_KEY: process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY,
    });
    if (!parsed.success) {
      throw new Error(
        `Invalid public environment variables: ${formatIssues(parsed.error)}`,
      );
    }
    cachedPublicEnv = parsed.data;
  }
  return cachedPublicEnv;
}

export function getSiteUrl(): string {
  return getPublicEnv().NEXT_PUBLIC_SITE_URL;
}

/**
 * Strict access to a required server secret (used by Phase 4 API routes).
 * Error messages name the variable but never its value.
 */
export function requireServerSecret(name: RequiredServerSecretName): string {
  const value = getServerEnv()[name];
  if (!value) {
    throw new Error(
      `Missing required server secret: ${name}. Set it in the environment (see .env.example).`,
    );
  }
  return value;
}
