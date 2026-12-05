import { describe, expect, it } from "vitest";
import { blinkCodeEntries, findBlinkCode } from "@/data/blink-codes";
import { errorCodes, getEntryPath } from "@/data/error-codes";
import {
  BLINK_PAUSE_THRESHOLD_MS,
  createBlinkSession,
  finishBlinkCycle,
  recordBlink,
} from "@/lib/tools/blink-counter";

describe("blink counter session helpers", () => {
  it("counts rapid taps as one cycle", () => {
    let session = createBlinkSession();
    session = recordBlink(session, 0);
    session = recordBlink(session, 500);
    session = recordBlink(session, 1_200);

    expect(session).toEqual({ count: 3, lastTapAt: 1_200, completedCount: null });
  });

  it("keeps a gap of exactly 2.5 seconds in the same cycle", () => {
    let session = recordBlink(createBlinkSession(), 1_000);
    session = recordBlink(session, 1_000 + BLINK_PAUSE_THRESHOLD_MS);

    expect(session.count).toBe(2);
    expect(session.completedCount).toBeNull();
  });

  it("ends a cycle only when the gap is longer than 2.5 seconds", () => {
    let session = recordBlink(createBlinkSession(), 1_000);
    session = recordBlink(session, 1_400);
    session = recordBlink(session, 1_800);
    session = recordBlink(session, 1_800 + BLINK_PAUSE_THRESHOLD_MS + 1);

    expect(session).toEqual({ count: 1, lastTapAt: 4_301, completedCount: 3 });
  });

  it("finishes an active cycle and leaves an idle session unchanged", () => {
    const active = recordBlink(recordBlink(createBlinkSession(), 10), 100);
    expect(finishBlinkCycle(active)).toEqual({ count: 0, lastTapAt: null, completedCount: 2 });
    expect(finishBlinkCycle(createBlinkSession())).toEqual(createBlinkSession());
  });
});

describe("verified blink-code dataset", () => {
  it("contains no duplicate brand, appliance, indicator, and blink-count keys", () => {
    const keys = blinkCodeEntries.map((entry) => `${entry.brand}/${entry.appliance}/${entry.indicator}/${entry.blinkCount}`);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it("keeps each source and FaultFlow destination valid", () => {
    for (const entry of blinkCodeEntries) {
      expect(entry.blinkCount).toBeGreaterThan(0);
      expect(entry.source.url).toMatch(/^https:\/\//);
      expect(entry.faultflowHref).toMatch(/^\/(error-codes|diagnose)\//);
      expect(errorCodes.some((code) => getEntryPath(code) === entry.faultflowHref)).toBe(true);
      expect(findBlinkCode(entry.brand, entry.appliance, entry.blinkCount, entry.indicator)).toBe(entry);
    }
  });

  it("does not invent a match for a zero-blink reading", () => {
    expect(findBlinkCode("whirlpool", "washing-machine", 0)).toBeUndefined();
  });
});
