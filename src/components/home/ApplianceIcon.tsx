import type { ReactNode } from "react";
import type { CatalogAppliance } from "@/types/catalog";

const ICONS: Record<CatalogAppliance, ReactNode> = {
  "washing-machine": (
    <>
      <rect x="11" y="7" width="42" height="50" rx="6" />
      <path d="M12 20h40" />
      <circle cx="19" cy="13.5" r="1.5" />
      <circle cx="25" cy="13.5" r="1.5" />
      <circle cx="44" cy="13.5" r="3" />
      <circle cx="32" cy="39" r="12" />
      <path d="M23 43c3-7 15-10 19-3" />
    </>
  ),
  dishwasher: (
    <>
      <rect x="10" y="8" width="44" height="48" rx="5" />
      <path d="M11 19h42M17 26h30M17 31h30M18 37h28M20 43h24M23 49h18" />
      <circle cx="47" cy="13.5" r="1.5" />
    </>
  ),
  refrigerator: (
    <>
      <rect x="16" y="6" width="32" height="52" rx="5" />
      <path d="M16 30h32M40 15v8M40 37v11" />
      <path d="M22 12v12M22 36v16" opacity=".3" />
    </>
  ),
  dryer: (
    <>
      <rect x="13" y="7" width="38" height="50" rx="5" />
      <path d="M14 22h36" />
      <rect x="19" y="12" width="15" height="5" rx="2" />
      <circle cx="43" cy="14.5" r="2.5" />
      <rect x="19" y="28" width="26" height="6" rx="2" />
      <path d="M21 31h22M22 39h20M24 44h16M26 49h12" />
      <path d="M22 54h20" />
    </>
  ),
  "oven-range": (
    <>
      <rect x="10" y="8" width="44" height="48" rx="5" />
      <path d="M11 22h42M16 28h32v21H16z" />
      <circle cx="19" cy="15" r="2.2" />
      <circle cx="32" cy="15" r="2.2" />
      <circle cx="45" cy="15" r="2.2" />
      <path d="M22 34h20M22 40h20M22 46h20" opacity=".55" />
    </>
  ),
  microwave: (
    <>
      <rect x="7" y="17" width="50" height="31" rx="5" />
      <rect x="12" y="22" width="31" height="21" rx="2" />
      <path d="M47 23v19" />
      <circle cx="51.5" cy="25" r="1.5" />
      <circle cx="51.5" cy="31" r="1.5" />
      <circle cx="51.5" cy="37" r="1.5" />
      <path d="M17 39c4-7 15-10 22-4" />
    </>
  ),
  "air-conditioner": (
    <>
      <rect x="8" y="13" width="48" height="30" rx="6" />
      <path d="M15 22h34M15 27h34M17 32h30M20 37h24" />
      <path d="M20 48c1 4 4 6 7 6M32 46v10M44 48c-1 4-4 6-7 6" />
      <circle cx="49" cy="18" r="1.5" />
    </>
  ),
  "small-appliances": (
    <>
      <path d="M8 27h25v25H8zM12 21h17v6M14 33v6M20 33v6M26 33v6M13 52v4M28 52v4" />
      <path d="M41 27h13l-2 26H43zM42 27c0-6 3-10 7-10s7 4 7 10M48 17v-4M54 34h4" />
      <path d="M45 43c2 2 5 2 7 0" />
    </>
  ),
};

/** Tiny category illustrations drawn as inline SVG so they stay sharp and offline-friendly. */
export function ApplianceIcon({ category, className = "" }: { category: CatalogAppliance; className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 64 64"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {ICONS[category]}
    </svg>
  );
}
