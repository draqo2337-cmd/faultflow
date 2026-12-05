/** Shared site identity used by metadata, JSON-LD, the footer, and tests. */
export const SITE_NAME = "FaultFlow";
export const SITE_TAGLINE = "Diagnose the fault. Decide with confidence.";
export const SITE_DESCRIPTION =
  "Source-cited appliance error codes and safety-gated interactive diagnostics across eight home-appliance categories, with an honest repair-or-replace calculator.";

/** Keep in sync with package.json — tests/unit/version.test.ts enforces it. */
export const SITE_VERSION = "0.3.0";

/** Public source repository, used for corrections and content feedback. */
export const REPOSITORY_URL = "https://github.com/draqo2337-cmd/faultflow";
export const REPORT_ISSUE_URL = `${REPOSITORY_URL}/issues/new`;
export const VERIFICATION_TODO_URL = `${REPOSITORY_URL}/blob/master/VERIFICATION_TODO.md`;
