"use client";

import { FlowyCharacter } from "@/components/mascot/FlowyCharacter";
import { useFlowy } from "@/components/mascot/FlowyProvider";

export function FlowyDarkModeOverlay() {
  const flowy = useFlowy();
  if (!flowy.isDarkModeRevealActive || flowy.isEmergencyPage || flowy.isSnoozed) return null;

  return (
    <div
      className="flowy-dark-mode-overlay"
      data-testid="flowy-dark-mode-overlay"
      data-duration-ms="750"
      aria-hidden="true"
      style={{ pointerEvents: "none" }}
    >
      <div className="flowy-dark-blackout" />
      <div className="flowy-dark-scene">
        <span className="flowy-dark-flashlight-beam" />
        <FlowyCharacter
          className="flowy-dark-character"
          mood="flashlight"
          prop="flashlight"
          size="md"
          decorative
        />
        <div className="flowy-dark-switch-wrap">
          <svg className="flowy-dark-switch" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 80" focusable="false">
            <rect x="8" y="5" width="48" height="70" rx="9" fill="#f8fafc" stroke="#0f172a" strokeWidth="4" />
            <rect x="19" y="16" width="26" height="48" rx="12" fill="#e2e8f0" stroke="#64748b" strokeWidth="3" />
            <g className="flowy-dark-switch-lever">
              <circle cx="32" cy="49" r="8" fill="#facc15" stroke="#854d0e" strokeWidth="3" />
              <path d="M32 48V30" stroke="#334155" strokeWidth="6" strokeLinecap="round" />
              <path d="M32 30V25" stroke="#fef3c7" strokeWidth="2" strokeLinecap="round" />
            </g>
          </svg>
          <span className="flowy-dark-switch-click">click!</span>
        </div>
      </div>
      <div className="flowy-dark-radial-reveal" />
    </div>
  );
}
