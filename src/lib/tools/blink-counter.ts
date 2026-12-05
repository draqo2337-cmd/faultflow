export const BLINK_PAUSE_THRESHOLD_MS = 2_500;

export interface BlinkSession {
  count: number;
  lastTapAt: number | null;
  completedCount: number | null;
}

export function createBlinkSession(): BlinkSession {
  return { count: 0, lastTapAt: null, completedCount: null };
}

/** Count a tap; a gap strictly longer than 2.5 seconds closes the prior cycle. */
export function recordBlink(session: BlinkSession, now: number): BlinkSession {
  const endedPreviousCycle =
    session.count > 0 &&
    session.lastTapAt !== null &&
    now - session.lastTapAt > BLINK_PAUSE_THRESHOLD_MS;

  return {
    count: endedPreviousCycle ? 1 : session.count + 1,
    lastTapAt: now,
    completedCount: endedPreviousCycle ? session.count : session.completedCount,
  };
}

/** Complete the currently active cycle after its quiet-period timer expires. */
export function finishBlinkCycle(session: BlinkSession): BlinkSession {
  if (session.count === 0) return session;
  return {
    count: 0,
    lastTapAt: null,
    completedCount: session.count,
  };
}
