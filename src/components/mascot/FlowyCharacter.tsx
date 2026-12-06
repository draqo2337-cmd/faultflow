import type { FlowyMood, FlowyProp, FlowySize } from "@/lib/mascot/flowy-state";

export interface FlowyCharacterProps {
  mood?: FlowyMood;
  prop?: FlowyProp;
  size?: FlowySize;
  className?: string;
  label?: string;
  decorative?: boolean;
}

const DIMENSIONS: Record<FlowySize, number> = { sm: 64, md: 96, lg: 144 };

function CharacterProp({ prop }: { prop: FlowyProp }) {
  if (prop === "none") return null;

  return (
    <g className={`flowy-prop flowy-prop-${prop}`} data-flowy-prop={prop} aria-hidden="true">
      {prop === "wrench" && (
        <g transform="translate(111 115) rotate(-34)">
          <path d="M0 3 20 23" fill="none" stroke="#64748b" strokeWidth="10" strokeLinecap="round" />
          <path d="M0 3 20 23" fill="none" stroke="#e2e8f0" strokeWidth="5" strokeLinecap="round" />
          <path d="M-7-5a10 10 0 0 0 12 12L1 11 7 17l4-4a10 10 0 0 0 12-12l-6 6-6-6 6-6A10 10 0 0 0 5-1L1 3Z" fill="#cbd5e1" stroke="#334155" strokeWidth="2.4" strokeLinejoin="round" />
        </g>
      )}
      {prop === "goggles" && (
        <g className="flowy-goggles" transform="translate(0 -1)">
          <path d="M49 64h10m32 0h10" stroke="#facc15" strokeWidth="4" strokeLinecap="round" />
          <rect x="58" y="57" width="17" height="15" rx="6" fill="#fef08a" fillOpacity=".42" stroke="#eab308" strokeWidth="3" />
          <rect x="84" y="57" width="17" height="15" rx="6" fill="#fef08a" fillOpacity=".42" stroke="#eab308" strokeWidth="3" />
          <path d="M75 63h9" stroke="#eab308" strokeWidth="3" />
        </g>
      )}
      {prop === "flashlight" && (
        <g className="flowy-flashlight" transform="translate(117 100) rotate(-22)">
          <path d="m-3 0 21-10 8 17L5 17Z" fill="#fbbf24" fillOpacity=".16" />
          <rect x="-5" y="1" width="21" height="12" rx="4" fill="#facc15" stroke="#854d0e" strokeWidth="2.5" />
          <path d="M12 3h5v8h-5" fill="#fef3c7" stroke="#854d0e" strokeWidth="2" />
          <path d="M-1 4v6" stroke="#fff7cc" strokeWidth="2" strokeLinecap="round" />
        </g>
      )}
      {prop === "magnifier" && (
        <g className="flowy-magnifier" transform="translate(121 105) rotate(-20)">
          <path d="m-3 22 13 16" stroke="#854d0e" strokeWidth="8" strokeLinecap="round" />
          <path d="m-3 22 13 16" stroke="#facc15" strokeWidth="4" strokeLinecap="round" />
          <circle cx="-3" cy="8" r="15" fill="#bae6fd" fillOpacity=".46" stroke="#facc15" strokeWidth="5" />
          <path d="M-10 1a10 10 0 0 1 10-5" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
        </g>
      )}
    </g>
  );
}

function Face({ mood }: { mood: FlowyMood }) {
  if (mood === "sleepy") {
    return (
      <g className="flowy-face flowy-face-sleepy" fill="none" stroke="#67e8f9" strokeWidth="4" strokeLinecap="round">
        <path d="M59 91q7 7 14 0M86 91q7 7 14 0" />
        <path d="M76 105q5 3 10 0" strokeWidth="3" />
      </g>
    );
  }

  if (mood === "surprised") {
    return (
      <g className="flowy-face flowy-face-surprised" fill="#22d3ee">
        <ellipse cx="65" cy="89" rx="5.5" ry="8" />
        <ellipse cx="91" cy="89" rx="5.5" ry="8" />
        <ellipse cx="78" cy="104" rx="4" ry="5" fill="none" stroke="#67e8f9" strokeWidth="3" />
      </g>
    );
  }

  if (mood === "serious") {
    return (
      <g className="flowy-face flowy-face-serious" fill="none" stroke="#67e8f9" strokeWidth="4" strokeLinecap="round">
        <path d="m59 86 14 3M85 89l14-3M73 105q5-2 10 0" />
      </g>
    );
  }

  if (mood === "dizzy") {
    return (
      <g className="flowy-face flowy-face-dizzy" fill="none" stroke="#67e8f9" strokeWidth="3.5" strokeLinecap="round">
        <path d="M62 89c-5-7 6-11 9-4 3 7-6 10-8 4m34 0c-5-7 6-11 9-4 3 7-6 10-8 4" />
        <path d="M73 105q5-3 10 0" />
      </g>
    );
  }

  if (mood === "happy" || mood === "celebrate") {
    return (
      <g className={`flowy-face flowy-face-${mood}`} fill="none" stroke="#67e8f9" strokeWidth="4" strokeLinecap="round">
        <path d="M58 91q7-9 14 0M84 91q7-9 14 0M72 103q6 8 12 0" />
      </g>
    );
  }

  if (mood === "detective") {
    return (
      <g className="flowy-face flowy-face-detective" fill="#22d3ee">
        <circle cx="65" cy="89" r="5" />
        <path d="M85 87h15" stroke="#67e8f9" strokeWidth="4" strokeLinecap="round" />
        <path d="M73 104q5 4 10 0" fill="none" stroke="#67e8f9" strokeWidth="3" strokeLinecap="round" />
      </g>
    );
  }

  if (mood === "idle") {
    return (
      <g className="flowy-face flowy-face-idle" fill="#22d3ee">
        <ellipse cx="65" cy="89" rx="4.5" ry="6" />
        <ellipse cx="91" cy="89" rx="4.5" ry="6" />
        <path d="M74 103q4 4 8 0" fill="none" stroke="#67e8f9" strokeWidth="3" strokeLinecap="round" />
      </g>
    );
  }

  return (
    <g className="flowy-face flowy-face-flashlight" fill="#22d3ee">
      <ellipse cx="65" cy="89" rx="4.5" ry="6" />
      <ellipse cx="91" cy="89" rx="4.5" ry="6" />
      <path d="M74 103q4 4 8 0" fill="none" stroke="#67e8f9" strokeWidth="3" strokeLinecap="round" />
    </g>
  );
}

export function FlowyCharacter({
  mood = "idle",
  prop = "none",
  size = "md",
  className = "",
  label = "Flowy, friendly appliance repair robot",
  decorative = false,
}: FlowyCharacterProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 160 176"
      width={DIMENSIONS[size]}
      height={DIMENSIONS[size]}
      className={`flowy-character ${className}`.trim()}
      data-mood={mood}
      data-prop={prop}
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : label}
      aria-hidden={decorative ? true : undefined}
      focusable="false"
    >
      <g className="flowy-antenna">
        <path d="M80 35V18" fill="none" stroke="#0f172a" strokeWidth="6" strokeLinecap="round" />
        <path d="M80 31V18" fill="none" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" />
        <circle className="flowy-antenna-tip" cx="80" cy="14" r="7" fill="#22d3ee" stroke="#0f172a" strokeWidth="3" />
        <path d="M77 12q3-4 6 0" fill="none" stroke="#cffafe" strokeWidth="2" strokeLinecap="round" />
      </g>

      <g className="flowy-robot-body">
        <path d="M48 137 44 156q-1 6 5 7h17q6-1 5-7l-2-18m29 0-2 18q-1 6 5 7h17q6-1 5-7l-4-19" fill="#e2e8f0" stroke="#0f172a" strokeWidth="4" strokeLinejoin="round" />
        <path d="M51 146h14m31 0h14" stroke="#94a3b8" strokeWidth="3" strokeLinecap="round" />
        <path d="M49 91q-15 1-19 15l-5 17q-2 7 4 9 6 2 9-5l7-14m70-22q15 1 19 15l5 17q2 7-4 9-6 2-9-5l-7-14" fill="#f8fafc" stroke="#0f172a" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M29 122q-5 1-6 5m108-5q5 1 6 5" fill="none" stroke="#64748b" strokeWidth="3" strokeLinecap="round" />
        <rect x="38" y="35" width="84" height="105" rx="31" fill="#f8fafc" stroke="#0f172a" strokeWidth="5" />
        <path d="M48 129q32 14 64 0" fill="none" stroke="#cbd5e1" strokeWidth="2" />
        <rect x="48" y="67" width="64" height="52" rx="17" fill="#111827" stroke="#334155" strokeWidth="3" />
        <path d="M55 74q10-7 19-3" fill="none" stroke="#64748b" strokeWidth="2" strokeLinecap="round" />
        <Face mood={mood} />
        <circle cx="80" cy="130" r="4" fill="#22d3ee" stroke="#0f172a" strokeWidth="2" />
        <path d="M72 130h16" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" />
      </g>

      <CharacterProp prop={prop} />
    </svg>
  );
}
