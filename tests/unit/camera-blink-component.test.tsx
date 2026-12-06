import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { blinkCodeEntries } from "@/data/blink-codes";
import { CAMERA_SAMPLE_INTERVAL_MS } from "@/lib/tools/camera-blink-detector";
import { BlinkCounter } from "@/components/tools/BlinkCounter";

const originalMediaDevices = Object.getOwnPropertyDescriptor(navigator, "mediaDevices");
const originalRequestAnimationFrame = Object.getOwnPropertyDescriptor(window, "requestAnimationFrame");
const originalCancelAnimationFrame = Object.getOwnPropertyDescriptor(window, "cancelAnimationFrame");
const scheduledFrames = new Map<number, FrameRequestCallback>();
let nextFrameId = 1;
let requestFrameSpy: ReturnType<typeof vi.fn>;
let cancelFrameSpy: ReturnType<typeof vi.fn>;

function restoreProperty(target: object, key: PropertyKey, descriptor: PropertyDescriptor | undefined) {
  if (descriptor) Object.defineProperty(target, key, descriptor);
  else Reflect.deleteProperty(target, key);
}

function installAnimationFrameMocks() {
  scheduledFrames.clear();
  nextFrameId = 1;
  requestFrameSpy = vi.fn((callback: FrameRequestCallback) => {
    const id = nextFrameId++;
    scheduledFrames.set(id, callback);
    return id;
  });
  cancelFrameSpy = vi.fn((id: number) => {
    scheduledFrames.delete(id);
  });
  Object.defineProperty(window, "requestAnimationFrame", { configurable: true, value: requestFrameSpy });
  Object.defineProperty(window, "cancelAnimationFrame", { configurable: true, value: cancelFrameSpy });
}

function installMediaDevices(getUserMedia?: ReturnType<typeof vi.fn>) {
  Object.defineProperty(navigator, "mediaDevices", {
    configurable: true,
    value: getUserMedia ? { getUserMedia } : undefined,
  });
}

function createStream() {
  const track = { stop: vi.fn() };
  const stream = { getTracks: () => [track] } as unknown as MediaStream;
  return { stream, track };
}

async function startScanner(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole("tab", { name: "Scan with Camera" }));
  await user.click(screen.getByRole("button", { name: "Start camera" }));
  await screen.findByRole("button", { name: "Stop camera" });
}

async function emitLuminanceFrame(timestamp: number, luminance: number, pixels: Uint8ClampedArray) {
  for (let index = 0; index < pixels.length; index += 4) {
    pixels[index] = luminance;
    pixels[index + 1] = luminance;
    pixels[index + 2] = luminance;
    pixels[index + 3] = 255;
  }
  const next = scheduledFrames.entries().next().value as [number, FrameRequestCallback] | undefined;
  if (!next) throw new Error("Expected the scanner to have scheduled an animation frame");
  scheduledFrames.delete(next[0]);
  await act(async () => next[1](timestamp));
}

beforeEach(() => {
  installAnimationFrameMocks();
  vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
});

afterEach(() => {
  restoreProperty(navigator, "mediaDevices", originalMediaDevices);
  restoreProperty(window, "requestAnimationFrame", originalRequestAnimationFrame);
  restoreProperty(window, "cancelAnimationFrame", originalCancelAnimationFrame);
  scheduledFrames.clear();
  vi.restoreAllMocks();
});

describe("BlinkCounter camera mode", () => {
  it("explains permission denial and keeps Tap Manually usable", async () => {
    const user = userEvent.setup();
    installMediaDevices(vi.fn().mockRejectedValue(new DOMException("Permission denied", "NotAllowedError")));
    render(<BlinkCounter />);

    await user.click(screen.getByRole("tab", { name: "Scan with Camera" }));
    await user.click(screen.getByRole("button", { name: "Start camera" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/camera permission was not granted/i);

    await user.click(screen.getByRole("tab", { name: "Tap Manually" }));
    await user.click(screen.getByRole("button", { name: /tap every time the light blinks/i }));
    expect(screen.getByLabelText("1 blinks counted")).toBeInTheDocument();
  });

  it("announces unsupported camera APIs and preserves the manual counter", async () => {
    const user = userEvent.setup();
    installMediaDevices();
    render(<BlinkCounter />);

    await user.click(screen.getByRole("tab", { name: "Scan with Camera" }));
    await user.click(screen.getByRole("button", { name: "Start camera" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/does not support camera access/i);
    expect(screen.getByText("Not supported")).toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: "Tap Manually" }));
    await user.click(screen.getByRole("button", { name: /tap every time the light blinks/i }));
    expect(screen.getByLabelText("1 blinks counted")).toBeInTheDocument();
  });

  it("stops tracks and cancels animation work on stop, tab switch, and unmount", async () => {
    const user = userEvent.setup();
    const getUserMedia = vi.fn();
    const first = createStream();
    getUserMedia.mockResolvedValue(first.stream);
    installMediaDevices(getUserMedia);
    const view = render(<BlinkCounter />);

    await startScanner(user);
    expect(getUserMedia).toHaveBeenCalledWith({ video: { facingMode: "environment" }, audio: false });
    await user.click(screen.getByRole("button", { name: "Stop camera" }));
    expect(first.track.stop).toHaveBeenCalledOnce();
    expect(cancelFrameSpy).toHaveBeenCalled();

    const second = createStream();
    getUserMedia.mockResolvedValueOnce(second.stream);
    await user.click(screen.getByRole("button", { name: "Scan again" }));
    await screen.findByRole("button", { name: "Stop camera" });
    await user.click(screen.getByRole("tab", { name: "Tap Manually" }));
    expect(second.track.stop).toHaveBeenCalledOnce();

    const third = createStream();
    getUserMedia.mockResolvedValueOnce(third.stream);
    await user.click(screen.getByRole("tab", { name: "Scan with Camera" }));
    await user.click(screen.getByRole("button", { name: "Start camera" }));
    await screen.findByRole("button", { name: "Stop camera" });
    view.unmount();
    expect(third.track.stop).toHaveBeenCalledOnce();
    expect(cancelFrameSpy).toHaveBeenCalled();
  });

  it("stops a stream that resolves after the user has switched back to manual mode", async () => {
    const user = userEvent.setup();
    let resolvePermission: ((stream: MediaStream) => void) | undefined;
    const getUserMedia = vi.fn(() => new Promise<MediaStream>((resolve) => { resolvePermission = resolve; }));
    installMediaDevices(getUserMedia);
    render(<BlinkCounter />);

    await user.click(screen.getByRole("tab", { name: "Scan with Camera" }));
    await user.click(screen.getByRole("button", { name: "Start camera" }));
    expect(getUserMedia).toHaveBeenCalledOnce();
    await user.click(screen.getByRole("tab", { name: "Tap Manually" }));

    const { stream, track } = createStream();
    await act(async () => {
      resolvePermission?.(stream);
      await Promise.resolve();
    });

    await waitFor(() => expect(track.stop).toHaveBeenCalledOnce());
    expect(scheduledFrames.size).toBe(0);
    expect(screen.getByRole("button", { name: /tap every time the light blinks/i })).toBeInTheDocument();
  });

  it("matches a completed camera cycle only to a cited brand/appliance/indicator mapping", async () => {
    const entry = blinkCodeEntries[0]!;
    const user = userEvent.setup();
    const { stream } = createStream();
    installMediaDevices(vi.fn().mockResolvedValue(stream));
    render(<BlinkCounter />);

    fireEvent.change(screen.getByLabelText("Brand"), { target: { value: entry.brand } });
    fireEvent.change(screen.getByLabelText("Appliance"), { target: { value: entry.appliance } });
    fireEvent.change(screen.getByLabelText("Indicator in your model manual"), { target: { value: entry.indicator } });
    await startScanner(user);

    const video = screen.getByLabelText("Rear camera preview of the appliance indicator");
    Object.defineProperty(video, "videoWidth", { configurable: true, value: 320 });
    Object.defineProperty(video, "videoHeight", { configurable: true, value: 240 });
    const pixelData = new Uint8ClampedArray(12 * 12 * 4);
    const context = {
      drawImage: vi.fn(),
      getImageData: vi.fn(() => ({ data: pixelData })),
    };
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(() => context as unknown as CanvasRenderingContext2D);

    let time = 0;
    const frame = async (level: number) => {
      await emitLuminanceFrame(time, level, pixelData);
      time += CAMERA_SAMPLE_INTERVAL_MS;
    };
    for (const level of [80, 80, 80]) await frame(level);
    for (let blink = 0; blink < entry.blinkCount; blink += 1) {
      for (const level of [180, 180, 180, 180, 80, 80, 80, 80]) await frame(level);
    }
    time += 2_240;
    await frame(80);

    await waitFor(() => expect(screen.getByRole("heading", { name: new RegExp(`${entry.blinkCount} ${entry.blinkCount === 1 ? "blink" : "blinks"} — ${entry.code}`) })).toBeInTheDocument());
    expect(screen.getByRole("link", { name: /open related faultflow guide/i })).toHaveAttribute("href", entry.faultflowHref);
    expect(screen.getByRole("link", { name: new RegExp(`${entry.source.publisher} source`) })).toHaveAttribute("href", entry.source.url);
  });
});
