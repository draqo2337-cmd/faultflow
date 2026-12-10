import Link from "next/link";
import { SITE_NAME } from "@/lib/site";
import { TranslatedText } from "@/lib/i18n/i18n-context";
import { PrivacySettingsButton } from "@/components/layout/PrivacySettingsButton";
import type { MessageKey } from "@/lib/i18n/messages/en";

const FOOTER_LINKS: readonly { href: string; key: MessageKey }[] = [
  { href: "/diagnose", key: "footer.browse" },
  { href: "/fix-or-replace", key: "footer.fixReplace" },
  { href: "/how-it-works", key: "footer.howItWorks" },
  { href: "/about", key: "footer.about" },
  { href: "/contact", key: "footer.contact" },
  { href: "/contact#contact-form", key: "footer.report" },
  { href: "/privacy-policy", key: "footer.privacy" },
  { href: "/terms", key: "footer.terms" },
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
              <TranslatedText id="footer.disclaimer" />
            </p>
          </div>
          <nav aria-label="Footer" className="text-sm">
            <ul className="grid gap-2 sm:grid-cols-2 md:grid-cols-1">
              {FOOTER_LINKS.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="inline-flex min-h-[44px] items-center text-ink-soft hover:text-primary-700">
                    <TranslatedText id={link.key} />
                  </Link>
                </li>
              ))}
              <li><PrivacySettingsButton /></li>
            </ul>
          </nav>
        </div>
        <div className="mt-8 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4 text-xs text-ink-soft">
          <p>&copy; {year} {SITE_NAME}. <TranslatedText id="footer.community" /></p>
        </div>
      </div>
    </footer>
  );
}
