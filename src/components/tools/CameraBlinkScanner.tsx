"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Camera, CameraOff, CircleHelp, ExternalLink, RotateCcw, ShieldCheck } from "lucide-react";
import { findBlinkCode, type BlinkCodeBrand } from "@/data/blink-codes";
import type { CatalogAppliance } from "@/types/catalog";
import { useI18n } from "@/lib/i18n/i18n-context";
import { trackGoogleAdsEvent } from "@/lib/analytics/google-ads";
import {
  CAMERA_SAMPLE_INTERVAL_MS,
  createCameraBlinkState,
  finishCameraBlinkCycle,
  sampleCameraLuminance,
  type CameraBlinkState,
} from "@/lib/tools/camera-blink-detector";

interface CameraBlinkScannerProps {
  brand: BlinkCodeBrand;
  appliance: CatalogAppliance;
  indicator: string;
  indicatorOptions: readonly string[];
  trackingKey: string;
}

type CameraStatus = "idle" | "requesting" | "active" | "stopped" | "unsupported";

const WAVEFORM_SAMPLE_LIMIT = 40;

function luminanceAtReticle(video: HTMLVideoElement, canvas: HTMLCanvasElement): number | undefined {
  const width = video.videoWidth;
  const height = video.videoHeight;
  if (!width || !height) return undefined;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return undefined;

  const sampleSize = 12;
  canvas.width = sampleSize;
  canvas.height = sampleSize;
  context.drawImage(
    video,
    Math.max(0, Math.floor(width / 2 - sampleSize / 2)),
    Math.max(0, Math.floor(height / 2 - sampleSize / 2)),
    sampleSize,
    sampleSize,
    0,
    0,
    sampleSize,
    sampleSize,
  );
  const pixels = context.getImageData(0, 0, sampleSize, sampleSize).data;
  let total = 0;
  for (let index = 0; index < pixels.length; index += 4) {
    total += pixels[index]! * 0.2126 + pixels[index + 1]! * 0.7152 + pixels[index + 2]! * 0.0722;
  }
  return total / (pixels.length / 4);
}

function describeCameraError(error: unknown): string {
  const name = error instanceof DOMException ? error.name : "";
  if (name === "NotAllowedError" || name === "PermissionDeniedError") {
    return "Camera permission was not granted. You can allow camera access in your browser settings or switch to Tap Manually.";
  }
  if (name === "NotFoundError" || name === "DevicesNotFoundError") {
    return "No camera was found. Switch to Tap Manually to count the pattern.";
  }
  if (name === "NotReadableError" || name === "TrackStartError") {
    return "The camera is busy or unavailable. Close other camera apps, or switch to Tap Manually.";
  }
  return "The camera could not start. Check browser permissions or switch to Tap Manually.";
}

function stopMediaStream(stream: MediaStream): void {
  for (const track of stream.getTracks()) {
    try {
      track.stop();
    } catch {
      // Continue stopping the remaining tracks if one browser track errors.
    }
  }
}

export function CameraBlinkScanner({ brand, appliance, indicator, indicatorOptions, trackingKey }: CameraBlinkScannerProps) {
  const { locale, t } = useI18n();
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const cameraRequestRef = useRef(0);
  const lastSampleAtRef = useRef<number>(-Infinity);
  const detectorRef = useRef<CameraBlinkState>(createCameraBlinkState());
  const [detector, setDetector] = useState<CameraBlinkState>(() => createCameraBlinkState());
  const [status, setStatus] = useState<CameraStatus>("idle");
  const [errorMessage, setErrorMessage] = useState("");
  const [pulseActive, setPulseActive] = useState(false);

  const cleanupCamera = useCallback(() => {
    cameraRequestRef.current += 1;
    if (animationFrameRef.current !== null) {
      window.cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
    const stream = streamRef.current;
    streamRef.current = null;
    if (stream) stopMediaStream(stream);
    if (videoRef.current) videoRef.current.srcObject = null;
  }, []);

  useEffect(() => () => cleanupCamera(), [cleanupCamera]);

  useEffect(() => {
    if (detector.completedCount !== null) {
      trackGoogleAdsEvent("blink_counter_used", trackingKey);
    }
  }, [detector.completedCount, trackingKey]);

  const match = detector.completedCount === null || (indicatorOptions.length > 0 && !indicator)
    ? undefined
    : findBlinkCode(brand, appliance, detector.completedCount, indicator || undefined);

  const startCamera = useCallback(async () => {
    setErrorMessage("");
    if (!navigator.mediaDevices?.getUserMedia) {
      setStatus("unsupported");
      setErrorMessage("This browser does not support camera access. You can still use Tap Manually.");
      return;
    }

    const requestId = ++cameraRequestRef.current;
    let acquiredStream: MediaStream | null = null;
    setStatus("requesting");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
      acquiredStream = stream;
      if (requestId !== cameraRequestRef.current) {
        stopMediaStream(stream);
        return;
      }
      streamRef.current = stream;
      detectorRef.current = createCameraBlinkState();
      setDetector(detectorRef.current);
      lastSampleAtRef.current = -Infinity;

      const video = videoRef.current;
      if (!video) {
        cleanupCamera();
        setStatus("stopped");
        return;
      }
      video.srcObject = stream;
      await video.play();
      if (requestId !== cameraRequestRef.current || streamRef.current !== stream) {
        stopMediaStream(stream);
        return;
      }
      setStatus("active");

      const sampleFrame = (timestamp: number) => {
        if (timestamp - lastSampleAtRef.current >= CAMERA_SAMPLE_INTERVAL_MS) {
          const videoElement = videoRef.current;
          const canvas = canvasRef.current;
          if (videoElement && canvas) {
            const luminance = luminanceAtReticle(videoElement, canvas);
            if (luminance !== undefined) {
              const next = sampleCameraLuminance(detectorRef.current, luminance, timestamp);
              detectorRef.current = next;
              setDetector(next);
              setPulseActive(next.lastPulseAt !== null && timestamp - next.lastPulseAt < 180);
            }
          }
          lastSampleAtRef.current = timestamp;
        }
        if (streamRef.current) animationFrameRef.current = window.requestAnimationFrame(sampleFrame);
      };
      animationFrameRef.current = window.requestAnimationFrame(sampleFrame);
    } catch (error) {
      if (requestId !== cameraRequestRef.current) {
        if (acquiredStream && streamRef.current !== acquiredStream) stopMediaStream(acquiredStream);
        return;
      }
      cleanupCamera();
      setStatus("idle");
      setErrorMessage(describeCameraError(error));
    }
  }, [cleanupCamera]);

  function stopCamera() {
    cleanupCamera();
    detectorRef.current = finishCameraBlinkCycle(detectorRef.current);
    setDetector(detectorRef.current);
    setStatus("stopped");
    setPulseActive(false);
  }

  function resetDetector() {
    detectorRef.current = createCameraBlinkState();
    setDetector(detectorRef.current);
  }

  const count = detector.currentCount;
  const completedCount = detector.completedCount;
  const shouldAskForIndicator = indicatorOptions.length > 0 && !indicator;
  const stateDescription = status === "active"
    ? count > 0 ? `${count} blinks detected; waiting for a pause to complete the cycle.` : "Camera active; aim at the blinking indicator."
    : status === "requesting" ? "Requesting camera access." : "Camera is not active.";

  return (
    <section aria-labelledby="camera-blink-title" aria-describedby="camera-blink-instructions" className="rounded-xl border border-line bg-canvas p-5 sm:p-6">
      <div className="flex items-start gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-700">
          <Camera aria-hidden="true" className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <h3 id="camera-blink-title" className="text-lg font-semibold text-ink">{t("tools.ui.scanCamera")}</h3>
          <p id="camera-blink-instructions" className="mt-1 text-sm leading-6 text-ink-soft">
            Aim the circle at the blinking LED for about 10 seconds. Keep the appliance closed and do not touch it while scanning.
          </p>
        </div>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(220px,0.8fr)] lg:items-start">
        <div className="relative aspect-video overflow-hidden rounded-xl border border-line bg-slate-950">
          <video ref={videoRef} autoPlay playsInline muted aria-label="Rear camera preview of the appliance indicator" className="h-full w-full object-cover" />
          {status !== "active" && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-slate-950/90 px-5 text-center text-white">
              <CameraOff aria-hidden="true" className="h-8 w-8 text-slate-300" />
              <p className="text-sm leading-6">{t("tools.ui.cameraPreviewWait")}</p>
            </div>
          )}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <span className={`h-24 w-24 rounded-full border-2 border-white shadow-[0_0_0_999px_rgba(0,0,0,0.3)] sm:h-32 sm:w-32 ${pulseActive ? "animate-ping border-emerald-300" : "border-dashed"}`} />
          </div>
          <canvas ref={canvasRef} aria-hidden="true" className="hidden" />
        </div>

        <div className="min-w-0">
          <div className="rounded-xl border border-line bg-canvas-muted p-4">
            <div className="flex items-center justify-between gap-3">
              <h4 className="font-semibold text-ink">{t("tools.ui.detectedBlinks")}</h4>
              <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${status === "active" ? "bg-diy-50 text-diy-900" : "bg-canvas text-ink-soft"}`}>
                {status === "active" ? t("tools.ui.cameraScanning") : status === "requesting" ? t("tools.ui.cameraConnecting") : status === "unsupported" ? t("tools.ui.cameraUnsupported") : t("tools.ui.cameraReady")}
              </span>
            </div>
            <p className="mt-3 text-center font-mono text-5xl font-semibold tabular-nums text-ink" aria-label={`${count} camera-detected blinks`}>{count}</p>
            <p className="mt-1 text-center text-sm text-ink-soft">{completedCount === null ? t("tools.ui.currentCycle") : t("tools.ui.lastCycle", { count: completedCount })}</p>
            <div role="img" aria-label="Recent brightness waveform from the camera target" className="mt-4 flex h-14 items-end gap-1 overflow-hidden rounded-md bg-canvas px-2 py-1">
              {detector.samples.slice(-WAVEFORM_SAMPLE_LIMIT).map((sample, index) => (
                <span key={`${sample.at}-${index}`} aria-hidden="true" className={`min-w-1 flex-1 rounded-sm ${sample.luminance > 180 ? "bg-primary-600" : "bg-primary-300"}`} style={{ height: `${Math.max(4, Math.min(100, Math.round(sample.luminance / 2.55)))}%` }} />
              ))}
            </div>
            <p role="status" aria-live="polite" aria-atomic="true" className="mt-3 min-h-10 text-sm leading-5 text-ink-soft">{stateDescription}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {status === "active" ? (
                <button type="button" onClick={stopCamera} className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-md bg-pro-action px-4 font-semibold text-white hover:bg-pro-action-hover">
                  <CameraOff aria-hidden="true" className="h-4 w-4" />{t("tools.ui.cameraStop")}
                </button>
              ) : (
                <button type="button" onClick={startCamera} disabled={status === "requesting"} className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-md bg-action px-4 font-semibold text-white hover:bg-action-hover disabled:cursor-wait disabled:opacity-60">
                  <Camera aria-hidden="true" className="h-4 w-4" />{status === "requesting" ? t("tools.ui.cameraRequesting") : status === "stopped" ? t("tools.ui.cameraAgain") : t("tools.ui.cameraStart")}
                </button>
              )}
              <button type="button" onClick={resetDetector} className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-md border border-line bg-canvas px-4 font-semibold text-ink hover:bg-canvas-muted">
                <RotateCcw aria-hidden="true" className="h-4 w-4" />{t("tools.ui.cameraReset")}
              </button>
            </div>
            {errorMessage && <p role="alert" className="mt-3 rounded-lg border border-safety-400 bg-safety-50 p-3 text-sm leading-5 text-safety-900">{errorMessage}</p>}
          </div>
        </div>
      </div>

      {completedCount !== null && (
        <div className="mt-5" aria-live="polite">
          {shouldAskForIndicator ? (
            <p role="status" className="rounded-lg border border-safety-300 bg-safety-50 p-4 text-sm leading-6 text-safety-900">Select the indicator from your exact model manual before interpreting this count.</p>
          ) : match ? (
            <article className="rounded-xl border border-line bg-canvas p-5">
              <div className="flex items-center gap-2 text-sm font-semibold text-primary-700"><ShieldCheck aria-hidden="true" className="h-4 w-4" />{t("tools.ui.citedMatch")}</div>
              <h4 className="mt-2 text-lg font-semibold text-ink">{completedCount} {completedCount === 1 ? "blink" : "blinks"} — {match.code}</h4>
              <p className="mt-2 leading-6 text-ink-soft">{match.meaning}</p>
              <p className="mt-2 text-sm leading-6 text-ink-soft"><strong className="text-ink">{t("tools.modelScope")}:</strong> {match.modelScopeNote}</p>
              {locale !== "en" && <p className="mt-2 text-xs leading-5 text-ink-soft">{t("technical.sourceLanguageNote")}</p>}
              <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm">
                <Link href={match.faultflowHref} className="inline-flex min-h-[44px] items-center gap-1 font-semibold text-primary-700 underline underline-offset-2">{t("tools.openGuide")} <ExternalLink aria-hidden="true" className="h-4 w-4" /></Link>
                <a href={match.source.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[44px] items-center gap-1 font-medium text-primary-700 underline underline-offset-2">{match.source.publisher} source <ExternalLink aria-hidden="true" className="h-4 w-4" /></a>
              </div>
            </article>
          ) : (
            <div className="rounded-xl border border-line bg-canvas p-4">
              <h4 className="font-semibold text-ink">{t("tools.noCodeMatch")}</h4>
              <p className="mt-1 text-sm leading-6 text-ink-soft">FaultFlow has no verified mapping for this blink count on the selected brand and appliance. Check the exact model manual rather than assuming a code.</p>
            </div>
          )}
        </div>
      )}

      <p className="mt-4 flex items-start gap-2 text-xs leading-5 text-ink-soft">
        <CircleHelp aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />Camera analysis runs on this device. Lighting, reflections, and the exact model can affect results; confirm any match in the cited manual before taking action.
      </p>
    </section>
  );
}
