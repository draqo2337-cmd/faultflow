import { describe, expect, it } from "vitest";
import {
  assessWarrantyRights,
  generateWarrantyClaimEmail,
  type WarrantyFormInput,
} from "@/lib/tools/warranty-rights";

const TODAY = new Date("2026-12-05T12:00:00Z");

function baseInput(overrides: Partial<WarrantyFormInput> = {}): WarrantyFormInput {
  return {
    region: "EU",
    purchaseDate: "2025-01-15",
    warrantyEndDate: "",
    ukNation: "",
    country: "",
    brand: "Bosch",
    applianceType: "Dishwasher",
    issueSummary: "It no longer drains after the wash cycle.",
    paidWithCreditCard: false,
    ...overrides,
  };
}

describe("assessWarrantyRights", () => {
  it("checks EU active and elapsed minimum periods without claiming every fault is covered", () => {
    const active = assessWarrantyRights(baseInput({ purchaseDate: "2025-12-06" }), TODAY)!;
    const elapsed = assessWarrantyRights(baseInput({ purchaseDate: "2023-12-04" }), TODAY)!;

    expect(active.status).toBe("potentially-within-period");
    expect(active.summary).toContain("from receipt");
    expect(active.summary).toContain("seller is the first contact");
    expect(active.summary).toContain("product-specific");
    expect(elapsed.status).toBe("minimum-period-passed");
    expect(elapsed.summary).toContain("national rules");
  });

  it("checks UK periods by nation and avoids describing them as guaranteed warranty coverage", () => {
    const scotlandWithin = assessWarrantyRights(baseInput({ region: "UK", purchaseDate: "2022-12-06", ukNation: "Scotland" }), TODAY)!;
    const scotlandElapsed = assessWarrantyRights(baseInput({ region: "UK", purchaseDate: "2021-12-04", ukNation: "Scotland" }), TODAY)!;
    const englandWithin = assessWarrantyRights(baseInput({ region: "UK", purchaseDate: "2021-12-06", ukNation: "England, Wales & Northern Ireland" }), TODAY)!;
    const nationMissing = assessWarrantyRights(baseInput({ region: "UK", purchaseDate: "2024-01-01", ukNation: "" }), TODAY)!;

    expect(scotlandWithin.status).toBe("potentially-within-period");
    expect(scotlandWithin.summary).toContain("5 years");
    expect(scotlandWithin.summary).toContain("not a warranty length");
    expect(scotlandElapsed.status).toBe("minimum-period-passed");
    expect(englandWithin.status).toBe("potentially-within-period");
    expect(englandWithin.summary).toContain("6 years");
    expect(nationMissing.status).toBe("nation-dependent");
  });

  it("requires exact written warranty terms for US active/expired status", () => {
    const active = assessWarrantyRights(baseInput({ region: "US", purchaseDate: "2025-12-01", warrantyEndDate: "2026-12-05" }), TODAY)!;
    const expired = assessWarrantyRights(baseInput({ region: "US", purchaseDate: "2023-01-01", warrantyEndDate: "2025-01-01" }), TODAY)!;
    const unknown = assessWarrantyRights(baseInput({ region: "US", purchaseDate: "2026-01-01", warrantyEndDate: "" }), TODAY)!;

    expect(active.status).toBe("warranty-date-active");
    expect(expired.status).toBe("warranty-date-passed");
    expect(unknown.status).toBe("needs-written-terms");
    expect(unknown.summary).toContain("set a universal one-year term");
  });

  it("uses only the provided commercial warranty date for Asia/Other and stays jurisdiction-neutral", () => {
    const active = assessWarrantyRights(baseInput({ region: "Asia/Other", country: "Japan", warrantyEndDate: "2027-01-01" }), TODAY)!;
    const expired = assessWarrantyRights(baseInput({ region: "Asia/Other", country: "Japan", purchaseDate: "2023-01-01", warrantyEndDate: "2025-01-01" }), TODAY)!;
    const unknown = assessWarrantyRights(baseInput({ region: "Asia/Other", country: "", warrantyEndDate: "" }), TODAY)!;

    expect(active.status).toBe("warranty-date-active");
    expect(expired.status).toBe("warranty-date-passed");
    expect(active.summary).toContain("not determined by this estimate");
    expect(unknown.status).toBe("needs-written-terms");
    expect(unknown.summary).toContain("no single region-wide");
  });

  it("rejects future, malformed, and impossible dates", () => {
    expect(assessWarrantyRights(baseInput({ purchaseDate: "2027-01-01" }), TODAY)?.status).toBe("invalid-date");
    expect(assessWarrantyRights(baseInput({ purchaseDate: "2026-02-30" }), TODAY)?.status).toBe("invalid-date");
    expect(assessWarrantyRights(baseInput({ warrantyEndDate: "2025-01-01" }), TODAY)?.status).toBe("invalid-date");
  });
});

describe("generateWarrantyClaimEmail", () => {
  it("creates a polite, specific email and includes the relevant caveats", () => {
    const email = generateWarrantyClaimEmail(baseInput({ region: "EU", paidWithCreditCard: true }));

    expect(email).toContain("Subject: Warranty and repair request — Bosch Dishwasher");
    expect(email).toContain("purchased on 2025-01-15");
    expect(email).toContain("It no longer drains after the wash cycle.");
    expect(email).toContain("will also contact the seller");
    expect(email).toContain("card issuer’s current benefits");
    expect(email).toContain("Model and serial number: [add details]");
  });

  it("does not include credit-card language unless the toggle is selected", () => {
    expect(generateWarrantyClaimEmail(baseInput({ paidWithCreditCard: false }))).not.toContain("card issuer");
  });
});
