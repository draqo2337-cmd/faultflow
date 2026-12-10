import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, beforeEach, vi } from "vitest";
import { assertDisposableTestDatabase, DISPOSABLE_TEST_DATABASE_URL } from "./test-database";

// These values are test-only. global-setup.ts applies the same SQLite URL to
// the real migrations before test modules import the Prisma singleton.
assertDisposableTestDatabase(DISPOSABLE_TEST_DATABASE_URL);
Object.assign(process.env, {
  NODE_ENV: "test",
  DATABASE_URL: DISPOSABLE_TEST_DATABASE_URL,
  VOTE_HASH_SALT: "faultflow-test-only-salt-32-characters",
  NEXT_PUBLIC_GOOGLE_ADS_ID: "AW-TEST000000",
});
delete process.env.TURNSTILE_SECRET_KEY;

const EMPTY_STATS = {
  treeId: "bosch-washer-e18",
  nodeId: "r-filter-cleaned",
  totalReports: 0,
  minReportsRequired: 15,
  hasSufficientData: false,
  fixRatePercent: null,
  confidenceLevel: "insufficient_data",
  needsEditorialReview: false,
};

beforeEach(() => {
  // Some suites run in the node environment (route handlers, security libs).
  if (typeof window !== "undefined") {
    // jsdom does not implement matchMedia consistently; theme components need it.
    if (typeof window.matchMedia !== "function") {
      vi.stubGlobal("matchMedia", (query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
        dispatchEvent: vi.fn(),
      }));
    }
    window.localStorage.clear();
  }

  // Component tests should not depend on a running Next server. API tests
  // replace this stub when testing an outbound Turnstile request.
  vi.stubGlobal("fetch", vi.fn(async (input: RequestInfo | URL) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    if (url.startsWith("/api/votes")) {
      return new Response(JSON.stringify(EMPTY_STATS), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    }
    throw new Error(`Unexpected test fetch: ${url}`);
  }));
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
