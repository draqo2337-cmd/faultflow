// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/contact/route";
import { db } from "@/lib/db";
import { contactRateLimiter } from "@/lib/security/rate-limit";

const validPayload = {
  category: "content_issue",
  name: "  Appliance Owner  ",
  email: " owner@example.com ",
  applianceBrand: "Bosch",
  modelOrCode: "E18",
  pageUrl: "/error-codes/bosch/e18",
  message: "The source link for this model appears to point to a different manual.",
  website: "",
};

function request(body: unknown, headers: Record<string, string> = {}): Request {
  return new Request("http://localhost:3000/api/contact", {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
}

async function resetSubmissions(): Promise<void> {
  await db.contactSubmission.deleteMany();
  contactRateLimiter.clear();
}

beforeEach(resetSubmissions);
afterEach(async () => {
  vi.restoreAllMocks();
  await resetSubmissions();
});

describe("POST /api/contact", () => {
  it("validates, normalizes, and persists a content issue without storing network identifiers", async () => {
    const response = await POST(request(validPayload, { "x-forwarded-for": "192.0.2.11", "user-agent": "contact-test" }));
    expect(response.status).toBe(201);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.json()).toEqual({ success: true });

    const record = await db.contactSubmission.findFirst();
    expect(record).toMatchObject({
      category: "content_issue",
      name: "Appliance Owner",
      email: "owner@example.com",
      applianceBrand: "Bosch",
      modelOrCode: "E18",
      pageUrl: "/error-codes/bosch/e18",
      message: "The source link for this model appears to point to a different manual.",
    });
    expect(record).not.toHaveProperty("ipAddress");
    expect(record).not.toHaveProperty("networkKey");
  });

  it("rejects invalid JSON, malformed fields, and cross-origin requests", async () => {
    const malformed = new Request("http://localhost:3000/api/contact", { method: "POST", body: "{bad" });
    expect((await POST(malformed)).status).toBe(400);
    expect((await POST(request({ ...validPayload, category: "not-a-category" }))).status).toBe(400);
    expect((await POST(request({ ...validPayload, email: "not-an-email" }))).status).toBe(400);
    expect((await POST(request({ ...validPayload, message: "too short" }))).status).toBe(400);
    expect((await POST(request({ ...validPayload, unexpected: true }))).status).toBe(400);
    expect((await POST(request(validPayload, { origin: "https://attacker.example" }))).status).toBe(403);
    expect(await db.contactSubmission.count()).toBe(0);
  });

  it("rejects a filled honeypot without saving the message", async () => {
    const response = await POST(request({ ...validPayload, website: "spam.example" }));
    expect(response.status).toBe(400);
    expect((await response.json()).code).toBe("BOT_REJECTED");
    expect(await db.contactSubmission.count()).toBe(0);
  });

  it("allows five messages per hour per network key and then returns Retry-After", async () => {
    const headers = { "x-forwarded-for": "192.0.2.77", "user-agent": "contact-rate-test" };
    for (let index = 0; index < 5; index += 1) {
      expect((await POST(request(validPayload, headers))).status).toBe(201);
    }
    const limited = await POST(request(validPayload, headers));
    expect(limited.status).toBe(429);
    expect(limited.headers.get("retry-after")).toBeTruthy();
    expect(await db.contactSubmission.count()).toBe(5);
  });

  it("returns a sanitized no-store failure when submission persistence is unavailable", async () => {
    vi.spyOn(db.contactSubmission, "create").mockRejectedValueOnce(
      new Error("private database path must not escape"),
    );
    const response = await POST(request(validPayload));
    expect(response.status).toBe(500);
    expect(response.headers.get("cache-control")).toBe("no-store");
    const body = await response.json();
    expect(body).toEqual({ code: "INTERNAL_ERROR", error: "Your message could not be saved. Please try again later." });
    expect(JSON.stringify(body)).not.toContain("private database path");
  });
});
