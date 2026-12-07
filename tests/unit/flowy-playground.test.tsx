import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Profiler } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { usePathname } from "next/navigation";
import { FlowyPlayground } from "@/components/mascot/FlowyPlayground";
import { FlowyProvider } from "@/components/mascot/FlowyProvider";
import { FLOWY_WELCOME_SESSION_KEY } from "@/components/mascot/FlowyStage";
import { dispatchFlowyBehavior } from "@/lib/mascot/behavior-events";
import { I18nProvider } from "@/lib/i18n/i18n-context";
import { ar } from "@/lib/i18n/messages/ar";
import { de } from "@/lib/i18n/messages/de";
import { en } from "@/lib/i18n/messages/en";
import { es } from "@/lib/i18n/messages/es";
import { fa } from "@/lib/i18n/messages/fa";
import { fi } from "@/lib/i18n/messages/fi";
import { fr } from "@/lib/i18n/messages/fr";
import { nl } from "@/lib/i18n/messages/nl";
import { tr } from "@/lib/i18n/messages/tr";
import { zh } from "@/lib/i18n/messages/zh";

vi.mock("next/navigation", () => ({ usePathname: vi.fn(() => "/") }));

let frameId = 0;
let frameQueue = new Map<number, FrameRequestCallback>();
let originalRafDescriptor: PropertyDescriptor | undefined;
let originalCancelDescriptor: PropertyDescriptor | undefined;
let rafRequestCount = 0;
let originalInnerWidth = 0;

function installRafMock() {
  frameId = 0;
  frameQueue = new Map();
  rafRequestCount = 0;
  const raf = (callback: FrameRequestCallback) => {
    rafRequestCount += 1;
    const id = ++frameId;
    frameQueue.set(id, callback);
    return id;
  };
  const cancel = (id: number) => frameQueue.delete(id);
  originalRafDescriptor = Object.getOwnPropertyDescriptor(window, "requestAnimationFrame");
  originalCancelDescriptor = Object.getOwnPropertyDescriptor(window, "cancelAnimationFrame");
  Object.defineProperty(window, "requestAnimationFrame", { configurable: true, writable: true, value: raf });
  Object.defineProperty(window, "cancelAnimationFrame", { configurable: true, writable: true, value: cancel });
  return { raf, cancel };
}

function runFrame(time: number) {
  const next = frameQueue.entries().next().value as [number, FrameRequestCallback] | undefined;
  if (!next) throw new Error("Expected a queued animation frame");
  frameQueue.delete(next[0]);
  act(() => next[1](time));
}

function setMedia({ desktop = true, reduced = false }: { desktop?: boolean; reduced?: boolean } = {}) {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query.includes("min-width") ? desktop : query.includes("prefers-reduced-motion") ? reduced : false,
    media: query,
    onchange: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  } as unknown as MediaQueryList));
}

function installSvgBounds() {
  vi.spyOn(SVGElement.prototype, "getBoundingClientRect").mockImplementation(function (this: SVGElement) {
    if (this.classList.contains("flowy-launcher-character")) {
      const x = window.innerWidth <= 400 ? 295 : 300;
      return {
        x, y: 600, left: x, top: 600, right: x + 64, bottom: 664,
        width: 64, height: 64, toJSON: () => ({}),
      } as DOMRect;
    }
    return {
      x: 0, y: 0, left: 0, top: 0, right: 0, bottom: 0,
      width: 0, height: 0, toJSON: () => ({}),
    } as DOMRect;
  });
}

function renderPlayground(pathname = "/") {
  vi.mocked(usePathname).mockReturnValue(pathname);
  return render(
    <FlowyProvider>
      <I18nProvider>
        <FlowyPlayground />
      </I18nProvider>
    </FlowyProvider>,
  );
}

beforeEach(() => {
  originalInnerWidth = window.innerWidth;
  setMedia();
  installRafMock();
  installSvgBounds();
  vi.mocked(usePathname).mockReturnValue("/");
  window.sessionStorage.setItem(FLOWY_WELCOME_SESSION_KEY, "true");
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  frameQueue.clear();
  if (originalRafDescriptor) Object.defineProperty(window, "requestAnimationFrame", originalRafDescriptor);
  else Reflect.deleteProperty(window, "requestAnimationFrame");
  if (originalCancelDescriptor) Object.defineProperty(window, "cancelAnimationFrame", originalCancelDescriptor);
  else Reflect.deleteProperty(window, "cancelAnimationFrame");
  window.sessionStorage.clear();
  window.localStorage.clear();
  Object.defineProperty(window, "innerWidth", { configurable: true, value: originalInnerWidth });
  vi.useRealTimers();
});

describe("FlowyPlayground", () => {
  it("is SSR-safe and does not emit browser-only stage markup before hydration", () => {
    const markup = renderToString(
      <FlowyProvider>
        <I18nProvider>
          <FlowyPlayground />
        </I18nProvider>
      </FlowyProvider>,
    );
    expect(markup).not.toContain("data-testid=\"flowy-playground\"");
    expect(markup).not.toContain("data-flowy-stage");
  });

  it("uses a full-viewport pointer-transparent wrapper while only Flowy controls receive input", () => {
    renderPlayground();
    const playground = screen.getByTestId("flowy-playground");
    const stage = document.querySelector<HTMLElement>("[data-flowy-stage]");
    const launcher = screen.getByTestId("flowy-launcher");
    expect(playground).toHaveClass("fixed", "inset-0", "pointer-events-none", "z-40");
    expect(playground).toHaveStyle({ pointerEvents: "none" });
    expect(stage).toHaveStyle({ pointerEvents: "none" });
    expect(launcher).toHaveStyle({ pointerEvents: "auto" });
  });

  it("roams with direct transforms on RAF without React commit storms", () => {
    let commits = 0;
    render(
      <FlowyProvider>
        <I18nProvider>
          <Profiler id="flowy-playground" onRender={() => { commits += 1; }}>
            <FlowyPlayground />
          </Profiler>
        </I18nProvider>
      </FlowyProvider>,
    );
    const stage = document.querySelector<HTMLElement>("[data-flowy-stage]");
    expect(stage).toBeTruthy();
    const baselineCommits = commits;

    runFrame(1_000);
    runFrame(1_016);

    expect(stage?.style.transform).toContain("translate3d(-0.69px, 0px, 0px)");
    expect(commits).toBe(baselineCommits);
    expect(frameQueue.size).toBe(1);
  });

  it("re-anchors and resumes within the new viewport after a resize", () => {
    renderPlayground();
    const stage = document.querySelector<HTMLElement>("[data-flowy-stage]");
    runFrame(1_000);
    runFrame(1_016);
    expect(stage?.style.transform).toContain("translate3d(-0.69px, 0px, 0px)");

    Object.defineProperty(window, "innerWidth", { configurable: true, value: 375 });
    act(() => window.dispatchEvent(new Event("resize")));
    expect(stage?.style.transform).toBe("translate3d(0px, 0px, 0px)");
    runFrame(2_000);
    runFrame(2_016);
    expect(stage?.style.transform).toContain("translate3d(-0.69px, 0px, 0px)");
  });

  it("keeps a quick sub-6px pointer gesture as the launcher's normal click", async () => {
    renderPlayground();
    const launcher = screen.getByTestId("flowy-launcher");
    fireEvent.pointerDown(launcher, { pointerId: 7, isPrimary: true, button: 0, clientX: 320, clientY: 620 });
    fireEvent.pointerMove(window, { pointerId: 7, isPrimary: true, clientX: 325, clientY: 620 });
    fireEvent.pointerUp(window, { pointerId: 7, isPrimary: true, clientX: 325, clientY: 620 });
    fireEvent.click(launcher);
    expect(await screen.findByTestId("flowy-helper-drawer")).toBeInTheDocument();
  });

  it("starts dragging at exactly 6px, announces the localized protest, and suppresses the synthetic click", async () => {
    renderPlayground();
    const launcher = screen.getByTestId("flowy-launcher");
    fireEvent.pointerDown(launcher, { pointerId: 11, isPrimary: true, button: 0, clientX: 320, clientY: 620 });
    fireEvent.pointerMove(window, { pointerId: 11, isPrimary: true, clientX: 326, clientY: 620 });
    expect(await screen.findByTestId("flowy-speech")).toHaveTextContent("Hey! Put me down!");

    fireEvent.pointerUp(window, { pointerId: 11, isPrimary: true, clientX: 326, clientY: 620 });
    fireEvent.click(launcher);
    expect(screen.queryByTestId("flowy-helper-drawer")).toBeNull();
    expect(launcher.querySelector("svg")).toHaveAttribute("data-mood", "panic_drag");
  });

  it("integrates recovery, corner poker-face, and the localized apology action", () => {
    renderPlayground();
    const stage = document.querySelector<HTMLElement>("[data-flowy-stage]");
    const launcher = screen.getByTestId("flowy-launcher");

    act(() => dispatchFlowyBehavior({ type: "tossed", x: 100, viewportWidth: 375, characterWidth: 64 }));
    expect(stage).toHaveAttribute("data-flowy-behavior", "recovering");
    for (let frame = 0; frame < 19; frame += 1) runFrame(1_000 + frame * 33);
    expect(stage).toHaveAttribute("data-flowy-behavior", "stomping");
    expect(launcher.querySelector("svg")).toHaveAttribute("data-mood", "grumpy_angry");

    act(() => dispatchFlowyBehavior({ type: "corner-reached" }));
    expect(stage).toHaveAttribute("data-flowy-behavior", "sulking");
    expect(launcher.querySelector("svg")).toHaveAttribute("data-mood", "poker_face");
    fireEvent.click(screen.getByTestId("flowy-apologize"));
    expect(stage).toHaveAttribute("data-flowy-behavior", "forgiven");
    expect(launcher.querySelector("svg")).toHaveAttribute("data-mood", "blush_forgiven");
  });

  it("shows the thinking pose while the user focuses a live search input and cleans up on blur", async () => {
    renderPlayground();
    const input = document.createElement("input");
    input.type = "search";
    document.body.append(input);
    const launcher = screen.getByTestId("flowy-launcher");

    fireEvent.focusIn(input);
    expect(launcher.querySelector("svg")).toHaveAttribute("data-mood", "thinking");
    expect(launcher.querySelector("svg")).toHaveAttribute("data-thinking-bulb", "false");
    for (let frame = 0; frame < 66; frame += 1) runFrame(2_000 + frame * 33);
    expect(launcher.querySelector("svg")).toHaveAttribute("data-thinking-bulb", "true");
    fireEvent.focusOut(input);
    await waitFor(() => expect(launcher.querySelector("svg")).toHaveAttribute("data-mood", "cool_sunglasses"));
    input.remove();
  });

  it("allows touch drag-and-toss at 375px without autonomous mobile roaming", async () => {
    setMedia({ desktop: false });
    Object.defineProperty(window, "innerWidth", { configurable: true, value: 375 });
    renderPlayground();
    expect(rafRequestCount).toBe(0);
    const stage = document.querySelector<HTMLElement>("[data-flowy-stage]");
    const launcher = screen.getByTestId("flowy-launcher");
    expect(launcher).toHaveClass("h-14", "w-14");
    expect(document.querySelector("[data-flowy-stage]")).toHaveClass("end-4");

    fireEvent.pointerDown(launcher, { pointerId: 21, isPrimary: true, button: 0, pointerType: "touch", clientX: 315, clientY: 620 });
    fireEvent.pointerMove(window, { pointerId: 21, isPrimary: true, pointerType: "touch", clientX: 309, clientY: 620 });
    expect(stage?.style.transform).toContain("translate3d(-6px, 0px, 0px)");
    expect(await screen.findByTestId("flowy-speech")).toHaveTextContent("Hey! Put me down!");
    expect(rafRequestCount).toBe(0);

    fireEvent.pointerUp(window, { pointerId: 21, isPrimary: true, pointerType: "touch", clientX: 309, clientY: 620 });
    expect(rafRequestCount).toBe(1);
    runFrame(1_000);
    runFrame(1_016);
    runFrame(1_033);
    expect(stage?.style.transform).toBe("translate3d(0px, 0px, 0px)");
    expect(frameQueue.size).toBe(1);
    expect(stage).toHaveAttribute("data-flowy-behavior", "recovering");
  });

  it("provides the drag protest and new behavior copy in every supported locale", () => {
    const dictionaries = [ar, de, en, es, fa, fi, fr, nl, tr, zh];
    const phase3Keys = [
      "flowy.apologize", "flowy.fridge", "flowy.spark", "flowy.oil", "flowy.music", "flowy.juggle",
      "flowy.grumpy", "flowy.poker", "flowy.forgive", "flowy.thinking", "flowy.sigh",
    ] as const;
    for (const dictionary of dictionaries) {
      expect(dictionary["flowy.dragged"]).toEqual(expect.any(String));
      expect(dictionary["flowy.dragged"]?.length).toBeGreaterThan(0);
      for (const key of phase3Keys) {
        expect(dictionary[key]).toEqual(expect.any(String));
        expect(dictionary[key]?.length).toBeGreaterThan(0);
      }
    }
  });

  it("does not roam or attach drag physics under reduced motion, but preserves tap access", async () => {
    setMedia({ desktop: true, reduced: true });
    renderPlayground();
    expect(rafRequestCount).toBe(0);
    const launcher = screen.getByTestId("flowy-launcher");
    fireEvent.pointerDown(launcher, { pointerId: 2, isPrimary: true, button: 0, clientX: 320, clientY: 620 });
    fireEvent.pointerMove(window, { pointerId: 2, isPrimary: true, clientX: 350, clientY: 640 });
    fireEvent.pointerUp(window, { pointerId: 2, isPrimary: true, clientX: 350, clientY: 640 });
    fireEvent.click(launcher);
    expect(await screen.findByTestId("flowy-helper-drawer")).toBeInTheDocument();
  });

  it("cleans up its RAF and pointer listeners on unmount", () => {
    const { unmount } = renderPlayground();
    const launcher = screen.getByTestId("flowy-launcher");
    const cancel = vi.spyOn(window, "cancelAnimationFrame");
    expect(frameQueue.size).toBe(1);
    unmount();
    expect(cancel).toHaveBeenCalled();
    expect(frameQueue.size).toBe(0);
    fireEvent.pointerDown(launcher, { pointerId: 4, isPrimary: true, button: 0, clientX: 320, clientY: 620 });
    fireEvent.pointerMove(window, { pointerId: 4, isPrimary: true, clientX: 330, clientY: 630 });
    expect(screen.queryByText("Hey! Put me down!")).toBeNull();
  });

  it("renders no playground or Flowy controls on emergency routes", () => {
    renderPlayground("/emergency");
    expect(screen.queryByTestId("flowy-playground")).toBeNull();
    expect(screen.queryByTestId("flowy-launcher")).toBeNull();
  });
});
