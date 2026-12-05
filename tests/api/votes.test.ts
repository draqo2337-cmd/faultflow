// @vitest-environment node
// Route handlers are server code: run in Node so getServerEnv()'s browser
// guard does not fire, and so Prisma talks to SQLite without a DOM shim.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db";
import { voteRateLimiter } from "@/lib/security/rate-limit";
import { GET, POST } from "@/app/api/votes/route";
import { whirlpoolDishwasherNotDraining } from "@/data/trees/whirlpool-dishwasher-not-draining";

const TREE_ID = "bosch-washer-e18";
const NODE_ID = "r-filter-cleaned";
const OTHER_NODE_ID = "r-hose-kink-cleared";

function voteRequest(body: unknown, headers: Record<string, string> = {}): Request {
  return new Request("http://localhost:3000/api/votes", {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
}

function statsRequest(treeId: string, nodeId: string): Request {
  return new Request(`http://localhost:3000/api/votes?treeId=${treeId}&nodeId=${nodeId}`);
}

function voterCookie(value: string): Record<string, string> {
  return { cookie: `faultflow_voter=${value}` };
}

/**
 * Each call gets a distinct client IP because the API rate-limits by network
 * fingerprint before consulting the voter cookie. Bulk-report tests must
 * simulate separate clients, exactly like real distinct visitors would.
 */
let simulatedClientCounter = 0;

function uniqueClientHeaders(token: string): Record<string, string> {
  simulatedClientCounter += 1;
  return {
    ...voterCookie(token),
    "x-forwarded-for": `192.0.2.${Math.floor(simulatedClientCounter / 250) + 1}:${simulatedClientCounter}`,
  };
}

async function resetTables(): Promise<void> {
  await db.voteRecord.deleteMany();
  await db.resolutionAggregate.deleteMany();
  voteRateLimiter.clear();
}

beforeEach(async () => {
  await resetTables();
});

afterEach(async () => {
  vi.restoreAllMocks();
  await resetTables();
});

describe("GET /api/votes", () => {
  it("returns hidden statistics for a fresh resolution node", async () => {
    const response = await GET(statsRequest(TREE_ID, NODE_ID));
    expect(response.status).toBe(200);
    const data = await response.json();
    expect(data).toMatchObject({
      treeId: TREE_ID,
      nodeId: NODE_ID,
      totalReports: 0,
      minReportsRequired: 15,
      hasSufficientData: false,
      fixRatePercent: null,
      confidenceLevel: "insufficient_data",
      needsEditorialReview: false,
    });
  });

  it("rejects invalid queries and unknown trees or nodes", async () => {
    expect((await GET(statsRequest("bad id!", NODE_ID))).status).toBe(400);
    expect((await GET(statsRequest("unknown-tree", NODE_ID))).status).toBe(404);
    expect((await GET(statsRequest(TREE_ID, "sg-power-water"))).status).toBe(400);
  });

  it("returns a sanitized no-store failure when the statistics database is unavailable", async () => {
    vi.spyOn(db.resolutionAggregate, "findUnique").mockRejectedValueOnce(
      new Error("private sqlite path must not escape"),
    );
    const response = await GET(statsRequest(TREE_ID, NODE_ID));
    expect(response.status).toBe(500);
    expect(response.headers.get("cache-control")).toBe("no-store");
    const body = await response.json();
    expect(body).toEqual({ code: "INTERNAL_ERROR", error: "Vote statistics are temporarily unavailable." });
    expect(JSON.stringify(body)).not.toContain("private sqlite path");
  });
});

describe("POST /api/votes validation", () => {
  it("accepts a minimal vote and returns fresh hidden statistics", async () => {
    const response = await POST(voteRequest({ treeId: TREE_ID, nodeId: NODE_ID, fixed: true }));
    expect(response.status).toBe(201);
    const data = await response.json();
    expect(data.hasSufficientData).toBe(false);
    expect(data.fixRatePercent).toBeNull();
    expect((await POST(voteRequest({ treeId: TREE_ID, nodeId: NODE_ID, fixed: true }))).headers.get("set-cookie")).toBeTruthy();
  });

  it("rejects malformed JSON and payloads", async () => {
    const malformed = new Request("http://localhost:3000/api/votes", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "{not json",
    });
    expect((await POST(malformed)).status).toBe(400);
    expect((await POST(voteRequest({ treeId: TREE_ID, nodeId: NODE_ID, fixed: "yes" }))).status).toBe(400);
    expect((await POST(voteRequest({ treeId: TREE_ID, nodeId: NODE_ID, fixed: true, extra: 1 }))).status).toBe(400);
    expect((await POST(voteRequest({ treeId: TREE_ID, nodeId: NODE_ID, fixed: true, actualCost: 100 }))).status).toBe(400);
    expect((await POST(voteRequest({ treeId: TREE_ID, nodeId: NODE_ID, fixed: true, actualCost: -5, currency: "USD" }))).status).toBe(400);
    expect((await POST(voteRequest({ treeId: "unknown-tree", nodeId: NODE_ID, fixed: true }))).status).toBe(404);
    expect((await POST(voteRequest({ treeId: TREE_ID, nodeId: "sg-power-water", fixed: true }))).status).toBe(400);
  });

  it("silently rejects honeypot submissions without recording a vote", async () => {
    const response = await POST(voteRequest({ treeId: TREE_ID, nodeId: NODE_ID, fixed: true, honeypot: "spam" }));
    expect(response.status).toBe(400);
    expect((await response.json()).code).toBe("BOT_REJECTED");
    expect(await db.voteRecord.count()).toBe(0);
  });
});

describe("POST /api/votes persistence and dedupe", () => {
  it("persists votes with cost data in a transaction", async () => {
    const first = await POST(voteRequest({ treeId: TREE_ID, nodeId: NODE_ID, fixed: true, actualCost: 12.5, currency: "USD" }, voterCookie("voter-000000000001")));
    expect(first.status).toBe(201);
    await POST(voteRequest({ treeId: TREE_ID, nodeId: NODE_ID, fixed: false, actualCost: 20, currency: "GBP" }, voterCookie("voter-000000000002")));

    const record = await db.resolutionAggregate.findUnique({ where: { treeId_nodeId: { treeId: TREE_ID, nodeId: NODE_ID } } });
    expect(record).toMatchObject({
      totalReports: 2,
      fixedCount: 1,
      notFixedCount: 1,
      costReportCount: 2,
      costSumMinorUsd: 1250,
      costSumMinorGbp: 2000,
      needsEditorialReview: false,
    });
  });

  it("rejects a duplicate vote from the same voter cookie", async () => {
    const headers = voterCookie("voter-duplicate00001");
    expect((await POST(voteRequest({ treeId: TREE_ID, nodeId: NODE_ID, fixed: true }, headers))).status).toBe(201);
    const duplicate = await POST(voteRequest({ treeId: TREE_ID, nodeId: NODE_ID, fixed: false }, headers));
    expect(duplicate.status).toBe(409);
    expect((await duplicate.json()).code).toBe("DUPLICATE_VOTE");
    const record = await db.resolutionAggregate.findUnique({ where: { treeId_nodeId: { treeId: TREE_ID, nodeId: NODE_ID } } });
    expect(record?.totalReports).toBe(1);
  });

  it("allows the same voter to report different resolution nodes", async () => {
    const headers = voterCookie("voter-multi-node000001");
    expect((await POST(voteRequest({ treeId: TREE_ID, nodeId: NODE_ID, fixed: true }, headers))).status).toBe(201);
    expect((await POST(voteRequest({ treeId: TREE_ID, nodeId: OTHER_NODE_ID, fixed: false }, headers))).status).toBe(201);
  });

  it("unlocks percentages after 15 reports and flags review above 50 percent failure", async () => {
    for (let index = 0; index < 8; index += 1) {
      await POST(voteRequest({ treeId: TREE_ID, nodeId: NODE_ID, fixed: false }, uniqueClientHeaders(`voter-fail-index-${String(index).padStart(2, "0")}`)));
    }
    for (let index = 0; index < 7; index += 1) {
      await POST(voteRequest({ treeId: TREE_ID, nodeId: NODE_ID, fixed: true }, uniqueClientHeaders(`voter-pass-index-${String(index).padStart(2, "0")}`)));
    }
    const stats = await GET(statsRequest(TREE_ID, NODE_ID));
    const data = await stats.json();
    expect(data.totalReports).toBe(15);
    expect(data.fixRatePercent).toBe(47);
    expect(data.confidenceLevel).toBe("low");
    expect(data.hasSufficientData).toBe(true);
    expect(data.needsEditorialReview).toBe(true);

    const record = await db.resolutionAggregate.findUnique({ where: { treeId_nodeId: { treeId: TREE_ID, nodeId: NODE_ID } } });
    expect(record?.needsEditorialReview).toBe(true);
  });

  it("does not flag review below the sample threshold", async () => {
    for (let index = 0; index < 14; index += 1) {
      await POST(voteRequest({ treeId: TREE_ID, nodeId: NODE_ID, fixed: false }, uniqueClientHeaders(`voter-onlyfail-index-${String(index).padStart(2, "0")}`)));
    }
    const stats = await GET(statsRequest(TREE_ID, NODE_ID));
    const data = await stats.json();
    expect(data.totalReports).toBe(14);
    expect(data.fixRatePercent).toBeNull();
    expect(data.needsEditorialReview).toBe(false);
  });

  it("rate-limits excessive submissions from one client", async () => {
    let last: Response | undefined;
    for (let index = 0; index < 12; index += 1) {
      last = await POST(voteRequest({ treeId: TREE_ID, nodeId: NODE_ID, fixed: true }, voterCookie(`voter-burst-index-${String(index).padStart(2, "0")}`)));
    }
    expect(last?.status).toBe(429);
    expect(last?.headers.get("retry-after")).toBeTruthy();
  });

  it("rejects cross-origin mutations", async () => {
    const response = await POST(voteRequest({ treeId: TREE_ID, nodeId: NODE_ID, fixed: true }, { origin: "https://evil.example" }));
    expect(response.status).toBe(403);
    expect((await response.json()).code).toBe("ORIGIN_REJECTED");
  });

  it("never leaks internal error details in responses", async () => {
    const response = await GET(new Request("http://localhost:3000/api/votes?treeId=" + encodeURIComponent("x".repeat(200)) + "&nodeId=" + NODE_ID));
    const data = await response.json();
    expect([400, 500]).toContain(response.status);
    expect(JSON.stringify(data)).not.toMatch(/prisma|stack|at\s+\w+\s+\(/i);
  });

  it("stores votes for every registered tree", async () => {
    const treeId = whirlpoolDishwasherNotDraining.id;
    const nodeId = "r-drain-path-cleared";
    const response = await POST(voteRequest({ treeId, nodeId, fixed: true }, voterCookie("voter-whirlpool000001")));
    expect(response.status).toBe(201);
    expect(await db.voteRecord.count({ where: { treeId } })).toBe(1);
  });
});
