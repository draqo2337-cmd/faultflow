import { describe, expect, it } from "vitest";
import {
  CAMERA_BLINK_PAUSE_THRESHOLD_MS,
  CAMERA_SAMPLE_INTERVAL_MS,
  CAMERA_WAVEFORM_SAMPLE_LIMIT,
  createCameraBlinkState,
  finishCameraBlinkCycle,
  sampleCameraLuminance,
} from "@/lib/tools/camera-blink-detector";

function feed(
  state: ReturnType<typeof createCameraBlinkState>,
  values: number[],
  startAt = 0,
): ReturnType<typeof createCameraBlinkState> {
  return values.reduce(
    (current, value, index) =>
      sampleCameraLuminance(current, value, startAt + index * CAMERA_SAMPLE_INTERVAL_MS),
    state,
  );
}

function flash(
  state: ReturnType<typeof createCameraBlinkState>,
  startAt: number,
): ReturnType<typeof createCameraBlinkState> {
  let result = sampleCameraLuminance(state, 80, startAt);
  result = sampleCameraLuminance(result, 180, startAt + CAMERA_SAMPLE_INTERVAL_MS);
  result = sampleCameraLuminance(result, 180, startAt + CAMERA_SAMPLE_INTERVAL_MS * 2);
  result = sampleCameraLuminance(result, 180, startAt + CAMERA_SAMPLE_INTERVAL_MS * 3);
  result = sampleCameraLuminance(result, 80, startAt + CAMERA_SAMPLE_INTERVAL_MS * 4);
  result = sampleCameraLuminance(result, 80, startAt + CAMERA_SAMPLE_INTERVAL_MS * 5);
  result = sampleCameraLuminance(result, 80, startAt + CAMERA_SAMPLE_INTERVAL_MS * 6);
  return result;
}

describe("camera blink detector", () => {
  it("initializes idle and uses the first sample as the ambient baseline", () => {
    expect(CAMERA_SAMPLE_INTERVAL_MS).toBeGreaterThanOrEqual(33);
    expect(CAMERA_SAMPLE_INTERVAL_MS).toBeLessThanOrEqual(50);
    const initial = createCameraBlinkState();
    const sampled = sampleCameraLuminance(initial, 96, 0);

    expect(initial.currentCount).toBe(0);
    expect(sampled.ambientBaseline).toBe(96);
    expect(sampled.currentCount).toBe(0);
    expect(sampled.pulseDetected).toBe(false);
    expect(sampled.samples).toEqual([{ at: 0, luminance: 96, baseline: 96 }]);
  });

  it("counts a sustained bright rising edge once, not once per bright frame", () => {
    let state = feed(createCameraBlinkState(), [80, 80, 80]);
    state = feed(state, [180, 180, 180, 180, 180], 120);

    expect(state.currentCount).toBe(1);
    expect(state.pulseDetected).toBe(false);
    expect(state.pulseActive).toBe(true);
  });

  it("requires an off-hysteresis interval before re-arming for a second pulse", () => {
    let state = feed(createCameraBlinkState(), [80, 80, 80]);
    state = feed(state, [180, 180, 180, 180], 120);
    expect(state.currentCount).toBe(1);
    expect(state.pulseActive).toBe(true);

    // A one-sample dip must not re-arm; the next sustained rise is still the
    // same bright pulse. Two low samples do re-arm for a distinct pulse.
    state = sampleCameraLuminance(state, 80, 120 + CAMERA_SAMPLE_INTERVAL_MS * 5);
    state = sampleCameraLuminance(state, 180, 120 + CAMERA_SAMPLE_INTERVAL_MS * 6);
    state = sampleCameraLuminance(state, 180, 120 + CAMERA_SAMPLE_INTERVAL_MS * 7);
    expect(state.currentCount).toBe(1);

    state = sampleCameraLuminance(state, 80, 120 + CAMERA_SAMPLE_INTERVAL_MS * 8);
    state = sampleCameraLuminance(state, 80, 120 + CAMERA_SAMPLE_INTERVAL_MS * 9);
    state = flash(state, 120 + CAMERA_SAMPLE_INTERVAL_MS * 10);
    expect(state.currentCount).toBe(2);
  });

  it("finalizes a quiet cycle and starts a new cycle on a later flash", () => {
    let state = feed(createCameraBlinkState(), [80, 80, 80]);
    state = flash(state, 120);
    const nextFlashAt = (state.lastPulseEndedAt ?? 0) + CAMERA_BLINK_PAUSE_THRESHOLD_MS + 1;
    state = flash(state, nextFlashAt);

    expect(state.completedCount).toBe(1);
    expect(state.currentCount).toBe(1);
    expect(state.lastPulseAt).toBe(nextFlashAt + CAMERA_SAMPLE_INTERVAL_MS * 3);
  });

  it("does not finalize a cycle while the indicator remains continuously bright", () => {
    let state = feed(createCameraBlinkState(), [80, 80, 80]);
    state = feed(state, [180, 180, 180, 180], 120);
    const pulseStartedAt = state.lastPulseAt;
    expect(state.pulseActive).toBe(true);
    expect(pulseStartedAt).not.toBeNull();

    state = sampleCameraLuminance(
      state,
      180,
      (pulseStartedAt ?? 0) + CAMERA_BLINK_PAUSE_THRESHOLD_MS + 200,
    );

    expect(state.completedCount).toBeNull();
    expect(state.currentCount).toBe(1);
    expect(state.pulseActive).toBe(true);
  });

  it("adapts to slow ambient drift without interpreting small noise as flashes", () => {
    let state = createCameraBlinkState();
    for (let index = 0; index < 240; index += 1) {
      const drift = 70 + index * 0.16;
      const noisy = drift + (index % 2 === 0 ? 5 : -5);
      state = sampleCameraLuminance(state, noisy, index * CAMERA_SAMPLE_INTERVAL_MS);
    }

    expect(state.currentCount).toBe(0);
    expect(state.pulseDetected).toBe(false);
    expect(state.ambientBaseline).toBeGreaterThan(85);
    expect(state.ambientBaseline).toBeLessThan(120);
  });

  it("bounds waveform samples and explicitly finishes an active cycle", () => {
    let state = createCameraBlinkState();
    for (let index = 0; index < CAMERA_WAVEFORM_SAMPLE_LIMIT + 30; index += 1) {
      state = sampleCameraLuminance(state, 80, index * CAMERA_SAMPLE_INTERVAL_MS);
    }
    expect(state.samples).toHaveLength(CAMERA_WAVEFORM_SAMPLE_LIMIT);

    state = flash(state, (CAMERA_WAVEFORM_SAMPLE_LIMIT + 30) * CAMERA_SAMPLE_INTERVAL_MS);
    expect(finishCameraBlinkCycle(state).currentCount).toBe(0);
    expect(finishCameraBlinkCycle(state).completedCount).toBe(1);
  });
});
