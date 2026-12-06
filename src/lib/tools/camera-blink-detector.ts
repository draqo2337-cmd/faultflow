/** Target cadence for camera consumers; corresponds to 25 frames per second. */
export const CAMERA_SAMPLE_INTERVAL_MS = 40;
/** A cycle is complete after a quiet period strictly longer than 2.2 seconds. */
export const CAMERA_BLINK_PAUSE_THRESHOLD_MS = 2_200;
/** Keep only a short, UI-friendly recent signal history in detector state. */
export const CAMERA_WAVEFORM_SAMPLE_LIMIT = 120;

const MINIMUM_FLASH_DELTA = 24;
const BASELINE_TIME_CONSTANT_MS = 2_500;
const NOISE_TIME_CONSTANT_MS = 1_200;
const REQUIRED_EDGE_SAMPLES = 2;

export interface CameraLuminanceSample {
  at: number;
  luminance: number;
  baseline: number;
}

export interface CameraBlinkState {
  /** Number of pulses in the currently active cycle. */
  currentCount: number;
  /** Count from the most recently completed cycle, if any. */
  completedCount: number | null;
  /** True only for the sample that confirms a new rising edge. */
  pulseDetected: boolean;
  /** Bounded recent signal series, oldest sample first. */
  samples: CameraLuminanceSample[];
  /** Slowly adapting ambient luminance estimate. */
  ambientBaseline: number | null;
  /** Whether the detector is currently in the bright portion of a pulse. */
  pulseActive: boolean;
  /** Timestamp of the most recently confirmed pulse in the active cycle. */
  lastPulseAt: number | null;
  /** Timestamp when the most recent bright pulse was confirmed off. */
  lastPulseEndedAt: number | null;
  /** Internal debounce state, exposed to keep the public state serializable. */
  highSampleCount: number;
  lowSampleCount: number;
  recentLuminances: number[];
  noiseEstimate: number;
  lastSampleAt: number | null;
}

export function createCameraBlinkState(): CameraBlinkState {
  return {
    currentCount: 0,
    completedCount: null,
    pulseDetected: false,
    samples: [],
    ambientBaseline: null,
    pulseActive: false,
    lastPulseAt: null,
    lastPulseEndedAt: null,
    highSampleCount: 0,
    lowSampleCount: 0,
    recentLuminances: [],
    noiseEstimate: 0,
    lastSampleAt: null,
  };
}

/**
 * Consume one grayscale/luminance sample (0–255). The returned state is new;
 * no browser APIs, timers, or mutable module state are used.
 */
export function sampleCameraLuminance(
  state: CameraBlinkState,
  luminance: number,
  now: number,
): CameraBlinkState {
  if (!Number.isFinite(luminance) || !Number.isFinite(now)) return { ...state, pulseDetected: false };
  if (state.lastSampleAt !== null && now < state.lastSampleAt) return { ...state, pulseDetected: false };

  const level = Math.max(0, Math.min(255, luminance));
  const elapsed = state.lastSampleAt === null ? CAMERA_SAMPLE_INTERVAL_MS : now - state.lastSampleAt;
  let currentCount = state.currentCount;
  let completedCount = state.completedCount;
  let lastPulseAt = state.lastPulseAt;
  let lastPulseEndedAt = state.lastPulseEndedAt;

  // Close a cycle as soon as any later sample observes a sufficiently long gap.
  // If this sample also confirms a flash below, that flash begins a fresh cycle.
  if (
    currentCount > 0 &&
    lastPulseEndedAt !== null &&
    now - lastPulseEndedAt > CAMERA_BLINK_PAUSE_THRESHOLD_MS
  ) {
    completedCount = currentCount;
    currentCount = 0;
    lastPulseAt = null;
    lastPulseEndedAt = null;
  }

  const priorBaseline = state.ambientBaseline ?? level;
  const recentLuminances = [...state.recentLuminances, level].slice(-3);
  const sortedWindow = [...recentLuminances].sort((a, b) => a - b);
  const filteredLevel = sortedWindow[Math.floor(sortedWindow.length / 2)] ?? level;
  const flashDelta = Math.max(MINIMUM_FLASH_DELTA, priorBaseline * 0.16, state.noiseEstimate * 4);
  const onThreshold = priorBaseline + flashDelta;
  const offThreshold = priorBaseline + Math.max(10, flashDelta * 0.42);

  let pulseActive = state.pulseActive;
  let highSampleCount = state.highSampleCount;
  let lowSampleCount = state.lowSampleCount;
  let ambientBaseline = state.ambientBaseline;
  let noiseEstimate = state.noiseEstimate;
  let pulseDetected = false;

  if (ambientBaseline === null) ambientBaseline = level;

  if (pulseActive) {
    highSampleCount = 0;
    if (filteredLevel <= offThreshold) {
      lowSampleCount += 1;
      if (lowSampleCount >= REQUIRED_EDGE_SAMPLES) {
        pulseActive = false;
        lowSampleCount = 0;
        if (currentCount > 0) lastPulseEndedAt = now;
      }
    } else {
      lowSampleCount = 0;
    }
  } else if (filteredLevel >= onThreshold && level > priorBaseline) {
    highSampleCount += 1;
    lowSampleCount = 0;
    // Freeze adaptation while a possible pulse is being evaluated, so its
    // rising edge cannot be absorbed into the ambient estimate.
    if (highSampleCount >= REQUIRED_EDGE_SAMPLES) {
      pulseActive = true;
      highSampleCount = 0;
      pulseDetected = true;
      if (currentCount === 0) currentCount = 1;
      else currentCount += 1;
      lastPulseAt = now;
      lastPulseEndedAt = null;
    }
  } else {
    highSampleCount = 0;
    lowSampleCount = 0;
  }

  // Adapt only during non-bright, non-candidate periods. The time-based EMA
  // follows gradual ambient drift without allowing isolated flashes to move it.
  if (!pulseActive && highSampleCount === 0 && filteredLevel < onThreshold) {
    const baselineAlpha = Math.min(0.08, Math.max(0, elapsed) / BASELINE_TIME_CONSTANT_MS);
    const deviation = Math.abs(filteredLevel - priorBaseline);
    ambientBaseline += (filteredLevel - ambientBaseline) * baselineAlpha;
    const noiseAlpha = Math.min(0.12, Math.max(0, elapsed) / NOISE_TIME_CONSTANT_MS);
    noiseEstimate += (Math.min(deviation, MINIMUM_FLASH_DELTA) - noiseEstimate) * noiseAlpha;
  }

  const sample: CameraLuminanceSample = { at: now, luminance: level, baseline: ambientBaseline };
  const samples = [...state.samples, sample].slice(-CAMERA_WAVEFORM_SAMPLE_LIMIT);

  return {
    currentCount,
    completedCount,
    pulseDetected,
    samples,
    ambientBaseline,
    pulseActive,
    lastPulseAt,
    lastPulseEndedAt,
    highSampleCount,
    lowSampleCount,
    recentLuminances,
    noiseEstimate,
    lastSampleAt: now,
  };
}

/** Explicitly finalize the current cycle, e.g. when a consumer stops sampling. */
export function finishCameraBlinkCycle(state: CameraBlinkState): CameraBlinkState {
  if (state.currentCount === 0) return state;
  return {
    ...state,
    currentCount: 0,
    completedCount: state.currentCount,
    pulseDetected: false,
    pulseActive: false,
    highSampleCount: 0,
    lowSampleCount: 0,
    lastPulseAt: null,
    lastPulseEndedAt: null,
  };
}
