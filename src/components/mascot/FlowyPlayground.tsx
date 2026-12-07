"use client";

import { useCallback, useEffect, useRef, useSyncExternalStore } from "react";
import { FlowyStage } from "@/components/mascot/FlowyStage";
import { useFlowy } from "@/components/mascot/FlowyProvider";
import { dispatchFlowyBehavior, subscribeToFlowyBehavior } from "@/lib/mascot/behavior-events";
import {
  advanceFlowyBehavior,
  INITIAL_FLOWY_BEHAVIOR_STATE,
  isFlowyThinkingBulbReady,
  trackFlowyHeadPat,
  transitionFlowyBehavior,
  type FlowyBehaviorAction,
  type FlowyBehaviorState,
  type HeadPatTracker,
} from "@/lib/mascot/behavior-machine";
import {
  clampFrameDelta,
  createPhysicsState,
  dragPhysicsTo,
  getWalkPose,
  releasePhysics,
  stepPhysics,
  type FlowyPhysicsState,
} from "@/lib/mascot/physics-engine";

const DRAG_THRESHOLD_PX = 6;
const QUICK_TAP_MAX_MS = 650;
const POINTER_SAMPLE_WINDOW_MS = 130;
const MAX_POINTER_SAMPLES = 8;
const VISUAL_FALLBACK_WIDTH = 64;
const VISUAL_FALLBACK_HEIGHT = 70;

interface PointerSample {
  x: number;
  y: number;
  at: number;
}

interface ActivePointer {
  pointerId: number;
  startX: number;
  startY: number;
  startedAt: number;
  grabOffsetX: number;
  grabOffsetY: number;
  dragging: boolean;
  samples: PointerSample[];
}

interface RigRefs {
  svg: SVGSVGElement;
  body: Element | null;
  head: Element | null;
  eyes: Element | null;
  pupils: Element | null;
  facing: Element | null;
  leftLeg: Element | null;
  rightLeg: Element | null;
  leftArm: Element | null;
  rightArm: Element | null;
  antenna: Element | null;
  shadow: Element | null;
}

function useMediaQuery(query: string): boolean {
  const subscribe = useCallback((listener: () => void) => {
    if (typeof window.matchMedia !== "function") return () => undefined;
    const media = window.matchMedia(query);
    media.addEventListener?.("change", listener);
    return () => media.removeEventListener?.("change", listener);
  }, [query]);
  const getSnapshot = useCallback(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
    return window.matchMedia(query).matches;
  }, [query]);
  return useSyncExternalStore(subscribe, getSnapshot, () => false);
}

function sampleFromEvent(event: PointerEvent): PointerSample {
  return {
    x: Number.isFinite(event.clientX) ? event.clientX : 0,
    y: Number.isFinite(event.clientY) ? event.clientY : 0,
    at: typeof performance !== "undefined" ? performance.now() : Date.now(),
  };
}

function appendPointerSample(pointer: ActivePointer, sample: PointerSample): void {
  pointer.samples.push(sample);
  const cutoff = sample.at - POINTER_SAMPLE_WINDOW_MS;
  while (pointer.samples.length > 2 && pointer.samples[0].at < cutoff) pointer.samples.shift();
  while (pointer.samples.length > MAX_POINTER_SAMPLES) pointer.samples.shift();
}

function getPointerVelocity(samples: PointerSample[]): { vx: number; vy: number } {
  if (samples.length < 2) return { vx: 0, vy: 0 };
  const last = samples[samples.length - 1];
  const first = samples[0];
  const durationMs = last.at - first.at;
  if (!Number.isFinite(durationMs) || durationMs < 8) return { vx: 0, vy: 0 };
  const scale = 1_000 / durationMs;
  return {
    vx: (last.x - first.x) * scale,
    vy: (last.y - first.y) * scale,
  };
}

function setTransform(element: Element | null, value: string): void {
  if (element) element.setAttribute("transform", value);
}

function collectRigRefs(svg: SVGSVGElement): RigRefs {
  return {
    svg,
    body: svg.querySelector(".flowy-robot-body"),
    head: svg.querySelector(".flowy-head"),
    eyes: svg.querySelector(".flowy-eye-pair"),
    pupils: svg.querySelector(".flowy-pupils"),
    facing: svg.querySelector(".flowy-facing-rig"),
    leftLeg: svg.querySelector(".flowy-left-leg"),
    rightLeg: svg.querySelector(".flowy-right-leg"),
    leftArm: svg.querySelector(".flowy-left-arm"),
    rightArm: svg.querySelector(".flowy-right-arm"),
    antenna: svg.querySelector(".flowy-antenna-rig"),
    shadow: svg.querySelector(".flowy-floor-shadow"),
  };
}

function applyRigPose(
  root: HTMLDivElement,
  rig: RigRefs,
  state: FlowyPhysicsState,
  anchor: { x: number; y: number; floorY: number },
  behavior: FlowyBehaviorState,
  cursor: PointerSample | null,
): void {
  const dx = state.x - anchor.x;
  const dy = state.y - anchor.y;
  root.style.transform = `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0)`;

  const pose = getWalkPose(state);
  const walkBob = state.mode === "roaming" && state.pauseRemainingMs <= 0
    ? Math.abs(Math.sin(state.walkCycle * 2)) * 1.8
    : 0;
  const squashX = 1 + state.squashEnergy * 0.18;
  const squashY = 1 - state.squashEnergy * 0.18;
  setTransform(
    rig.body,
    `translate(80 91) rotate(${state.bodyTilt.toFixed(2)}) scale(${squashX.toFixed(3)} ${squashY.toFixed(3)}) translate(-80 -91) translate(0 ${walkBob.toFixed(2)})`,
  );
  const lookAroundProgress = state.pauseRemainingMs > 0
    ? 1 - state.pauseRemainingMs / 650
    : 0;
  const headTilt = behavior.mode === "thinking"
    ? -9
    : Math.sin(Math.max(0, Math.min(1, lookAroundProgress)) * Math.PI) * 8;
  setTransform(rig.head, `rotate(${headTilt.toFixed(2)} 80 67)`);
  const blinking = state.mode === "roaming" && state.pauseRemainingMs <= 500 && state.pauseRemainingMs > 390;
  setTransform(rig.eyes, blinking ? "translate(80 77) scale(1 0.12) translate(-80 -77)" : "");
  setTransform(rig.facing, state.facing === "left" ? "translate(160 0) scale(-1 1)" : "");
  const leftLegAngle = behavior.mode === "stomping" ? Math.sin(state.walkCycle) * 13 + 10 : pose.leftLegAngle;
  const rightLegAngle = behavior.mode === "stomping" ? -Math.sin(state.walkCycle) * 8 - 4 : pose.rightLegAngle;
  const leftArmAngle = behavior.mode === "stomping" ? -42
    : behavior.mode === "sulking" ? 52
      : behavior.mode === "thinking" ? 6
        : behavior.mode === "forgiven" ? -132
          : pose.leftArmAngle;
  const rightArmAngle = behavior.mode === "stomping" ? 42
    : behavior.mode === "sulking" ? -52
      : behavior.mode === "thinking" ? -72
        : behavior.mode === "forgiven" ? 6
          : pose.rightArmAngle;
  setTransform(rig.leftLeg, `translate(67 136) rotate(${leftLegAngle.toFixed(2)})`);
  setTransform(rig.rightLeg, `translate(93 136) rotate(${rightLegAngle.toFixed(2)})`);
  setTransform(rig.leftArm, `translate(48 91) rotate(${leftArmAngle.toFixed(2)})`);
  setTransform(rig.rightArm, `translate(112 91) scale(-1 1) rotate(${-rightArmAngle.toFixed(2)})`);
  const antennaAngle = state.mode === "dragging"
    ? Math.max(-18, Math.min(18, state.bodyTilt * -0.48))
    : Math.sin(state.walkCycle * 1.7) * 3.4;
  setTransform(rig.antenna, `rotate(${antennaAngle.toFixed(2)} 80 36)`);

  if (behavior.mode === "sulking" && cursor) {
    const lookX = state.width > 0 ? Math.max(-1, Math.min(1, (cursor.x - (state.x + state.width * 0.5)) / (state.width * 0.5))) : 0;
    const lookY = state.height > 0 ? Math.max(-1, Math.min(1, (cursor.y - (state.y + state.height * 0.37)) / (state.height * 0.32))) : 0;
    setTransform(rig.pupils, `translate(${(lookX * 2.6).toFixed(2)} ${(lookY * 2.2).toFixed(2)})`);
  } else if (behavior.mode === "thinking") {
    setTransform(rig.pupils, "translate(0 -2)");
  } else {
    setTransform(rig.pupils, "");
  }

  const altitude = Math.max(0, anchor.floorY - state.y);
  const shadowX = Math.max(0.34, 1 - altitude / 180);
  const shadowY = Math.max(0.5, 1 - altitude / 280);
  const shadowOpacity = Math.max(0.06, 0.36 - altitude / 380);
  const shadow = rig.shadow;
  if (shadow) {
    shadow.setAttribute("transform", `translate(80 169) scale(${shadowX.toFixed(3)} ${shadowY.toFixed(3)}) translate(-80 -169)`);
    shadow.setAttribute("opacity", shadowOpacity.toFixed(3));
  }
  rig.svg.setAttribute("data-flowy-altitude", altitude.toFixed(1));
}

export function FlowyPlayground() {
  const flowy = useFlowy();
  const { isReady, isEmergencyPage, isSnoozed, isOpen, safetyMode, setMood, say } = flowy;
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const prefersReducedMotion = useMediaQuery("(prefers-reduced-motion: reduce)");
  const stageRef = useRef<HTMLDivElement>(null);
  const physicsRef = useRef<FlowyPhysicsState | null>(null);
  const behaviorRef = useRef<FlowyBehaviorState>(INITIAL_FLOWY_BEHAVIOR_STATE);
  const headPatRef = useRef<HeadPatTracker | null>(null);
  const cursorRef = useRef<PointerSample | null>(null);
  const pointerRef = useRef<ActivePointer | null>(null);
  const suppressClickRef = useRef(false);
  const suppressClickTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const frameRef = useRef<number | null>(null);

  useEffect(() => {
    if (!isReady || isEmergencyPage || isSnoozed || safetyMode || prefersReducedMotion) return;
    const matchesThinkingInput = (target: EventTarget | null): target is HTMLElement => (
      target instanceof HTMLElement
      && target.matches('input[type="search"], [role="searchbox"], [role="combobox"], #flowy-helper-drawer input')
    );
    let focusedInput: HTMLElement | null = null;
    let blurTimer: number | undefined;
    const startThinking = (target: EventTarget | null) => {
      if (!matchesThinkingInput(target)) return;
      if (focusedInput === target) return;
      focusedInput = target;
      if (blurTimer !== undefined) window.clearTimeout(blurTimer);
      blurTimer = undefined;
      dispatchFlowyBehavior({ type: "thinking-start" });
      setMood("thinking");
    };
    const stopThinking = () => {
      if (!focusedInput) return;
      focusedInput = null;
      dispatchFlowyBehavior({ type: "thinking-stop" });
      setMood("idle");
    };
    const onFocusIn = (event: FocusEvent) => startThinking(event.target);
    const onInput = (event: Event) => {
      if (!matchesThinkingInput(event.target)) return;
      if (focusedInput === event.target) dispatchFlowyBehavior({ type: "thinking-start" });
      else startThinking(event.target);
    };
    const onFocusOut = (event: FocusEvent) => {
      if (!matchesThinkingInput(event.target)) return;
      blurTimer = window.setTimeout(() => {
        blurTimer = undefined;
        if (!matchesThinkingInput(document.activeElement)) stopThinking();
      }, 0);
    };
    document.addEventListener("focusin", onFocusIn);
    document.addEventListener("input", onInput);
    document.addEventListener("focusout", onFocusOut);
    return () => {
      document.removeEventListener("focusin", onFocusIn);
      document.removeEventListener("input", onInput);
      document.removeEventListener("focusout", onFocusOut);
      if (blurTimer !== undefined) window.clearTimeout(blurTimer);
      if (focusedInput) {
        dispatchFlowyBehavior({ type: "thinking-stop" });
      }
    };
  }, [isReady, isEmergencyPage, isSnoozed, safetyMode, prefersReducedMotion, setMood]);

  useEffect(() => () => {
    if (suppressClickTimerRef.current) clearTimeout(suppressClickTimerRef.current);
    if (frameRef.current !== null && typeof window !== "undefined") window.cancelAnimationFrame(frameRef.current);
  }, []);

  useEffect(() => {
    const outer = stageRef.current;
    if (!outer) return;
    const stage = outer.querySelector<HTMLDivElement>("[data-flowy-stage]");
    const launcher = outer.querySelector<HTMLButtonElement>('[data-testid="flowy-launcher"]');
    const svg = launcher?.querySelector<SVGSVGElement>("svg.flowy-launcher-character");
    if (!stage || !launcher || !svg) return;
    const rig = collectRigRefs(svg);
    let behavior = behaviorRef.current;
    stage.dataset.flowyBehavior = behavior.mode;
    const syncThinkingBulb = (state: FlowyBehaviorState) => {
      const value = isFlowyThinkingBulbReady(state) ? "true" : "false";
      if (stage.dataset.flowyThinkingBulb !== value) stage.dataset.flowyThinkingBulb = value;
      if (rig.svg.getAttribute("data-thinking-bulb") !== value) rig.svg.setAttribute("data-thinking-bulb", value);
    };
    syncThinkingBulb(behavior);

    const updateBehavior = (next: FlowyBehaviorState) => {
      const previous = behavior;
      behavior = next;
      behaviorRef.current = next;
      if (stage.dataset.flowyBehavior !== next.mode) stage.dataset.flowyBehavior = next.mode;
      syncThinkingBulb(next);
      if (previous.mode === next.mode) return;

      if (next.mode === "recovering") {
        setMood("dizzy_splat", 900);
        say("flowy.dizzy", 1_000);
      } else if (next.mode === "stomping") {
        setMood("grumpy_angry");
        say("flowy.grumpy", 2_200);
      } else if (next.mode === "sulking") {
        setMood("poker_face");
        say("flowy.poker", 1_200);
      } else if (next.mode === "forgiven") {
        setMood("blush_forgiven");
        say("flowy.forgive", 2_300);
      } else if (next.mode === "thinking") {
        setMood("thinking");
        say("flowy.thinking", 1_500);
      } else if (next.mode === "napping") {
        setMood("sleepy");
      } else if (next.mode === "exploring") {
        if (previous.mode === "sulking" || previous.mode === "forgiven") {
          setMood("happy", 1_200);
          say("flowy.sigh", 1_700);
        } else if (previous.mode === "napping") {
          setMood("surprised", 650);
        } else if (previous.mode === "thinking" || previous.mode === "skit") {
          setMood("idle");
        }
      }
    };

    const resetTransform = () => {
      stage.style.transform = "translate3d(0px, 0px, 0px)";
      svg.style.transform = "";
    };

    // Mobile remains anchored to its proven v0.8 dock, but still supports deliberate
    // touch dragging. Reduced-motion users keep click/tap access without physics.
    if (!isReady || isEmergencyPage || isSnoozed || isOpen || safetyMode || prefersReducedMotion) {
      resetTransform();
      physicsRef.current = null;
      pointerRef.current = null;
      headPatRef.current = null;
      if (isEmergencyPage || isSnoozed || safetyMode || prefersReducedMotion) {
        behavior = INITIAL_FLOWY_BEHAVIOR_STATE;
        behaviorRef.current = INITIAL_FLOWY_BEHAVIOR_STATE;
        stage.dataset.flowyBehavior = "exploring";
        syncThinkingBulb(INITIAL_FLOWY_BEHAVIOR_STATE);
      }
      return;
    }

    resetTransform();
    const rect = svg.getBoundingClientRect();
    const width = rect.width || VISUAL_FALLBACK_WIDTH;
    const height = rect.height || VISUAL_FALLBACK_HEIGHT;
    const anchor = {
      x: rect.left,
      y: rect.top,
      floorY: rect.top,
    };
    let physics = createPhysicsState({
      viewport: { width: window.innerWidth, height: window.innerHeight },
      x: anchor.x,
      y: anchor.y,
      width,
      height,
    });
    physicsRef.current = physics;
    pointerRef.current = null;
    let previousTime: number | null = null;
    let running = false;
    let mobilePhysicsActive = false;

    const readViewport = () => ({ width: window.innerWidth, height: window.innerHeight });
    const runFrame = (time: number) => {
      frameRef.current = null;
      if (!running) return;
      if (document.hidden) {
        running = false;
        previousTime = null;
        return;
      }
      if (
        stage.dataset.flowyAutoDark === "flight"
        || stage.dataset.flowyAutoDark === "tap"
        || stage.dataset.flowyScroll === "jetpack"
        || stage.dataset.flowyScroll === "landing"
      ) {
        previousTime = null;
        frameRef.current = window.requestAnimationFrame(runFrame);
        return;
      }
      const dt = previousTime === null ? 0 : clampFrameDelta(time - previousTime);
      previousTime = time;
      const pointer = pointerRef.current;
      if (pointer?.dragging) {
        physicsRef.current = physics;
        applyRigPose(stage, rig, physics, anchor, behavior, cursorRef.current);
      } else {
        updateBehavior(advanceFlowyBehavior(behavior, dt));
        const previousPhysics = physics;
        if (behavior.mode === "stomping" && behavior.targetX !== null && physics.mode === "roaming" && dt > 0) {
          const distance = behavior.targetX - physics.x;
          const direction = Math.sign(distance);
          const step = Math.min(Math.abs(distance), dt * 0.105);
          physics = {
            ...physics,
            x: physics.x + direction * step,
            facing: direction < 0 ? "left" : "right",
            walkCycle: (physics.walkCycle + dt * 0.012) % (Math.PI * 2),
            bodyTilt: direction * 5,
            pauseRemainingMs: 0,
          };
          if (Math.abs(behavior.targetX - physics.x) < 1) {
            physics.x = behavior.targetX;
            updateBehavior(transitionFlowyBehavior(behavior, { type: "corner-reached" }));
          }
        } else {
          const stationary = ["recovering", "sulking", "forgiven", "thinking", "napping", "skit"].includes(behavior.mode)
            && physics.mode === "roaming";
          const input = stationary
            ? { ...physics, pauseRemainingMs: Math.max(dt, 1) }
            : physics;
          const result = stepPhysics(input, dt, readViewport());
          physics = stationary
            ? { ...result.state, x: previousPhysics.x, y: previousPhysics.y, facing: previousPhysics.facing, bodyTilt: 0, pauseRemainingMs: 1 }
            : result.state;

          if (result.landed && behavior.mode === "exploring") {
            updateBehavior(transitionFlowyBehavior(behavior, {
              type: "tossed",
              x: physics.x,
              viewportWidth: window.innerWidth,
              characterWidth: width,
            }));
            if (!isDesktop) {
              physics = createPhysicsState({
                viewport: readViewport(),
                x: anchor.x,
                y: anchor.y,
                width,
                height,
              });
              physicsRef.current = physics;
              stage.style.transform = "translate3d(0px, 0px, 0px)";
            }
          } else if (
            behavior.mode === "exploring"
            && result.state.pauseRemainingMs > 0
            && previousPhysics.pauseRemainingMs <= 0
            && !result.landed
          ) {
            updateBehavior(transitionFlowyBehavior(behavior, { type: "thinking-start" }));
          }
        }

        physicsRef.current = physics;
        if (mobilePhysicsActive && !isDesktop && behavior.mode === "exploring" && physics.mode === "roaming") {
          physics = createPhysicsState({
            viewport: readViewport(),
            x: anchor.x,
            y: anchor.y,
            width,
            height,
            facing: "left",
          });
          physicsRef.current = physics;
          stage.style.transform = "translate3d(0px, 0px, 0px)";
          applyRigPose(stage, rig, physics, anchor, behavior, cursorRef.current);
          mobilePhysicsActive = false;
          running = false;
          previousTime = null;
          return;
        }
        applyRigPose(stage, rig, physics, anchor, behavior, cursorRef.current);
      }
      frameRef.current = window.requestAnimationFrame(runFrame);
    };
    const startLoop = () => {
      if (running) return;
      running = true;
      previousTime = null;
      frameRef.current = window.requestAnimationFrame(runFrame);
    };
    const stopLoop = () => {
      running = false;
      if (frameRef.current !== null) window.cancelAnimationFrame(frameRef.current);
      frameRef.current = null;
      previousTime = null;
    };
    if (isDesktop) startLoop();

    const clearSuppressedClick = () => {
      suppressClickRef.current = true;
      if (suppressClickTimerRef.current) clearTimeout(suppressClickTimerRef.current);
      suppressClickTimerRef.current = setTimeout(() => {
        suppressClickRef.current = false;
        suppressClickTimerRef.current = null;
      }, 450);
    };
    const onClickCapture = (event: MouseEvent) => {
      if (!suppressClickRef.current) return;
      suppressClickRef.current = false;
      if (suppressClickTimerRef.current) clearTimeout(suppressClickTimerRef.current);
      suppressClickTimerRef.current = null;
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
    };
    const onPointerDown = (event: PointerEvent) => {
      if (event.button !== 0 || ("isPrimary" in event && !event.isPrimary)) return;
      const now = typeof performance !== "undefined" ? performance.now() : Date.now();
      const sample = sampleFromEvent(event);
      headPatRef.current = null;
      cursorRef.current = sample;
      pointerRef.current = {
        pointerId: event.pointerId,
        startX: sample.x,
        startY: sample.y,
        startedAt: now,
        grabOffsetX: 0,
        grabOffsetY: 0,
        dragging: false,
        samples: [sample],
      };
    };
    const onPointerMove = (event: PointerEvent) => {
      const sample = sampleFromEvent(event);
      cursorRef.current = sample;
      const pointer = pointerRef.current;
      if (!pointer) {
        const rect = svg.getBoundingClientRect();
        const insideHead = rect.width > 0 && rect.height > 0
          && sample.x >= rect.left + rect.width * 0.22
          && sample.x <= rect.left + rect.width * 0.78
          && sample.y >= rect.top + rect.height * 0.16
          && sample.y <= rect.top + rect.height * 0.62;
        const petting = trackFlowyHeadPat(headPatRef.current, {
          x: sample.x,
          y: sample.y,
          at: sample.at,
          insideHead,
        });
        headPatRef.current = petting.tracker;
        if (petting.triggered) updateBehavior(transitionFlowyBehavior(behavior, { type: "pet" }));
        return;
      }
      if (pointer.pointerId !== event.pointerId) return;
      appendPointerSample(pointer, sample);
      const dx = sample.x - pointer.startX;
      const dy = sample.y - pointer.startY;
      if (!pointer.dragging && Math.hypot(dx, dy) >= DRAG_THRESHOLD_PX) {
        const current = physicsRef.current;
        if (!current) return;
        pointer.dragging = true;
        pointer.grabOffsetX = pointer.startX - current.x;
        pointer.grabOffsetY = pointer.startY - current.y;
        physics = { ...current, mode: "dragging", vx: 0, vy: 0 };
        physicsRef.current = physics;
        setMood("panic_drag");
        say("flowy.dragged", 1_500);
        try {
          launcher.setPointerCapture?.(event.pointerId);
        } catch {
          // Pointer capture is optional in test browsers and older WebViews.
        }
      }
      if (!pointer.dragging) return;
      event.preventDefault();
      const velocity = getPointerVelocity(pointer.samples);
      physics = dragPhysicsTo(
        physicsRef.current ?? physics,
        sample.x - pointer.grabOffsetX,
        sample.y - pointer.grabOffsetY,
        velocity.vx,
        readViewport(),
      );
      physicsRef.current = physics;
      applyRigPose(stage, rig, physics, anchor, behavior, cursorRef.current);
    };
    const onPointerUp = (event: PointerEvent) => {
      const pointer = pointerRef.current;
      if (!pointer || pointer.pointerId !== event.pointerId) return;
      const sample = sampleFromEvent(event);
      appendPointerSample(pointer, sample);
      pointerRef.current = null;
      const heldMs = sample.at - pointer.startedAt;
      if (pointer.dragging) {
        clearSuppressedClick();
        physics = releasePhysics(physicsRef.current ?? physics, getPointerVelocity(pointer.samples));
        physicsRef.current = physics;
        if (!isDesktop) {
          mobilePhysicsActive = true;
          startLoop();
        }
      } else if (heldMs > QUICK_TAP_MAX_MS) {
        // Long stationary holds are neither a tap nor a drag; keep the helper closed.
        clearSuppressedClick();
      }
      try {
        if (launcher.hasPointerCapture?.(event.pointerId)) launcher.releasePointerCapture(event.pointerId);
      } catch {
        // Ignore stale pointer capture during cancellation/unmount.
      }
    };
    const onPointerCancel = (event: PointerEvent) => {
      const pointer = pointerRef.current;
      if (!pointer || pointer.pointerId !== event.pointerId) return;
      pointerRef.current = null;
      if (pointer.dragging) {
        clearSuppressedClick();
        physics = releasePhysics(physicsRef.current ?? physics, { vx: 0, vy: 0 });
        physicsRef.current = physics;
        if (!isDesktop) {
          mobilePhysicsActive = true;
          startLoop();
        }
      }
    };
    const onResize = () => {
      if (pointerRef.current?.dragging) clearSuppressedClick();
      pointerRef.current = null;
      stage.style.transform = "translate3d(0px, 0px, 0px)";
      const resizedRect = svg.getBoundingClientRect();
      anchor.x = resizedRect.left;
      anchor.y = resizedRect.top;
      anchor.floorY = resizedRect.top;
      physics = createPhysicsState({
        viewport: readViewport(),
        x: anchor.x,
        y: anchor.y,
        width,
        height,
      });
      if (behavior.mode === "stomping" && behavior.targetX !== null) {
        behavior = { ...behavior, targetX: Math.min(window.innerWidth - width - 12, Math.max(12, behavior.targetX)) };
        behaviorRef.current = behavior;
      }
      physicsRef.current = physics;
      previousTime = null;
      if (isDesktop) startLoop();
      else stopLoop();
    };

    const onBehaviorAction = (action: FlowyBehaviorAction) => {
      if (safetyMode) return;
      updateBehavior(transitionFlowyBehavior(behavior, action));
    };
    const unsubscribeBehavior = subscribeToFlowyBehavior(onBehaviorAction);
    const onVisibilityChange = () => {
      if (document.hidden) {
        if (pointerRef.current?.dragging) {
          pointerRef.current = null;
          physics = releasePhysics(physicsRef.current ?? physics, { vx: 0, vy: 0 });
          physicsRef.current = physics;
          mobilePhysicsActive = !isDesktop;
        }
        stopLoop();
      } else if (isDesktop || mobilePhysicsActive) {
        startLoop();
      }
    };

    launcher.addEventListener("pointerdown", onPointerDown);
    launcher.addEventListener("click", onClickCapture, true);
    window.addEventListener("pointermove", onPointerMove, { passive: false });
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerCancel);
    window.addEventListener("resize", onResize);
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      stopLoop();
      pointerRef.current = null;
      stage.style.transform = "translate3d(0px, 0px, 0px)";
      launcher.removeEventListener("pointerdown", onPointerDown);
      launcher.removeEventListener("click", onClickCapture, true);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerCancel);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      unsubscribeBehavior();
    };
  }, [isReady, isEmergencyPage, isSnoozed, isOpen, safetyMode, isDesktop, prefersReducedMotion, setMood, say]);

  if (!isReady || isEmergencyPage) return null;

  return (
    <div
      ref={stageRef}
      className="flowy-playground fixed inset-0 z-40 pointer-events-none"
      data-testid="flowy-playground"
      aria-label={undefined}
      style={{ pointerEvents: "none" }}
    >
      <FlowyStage />
    </div>
  );
}
