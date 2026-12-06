import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { usePathname } from "next/navigation";
import { FlowyStage, FLOWY_IDLE_DURATION_MS, FLOWY_POKE_WINDOW_MS, FLOWY_SKIT_INTERVAL_MS, FLOWY_SKIT_VISIBLE_MS, FLOWY_TRAVEL_DURATION_MS, FLOWY_WELCOME_DURATION_MS, FLOWY_WELCOME_SESSION_KEY } from "@/components/mascot/FlowyStage";
import { FlowyProvider, useFlowy } from "@/components/mascot/FlowyProvider";
import { FLOWY_SNOOZE_STORAGE_KEY } from "@/lib/mascot/flowy-state";
import { diagnosticTrees } from "@/data/trees";
import { FLOWY_RESUME_STORAGE_KEY, saveResumeProgress } from "@/lib/mascot/resume-tracker";

vi.mock("next/navigation", () => ({ usePathname: vi.fn(() => "/") }));

function OpenControl() {
  const { setOpen } = useFlowy();
  return <button type="button" onClick={() => setOpen(true)}>open drawer state</button>;
}

function Harness() {
  return (
    <FlowyProvider>
      <button type="button" data-testid="outside">Outside content</button>
      <OpenControl />
      <FlowyStage />
    </FlowyProvider>
  );
}

function setMedia({ desktop = false, reduced = false }: { desktop?: boolean; reduced?: boolean } = {}) {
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

function advance(ms: number) {
  act(() => vi.advanceTimersByTime(ms));
}

function renderStage(pathname = "/") {
  vi.mocked(usePathname).mockReturnValue(pathname);
  return render(<Harness />);
}

beforeEach(() => {
  setMedia();
  vi.mocked(usePathname).mockReturnValue("/");
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  Object.defineProperty(navigator, "onLine", { configurable: true, value: true });
  window.sessionStorage.clear();
  window.localStorage.clear();
});

describe("FlowyStage", () => {
  it("shows the warm first-visit bubble once per session and respects dismissal across routes", () => {
    vi.useFakeTimers();
    const view = renderStage("/");
    advance(0);
    expect(screen.getByTestId("flowy-welcome")).toHaveTextContent("Hi, I'm Flowy! A bit clumsy, sure—but tap me anytime you need a hand.");
    expect(window.sessionStorage.getItem(FLOWY_WELCOME_SESSION_KEY)).toBe("true");
    fireEvent.click(screen.getByRole("button", { name: "Dismiss Flowy's welcome message" }));
    expect(screen.queryByTestId("flowy-welcome")).toBeNull();
    vi.mocked(usePathname).mockReturnValue("/tools");
    view.rerender(<Harness />);
    advance(1);
    expect(screen.queryByTestId("flowy-welcome")).toBeNull();
  });

  it("auto-dismisses the first-visit bubble after exactly 5.5 seconds", () => {
    vi.useFakeTimers();
    renderStage();
    advance(0);
    expect(screen.getByTestId("flowy-welcome")).toBeInTheDocument();
    advance(FLOWY_WELCOME_DURATION_MS - 1);
    expect(screen.getByTestId("flowy-welcome")).toBeInTheDocument();
    advance(1);
    expect(screen.queryByTestId("flowy-welcome")).toBeNull();
  });

  it("dismisses the welcome bubble on outside click or scroll", () => {
    vi.useFakeTimers();
    const view = renderStage();
    advance(0);
    fireEvent.click(screen.getByTestId("outside"));
    expect(screen.queryByTestId("flowy-welcome")).toBeNull();

    window.sessionStorage.clear();
    view.unmount();
    renderStage();
    advance(0);
    expect(screen.getByTestId("flowy-welcome")).toBeInTheDocument();
    fireEvent.scroll(window);
    expect(screen.queryByTestId("flowy-welcome")).toBeNull();
  });

  it("renders no stage and does not mark a welcome on emergency routes", () => {
    vi.useFakeTimers();
    renderStage("/emergency/water-leak");
    advance(10);
    expect(document.querySelector("[data-flowy-stage]")).toBeNull();
    expect(window.sessionStorage.getItem(FLOWY_WELCOME_SESSION_KEY)).toBeNull();
  });

  it("keeps the server-rendered stage free of browser-only offline state", () => {
    const markup = renderToString(<Harness />);
    expect(markup).not.toContain("flowy-offline-badge");
    expect(markup).not.toContain("data-flowy-stage");
  });

  it("does not greet or animate when the persistent snooze preference is active", () => {
    vi.useFakeTimers();
    window.localStorage.setItem(FLOWY_SNOOZE_STORAGE_KEY, "true");
    renderStage();
    advance(FLOWY_SKIT_INTERVAL_MS + 20);
    expect(document.querySelector("[data-flowy-stage]")).toBeNull();
    expect(window.sessionStorage.getItem(FLOWY_WELCOME_SESSION_KEY)).toBeNull();
  });

  it("cycles through the three pointer-transparent desktop skits on the homepage", () => {
    vi.useFakeTimers();
    setMedia({ desktop: true });
    window.sessionStorage.setItem(FLOWY_WELCOME_SESSION_KEY, "true");
    renderStage("/");
    advance(FLOWY_SKIT_INTERVAL_MS);
    expect(document.querySelector('[data-skit="fridge"]')).toBeInTheDocument();
    expect(document.querySelector('[data-skit="fridge"]')).toHaveStyle({ pointerEvents: "none" });
    const stage = document.querySelector("[data-flowy-stage]");
    const launcher = screen.getByRole("button", { name: "Flowy, appliance repair helper" });
    expect(stage).toHaveStyle({ pointerEvents: "none" });
    expect(launcher).toHaveStyle({ pointerEvents: "auto" });

    advance(FLOWY_SKIT_VISIBLE_MS);
    expect(document.querySelector("[data-skit]")).toBeNull();
    advance(FLOWY_SKIT_INTERVAL_MS - FLOWY_SKIT_VISIBLE_MS);
    expect(document.querySelector('[data-skit="wrench"]')).toBeInTheDocument();
    fireEvent.pointerMove(window);
    advance(FLOWY_SKIT_INTERVAL_MS);
    expect(document.querySelector('[data-skit="antenna"]')).toBeInTheDocument();
  });

  it("keeps wide skits off mobile and non-hub routes", () => {
    vi.useFakeTimers();
    window.sessionStorage.setItem(FLOWY_WELCOME_SESSION_KEY, "true");
    const mobileView = renderStage("/");
    advance(FLOWY_SKIT_INTERVAL_MS + 10);
    expect(document.querySelector("[data-skit]")).toBeNull();

    mobileView.unmount();
    setMedia({ desktop: true });
    renderStage("/about");
    advance(FLOWY_SKIT_INTERVAL_MS + 10);
    expect(document.querySelector("[data-skit]")).toBeNull();
  });

  it("raises the offline flashlight badge and restores Flowy when connectivity returns", () => {
    Object.defineProperty(navigator, "onLine", { configurable: true, value: false });
    window.sessionStorage.setItem(FLOWY_WELCOME_SESSION_KEY, "true");
    renderStage();
    const badge = screen.getByTestId("flowy-offline-badge");
    expect(badge).toHaveAttribute("role", "status");
    expect(badge).toHaveTextContent("No signal? No problem—I work offline!");
    expect(badge).toHaveAttribute("data-testid", "flowy-offline-badge");
    expect(badge).toHaveStyle({ pointerEvents: "none" });
    expect(screen.getByTestId("flowy-launcher").querySelector("svg")).toHaveAttribute("data-prop", "flashlight");
    expect(document.querySelector("[data-flowy-stage]")).toHaveStyle({ pointerEvents: "none" });
    expect(screen.getByTestId("flowy-launcher")).toHaveStyle({ pointerEvents: "auto" });

    Object.defineProperty(navigator, "onLine", { configurable: true, value: true });
    act(() => window.dispatchEvent(new Event("online")));
    expect(screen.queryByTestId("flowy-offline-badge")).toBeNull();
    expect(screen.getByTestId("flowy-launcher").querySelector("svg")).toHaveAttribute("data-prop", "none");
  });

  it("removes both connectivity listeners when the stage unmounts", () => {
    const addListener = vi.spyOn(window, "addEventListener");
    const removeListener = vi.spyOn(window, "removeEventListener");
    const view = renderStage();
    const connectionEvents = new Set(["online", "offline"]);
    const added = addListener.mock.calls.filter(([eventName]) => connectionEvents.has(eventName));
    expect(added.map(([eventName]) => eventName).sort()).toEqual(["offline", "online"]);

    view.unmount();
    for (const [eventName, handler] of added) {
      expect(removeListener.mock.calls.some(([removedEvent, removedHandler]) => (
        removedEvent === eventName && removedHandler === handler
      ))).toBe(true);
    }
  });

  it("sits sleepy after 45 seconds of inactivity and wakes on the next user activity", () => {
    vi.useFakeTimers();
    window.sessionStorage.setItem(FLOWY_WELCOME_SESSION_KEY, "true");
    renderStage();
    advance(FLOWY_IDLE_DURATION_MS - 1);
    expect(document.querySelector('[data-sleepy="true"]')).toBeNull();
    advance(1);
    expect(document.querySelector('[data-sleepy="true"]')).toBeInTheDocument();
    expect(screen.getByText("Zzz")).toBeInTheDocument();
    expect(document.querySelector(".flowy-face-sleepy")).toBeInTheDocument();
    fireEvent.pointerMove(window);
    expect(document.querySelector('[data-sleepy="false"]')).toBeInTheDocument();
    expect(document.querySelector("svg.flowy-character")).toHaveAttribute("data-mood", "surprised");
  });

  it("resets the inactivity timer when the user interacts before the idle threshold", () => {
    vi.useFakeTimers();
    window.sessionStorage.setItem(FLOWY_WELCOME_SESSION_KEY, "true");
    renderStage();
    advance(FLOWY_IDLE_DURATION_MS - 5000);
    fireEvent.keyDown(window, { key: "Tab" });
    advance(FLOWY_IDLE_DURATION_MS - 1);
    expect(document.querySelector('[data-sleepy="true"]')).toBeNull();
  });

  it("cycles through hop, glide, and warp route arrivals in 450ms", () => {
    vi.useFakeTimers();
    window.sessionStorage.setItem(FLOWY_WELCOME_SESSION_KEY, "true");
    const view = renderStage("/");
    for (const [destination, expected] of [["/tools", "hop"], ["/about", "glide"], ["/brands", "warp"]] as const) {
      vi.mocked(usePathname).mockReturnValue(destination);
      view.rerender(<Harness />);
      advance(0);
      expect(document.querySelector("[data-flowy-stage]")).toHaveAttribute("data-travel", expected);
      advance(FLOWY_TRAVEL_DURATION_MS);
      expect(document.querySelector("[data-flowy-stage]")).not.toHaveAttribute("data-travel");
    }
  });

  it("suppresses skits and route travel when reduced motion is preferred", () => {
    vi.useFakeTimers();
    setMedia({ desktop: true, reduced: true });
    window.sessionStorage.setItem(FLOWY_WELCOME_SESSION_KEY, "true");
    const view = renderStage("/");
    vi.mocked(usePathname).mockReturnValue("/tools");
    view.rerender(<Harness />);
    advance(FLOWY_SKIT_INTERVAL_MS + FLOWY_TRAVEL_DURATION_MS + 10);
    expect(document.querySelector("[data-skit]")).toBeNull();
    expect(document.querySelector("[data-flowy-stage]")).not.toHaveAttribute("data-travel");
  });

  it("triggers the dizzy gag on five taps within 2.5 seconds, but not across an expired window", () => {
    vi.useFakeTimers();
    window.sessionStorage.setItem(FLOWY_WELCOME_SESSION_KEY, "true");
    renderStage();
    const launcher = screen.getByRole("button", { name: "Flowy, appliance repair helper" });
    for (let tap = 0; tap < 3; tap += 1) fireEvent.click(launcher);
    advance(FLOWY_POKE_WINDOW_MS + 1);
    fireEvent.click(launcher);
    fireEvent.click(launcher);
    expect(launcher.querySelector("svg")).toHaveAttribute("data-mood", "happy");
    advance(FLOWY_POKE_WINDOW_MS + 1);
    for (let tap = 0; tap < 5; tap += 1) fireEvent.click(launcher);
    expect(launcher.querySelector("svg")).toHaveAttribute("data-mood", "dizzy");
    expect(screen.getByText("Whoa, dizzy! Let's fix an appliance instead.")).toBeInTheDocument();
  });

  it("keeps the launcher keyboard-focusable and lights its face on pointer hover", () => {
    renderStage();
    const launcher = screen.getByRole("button", { name: "Flowy, appliance repair helper" });
    launcher.focus();
    expect(document.activeElement).toBe(launcher);
    fireEvent.pointerEnter(launcher);
    expect(launcher.querySelector("svg")).toHaveAttribute("data-mood", "happy");
  });

  it("opens an accessible, thumb-friendly, pointer-enabled drawer and closes on Escape with focus restored", () => {
    const view = renderStage();
    const launcher = screen.getByRole("button", { name: "Flowy, appliance repair helper" });
    fireEvent.click(launcher);

    const drawer = screen.getByRole("dialog", { name: "Flowy Helper" });
    expect(drawer).toHaveAttribute("aria-modal", "false");
    expect(drawer).toHaveStyle({ pointerEvents: "auto" });
    expect(drawer).toHaveClass("end-0", "w-[min(23rem,calc(100vw-2rem))]");
    expect(screen.getByRole("textbox", { name: "Appliance code or symptom" })).toHaveFocus();
    expect(launcher).toHaveAttribute("aria-expanded", "true");
    expect(document.querySelector("[data-flowy-stage]")).toHaveStyle({ pointerEvents: "none" });

    fireEvent.keyDown(drawer, { key: "Escape" });
    expect(screen.queryByRole("dialog", { name: "Flowy Helper" })).toBeNull();
    expect(launcher).toHaveAttribute("aria-expanded", "false");
    expect(launcher).toHaveFocus();

    fireEvent.click(launcher);
    vi.mocked(usePathname).mockReturnValue("/tools");
    view.rerender(<Harness />);
    expect(screen.queryByRole("dialog", { name: "Flowy Helper" })).toBeNull();
  });

  it("shows a subtle launcher dot and a resume card for a saved registered tree", () => {
    const tree = diagnosticTrees.find((candidate) => candidate.id === "lg-washer-ue");
    if (!tree) throw new Error("LG tree missing");
    const firstNode = tree.nodes[tree.startNodeId];
    if (firstNode.type !== "question") throw new Error("unexpected start");
    const option = firstNode.options.find((candidate) => tree.nodes[candidate.nextNodeId]?.type === "question");
    if (!option) throw new Error("expected an unfinished question branch");
    expect(saveResumeProgress(tree, [firstNode.id, option.nextNodeId], [{
      nodeId: firstNode.id,
      title: firstNode.title,
      prompt: firstNode.prompt,
      answer: option.label,
    }], [])).toBe(true);

    renderStage();
    expect(screen.getByTestId("flowy-resume-indicator")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("flowy-launcher"));
    expect(screen.getByTestId("flowy-resume-card")).toHaveTextContent("Resume your LG");
    const resumeLink = screen.getByRole("link", { name: "Resume diagnosis" });
    expect(resumeLink).toHaveAttribute("href", `/diagnose/${tree.brand}/${tree.applianceType}/${tree.slug}?resume=1`);
  });

  it("hides the resume indicator and card when a saved route no longer matches its diagnostic graph", () => {
    const tree = diagnosticTrees.find((candidate) => candidate.id === "lg-washer-ue");
    if (!tree) throw new Error("LG tree missing");
    const progress = tree.nodes[tree.startNodeId];
    if (progress.type !== "question") throw new Error("unexpected start");
    const option = progress.options.find((candidate) => tree.nodes[candidate.nextNodeId]?.type === "question");
    if (!option) throw new Error("expected an unfinished question branch");
    expect(saveResumeProgress(tree, [progress.id, option.nextNodeId], [{
      nodeId: progress.id,
      title: progress.title,
      prompt: progress.prompt,
      answer: option.label,
    }], [])).toBe(true);
    const stored = JSON.parse(window.localStorage.getItem(FLOWY_RESUME_STORAGE_KEY) ?? "null") as Record<string, unknown>;
    stored.history = [progress.id, "invented-node"];
    window.localStorage.setItem(FLOWY_RESUME_STORAGE_KEY, JSON.stringify(stored));

    renderStage();
    expect(screen.queryByTestId("flowy-resume-indicator")).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId("flowy-launcher"));
    expect(screen.queryByTestId("flowy-resume-card")).not.toBeInTheDocument();
  });

  it("does not render the drawer on emergency routes, even if the open state was requested", () => {
    vi.mocked(usePathname).mockReturnValue("/emergency");
    render(<FlowyProvider><OpenControl /><FlowyStage /></FlowyProvider>);
    fireEvent.click(screen.getByRole("button", { name: "open drawer state" }));
    expect(document.querySelector("[data-flowy-stage]")).toBeNull();
    expect(screen.queryByRole("dialog", { name: "Flowy Helper" })).toBeNull();
  });
});
