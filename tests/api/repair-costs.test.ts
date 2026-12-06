// @vitest-environment node
// Route handlers are server code: run in Node so Prisma talks to the dedicated test SQLite database.
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET, POST } from "@/app/api/repair-costs/route";
import { db } from "@/lib/db";
import { repairCostRateLimiter } from "@/lib/security/rate-limit";

const VALID_REPORT = {
  appliance: "washing-machine",
  brand: "bosch",
  faultCategory: "drain-pump",
  errorCode: "E18",
  city: "North Bay",
  country: "US",
  currency: "USD",
  amount: 123.45,
  diyOrPro: "PRO",
} as const;

let clientNumber = 0;

function nextClientHeaders(cookie?: string, extra: Record<string, string> = {}): Record<string, string> {
  clientNumber += 1;
  return {
    "x-forwarded-for": `198.51.100.${clientNumber}`,
    ...(cookie ? { cookie: `faultflow_voter=${cookie}` } : {}),
    ...extra,
  };
}

function postRequest(
  body: unknown = VALID_REPORT,
  headers: Record<string, string> = nextClientHeaders(),
): Request {
  return new Request("http://localhost:3000/api/repair-costs", {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
}

function queryUrl(params: Record<string, string> = {}): string {
  const query = new URLSearchParams({
    appliance: "washing-machine",
    faultCategory: "drain-pump",
    country: "US",
    currency: "USD",
    ...params,
  });
  return `http://localhost:3000/api/repair-costs?${query}`;
}

async function postReport(overrides: Record<string, unknown> = {}, cookie?: string): Promise<Response> {
  return POST(postRequest({ ...VALID_REPORT, ...overrides }, nextClientHeaders(cookie)));
}

async function clearReports(): Promise<void> {
  await db.repairCostReport.deleteMany();
  repairCostRateLimiter.clear();
  clientNumber = 0;
}

beforeEach(async () => {
  await clearReports();
});

afterEach(async () => {
  vi.restoreAllMocks();
  await clearReports();
});

describe("POST /api/repair-costs", () => {
  it("persists an integer minor-unit amount and exposes no identifying database fields", async () => {
    const response = await postReport();
    expect(response.status).toBe(201);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(response.headers.get("set-cookie")).toMatch(/faultflow_voter=.*HttpOnly/i);
    expect(response.headers.get("set-cookie")).toMatch(/SameSite=lax/i);
    const responseBody = await response.json();
    expect(responseBody).toEqual({ success: true });

    const record = await db.repairCostReport.findFirst();
    expect(record?.amountMinor).toBe(12345);
    expect(Number.isInteger(record?.amountMinor)).toBe(true);
    expect(record).toMatchObject({
      appliance: "washing-machine",
      brand: "bosch",
      faultCategory: "drain-pump",
      city: "north bay",
      country: "US",
      currency: "USD",
      diyOrPro: "PRO",
    });
    expect(Object.keys(record ?? {}).sort()).toEqual([
      "amountMinor", "appliance", "brand", "city", "country", "createdAt", "currency", "diyOrPro",
      "errorCode", "faultCategory", "id", "voterHash",
    ].sort());
    expect(JSON.stringify(responseBody)).not.toMatch(/voterHash|id/i);
  });

  it("returns 409 for a repeated cookie and allows different fault and city scopes", async () => {
    const cookie = "repair-cost-repeat-cookie-001";
    expect((await postReport({}, cookie)).status).toBe(201);
    const duplicate = await postReport({ amount: 11 }, cookie);
    expect(duplicate.status).toBe(409);
    const duplicateBody = await duplicate.json();
    expect(duplicateBody.code).toBe("DUPLICATE_REPORT");
    expect(JSON.stringify(duplicateBody)).not.toMatch(/voterHash|[a-f0-9]{64}/i);
    expect((await postReport({ faultCategory: "door-lock" }, cookie)).status).toBe(201);
    expect((await postReport({ city: "South Bay" }, cookie)).status).toBe(201);
    expect(await db.repairCostReport.count()).toBe(3);
  });

  it("normalizes case and whitespace in city names before scoped deduplication", async () => {
    const cookie = "repair-city-normalization-0001";
    expect((await postReport({ city: "  New   YORK " }, cookie)).status).toBe(201);
    const duplicate = await postReport({ city: "new york" }, cookie);
    expect(duplicate.status).toBe(409);
    expect((await db.repairCostReport.findFirst())?.city).toBe("new york");
  });

  it("rejects malformed JSON, unknown fields, invalid catalog values, amount bounds, and address-like cities", async () => {
    const malformed = new Request("http://localhost:3000/api/repair-costs", {
      method: "POST", headers: { "content-type": "application/json" }, body: "{not json",
    });
    expect((await POST(malformed)).status).toBe(400);
    expect((await postReport({ extra: "no" })).status).toBe(400);
    expect((await postReport({ brand: "not-a-brand" })).status).toBe(400);
    expect((await postReport({ faultCategory: "not-a-fault" })).status).toBe(400);
    expect((await postReport({ country: "CA", currency: "USD" })).status).toBe(400);
    expect((await postReport({ country: "GB", currency: "USD" })).status).toBe(400);
    expect((await postReport({ amount: 0 })).status).toBe(400);
    expect((await postReport({ amount: 100000.01 })).status).toBe(400);
    expect((await postReport({ amount: 1.001 })).status).toBe(400);
    expect((await postReport({ amount: 100000 })).status).toBe(201);
    expect((await postReport({ city: "12 Oak Street" })).status).toBe(400);
    expect((await postReport({ city: "name@example.com" })).status).toBe(400);
    expect((await postReport({ city: "555-123-4567" })).status).toBe(400);
    expect((await postReport({ city: "123 Main St" })).status).toBe(400);
    expect((await postReport({ diyOrPro: "contractor" })).status).toBe(400);
  });

  it("rejects cross-origin and oversized submissions", async () => {
    const wrongOrigin = await POST(postRequest(VALID_REPORT, nextClientHeaders(undefined, { origin: "https://evil.example" })));
    expect(wrongOrigin.status).toBe(403);
    expect((await wrongOrigin.json()).code).toBe("ORIGIN_REJECTED");

    const largeBody = new Request("http://localhost:3000/api/repair-costs", {
      method: "POST",
      headers: { "content-type": "application/json", "content-length": "5000" },
      body: " ".repeat(5000),
    });
    const tooLarge = await POST(largeBody);
    expect(tooLarge.status).toBe(413);
    expect(tooLarge.headers.get("cache-control")).toBe("no-store");
  });

  it("rate-limits repeated submissions from one network identity", async () => {
    const headers = { "x-forwarded-for": "203.0.113.90" };
    let last: Response | undefined;
    for (let index = 0; index < 11; index += 1) {
      last = await POST(postRequest({ ...VALID_REPORT, city: `City ${String.fromCharCode(65 + (index % 26))}` }, {
        ...headers,
        cookie: `faultflow_voter=rate-limit-${String(index).padStart(16, "0")}`,
      }));
    }
    expect(last?.status).toBe(429);
    expect(last?.headers.get("retry-after")).toBeTruthy();
    expect(last?.headers.get("cache-control")).toBe("no-store");
  });

  it("sanitizes database failures and does not reveal internal details", async () => {
    vi.spyOn(db.repairCostReport, "create").mockRejectedValueOnce(new Error("private sqlite path must not escape"));
    const response = await postReport();
    expect(response.status).toBe(500);
    expect(response.headers.get("cache-control")).toBe("no-store");
    const body = await response.json();
    expect(body).toEqual({ code: "INTERNAL_ERROR", error: "The report could not be saved. Please try again later." });
    expect(JSON.stringify(body)).not.toContain("private sqlite path");
  });
});

describe("GET /api/repair-costs", () => {
  it("returns an empty no-store aggregate with a null median and early-data flag", async () => {
    const response = await GET(new Request(queryUrl()));
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.json()).toEqual({
      appliance: "washing-machine", faultCategory: "drain-pump", country: "US", city: null,
      currency: "USD", count: 0, median: null, min: null, max: null, earlyData: true,
    });
  });

  it("isolates country, currency, city, brand, and error-code filters", async () => {
    await postReport({ amount: 10, city: "North Bay", brand: "bosch", errorCode: "E18" }, "scope-user-one-00001");
    await postReport({ amount: 20, city: "North Bay", brand: "lg", errorCode: "E18" }, "scope-user-two-00001");
    await postReport({ amount: 30, city: "South Bay", brand: "bosch", errorCode: "E18" }, "scope-user-three001");
    await postReport({ amount: 40, country: "GB", currency: "GBP", city: "North Bay", brand: "bosch", errorCode: "E18" }, "scope-user-four0001");

    const city = await (await GET(new Request(queryUrl({ city: " NORTH   BAY " })))).json();
    expect(city).toMatchObject({ count: 2, min: null, median: null, max: null, earlyData: true, currency: "USD", city: "north bay" });
    const brand = await (await GET(new Request(queryUrl({ city: "north bay", brand: "bosch" })))).json();
    expect(brand).toMatchObject({ count: 1, min: null, median: null, max: null, earlyData: true });
    const errorCode = await (await GET(new Request(queryUrl({ errorCode: "E99" })))).json();
    expect(errorCode).toMatchObject({ count: 0, median: null });
    const gb = await (await GET(new Request(queryUrl({ country: "GB", currency: "GBP" })))).json();
    expect(gb).toMatchObject({ count: 1, median: null, min: null, max: null, earlyData: true, currency: "GBP", country: "GB" });
  });

  it("withholds price statistics below five reports, then calculates odd and even medians", async () => {
    for (const [index, amount] of [10, 20, 30, 40].entries()) {
      await postReport({ amount }, `median-voter-${String(index).padStart(12, "0")}`);
    }
    const even = await (await GET(new Request(queryUrl()))).json();
    expect(even).toMatchObject({ count: 4, median: null, min: null, max: null, earlyData: true });

    await postReport({ amount: 50 }, "median-voter-fifth00001");
    const odd = await (await GET(new Request(queryUrl()))).json();
    expect(odd).toMatchObject({ count: 5, median: 30, min: 10, max: 50, earlyData: false });
    expect(odd).not.toHaveProperty("id");
    expect(odd).not.toHaveProperty("voterHash");

    await postReport({ amount: 60 }, "median-voter-sixth0001");
    const evenWithStatistics = await (await GET(new Request(queryUrl()))).json();
    expect(evenWithStatistics).toMatchObject({ count: 6, median: 35, min: 10, max: 60, earlyData: false });
  });

  it("rejects unknown, repeated, invalid, and mismatched query parameters", async () => {
    expect((await GET(new Request(`${queryUrl()}&unknown=x`))).status).toBe(400);
    expect((await GET(new Request(`${queryUrl()}&city=Alpha&city=Beta`))).status).toBe(400);
    expect((await GET(new Request(queryUrl({ brand: "invalid" })))).status).toBe(400);
    expect((await GET(new Request(queryUrl({ faultCategory: "invalid" })))).status).toBe(400);
    expect((await GET(new Request(queryUrl({ diyOrPro: "DIY" })))).status).toBe(400);
    expect((await GET(new Request(queryUrl({ country: "GB", currency: "USD" })))).status).toBe(400);
  });

  it("sanitizes aggregate database failures", async () => {
    vi.spyOn(db.repairCostReport, "aggregate").mockRejectedValueOnce(new Error("private sqlite path must not escape"));
    const response = await GET(new Request(queryUrl()));
    expect(response.status).toBe(500);
    expect(response.headers.get("cache-control")).toBe("no-store");
    const body = await response.json();
    expect(body).toEqual({ code: "INTERNAL_ERROR", error: "Repair-cost statistics are temporarily unavailable." });
    expect(JSON.stringify(body)).not.toContain("private sqlite path");
  });
});

describe("Repair-cost migrations", () => {
  it("deploys every existing migration and the new report migration on a disposable SQLite file", () => {
    const directory = mkdtempSync(join(tmpdir(), "faultflow-repair-migration-"));
    try {
      const env = {
        ...process.env,
        DATABASE_URL: `file:${join(directory, "migration-test.db")}`,
        PRISMA_HIDE_UPDATE_MESSAGE: "1",
      };
      const output = execFileSync(process.execPath, [
        resolve(process.cwd(), "node_modules/prisma/build/index.js"), "migrate", "deploy",
      ], { cwd: process.cwd(), env, encoding: "utf8" });
      expect(output).toContain("20261203175439_init");
      expect(output).toContain("20261205083200_contact_submission");
      expect(output).toContain("20261206042000_repair_cost_report");
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });
});
