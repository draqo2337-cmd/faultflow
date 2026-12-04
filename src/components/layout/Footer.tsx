import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { REPORT_ISSUE_URL, SITE_NAME, SITE_VERSION, VERIFICATION_TODO_URL } from "@/lib/site";

const FOOTER_LINKS = [
  { href: "/diagnose", label: "Browse diagnostics" },
  { href: "/fix-or-replace", label: "Fix or replace?" },
  { href: "/how-it-works", label: "How it works" },
];

/**
 * Shared footer with the standing safety & estimate disclaimers required by
 * the blueprint (§15: physical-safety liability messaging on every page).
 *
 * `"use cache"` lets the prerendered year stay static (Cache Components
 * forbids reading `new Date()` inline) while still refreshing periodically.
 */
export async function Footer() {
  "use cache";
  const year = new Date().getFullYear();

  return (
    <footer className="mt-16 border-t border-line bg-canvas-muted print:hidden">
      <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6">
        <div className="grid gap-8 md:grid-cols-[minmax(0,1fr)_auto]">
          <div>
            <p className="text-sm font-semibold text-ink">{SITE_NAME}</p>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-ink-soft">
              FaultFlow provides general troubleshooting guidance for informational
              purposes only and is not professional repair advice. Always follow the
              manufacturer&rsquo;s safety instructions, and use a licensed
              professional for gas, sealed refrigerant, or mains-voltage work. Cost
              figures are technical estimates, not quotes.
            </p>
          </div>
          <nav aria-label="Footer" className="text-sm">
            <ul className="grid gap-2 sm:grid-cols-2 md:grid-cols-1">
              {FOOTER_LINKS.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="inline-flex min-h-[32px] items-center text-ink-soft hover:text-primary-700">
                    {link.label}
                  </Link>
                </li>
              ))}
              <li>
                <a
                  href={VERIFICATION_TODO_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[32px] items-center gap-1 text-ink-soft hover:text-primary-700"
                >
                  Verification checklist <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" />
                </a>
              </li>
              <li>
                <a
                  href={REPORT_ISSUE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[32px] items-center gap-1 text-ink-soft hover:text-primary-700"
                >
                  Report a content issue <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" />
                </a>
              </li>
            </ul>
          </nav>
        </div>
        <div className="mt-8 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4 text-xs text-ink-soft">
          <p>
            &copy; {year} {SITE_NAME}. Community fix rates are shown only after a
            minimum number of verified reports.
          </p>
          <p className="font-mono">v{SITE_VERSION}</p>
        </div>
      </div>
    </footer>
  );
}
