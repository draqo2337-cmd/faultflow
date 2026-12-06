import type { Metadata } from "next";
import Link from "next/link";
import { socialMetadata } from "@/lib/seo/social";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How FaultFlow handles vote and repair-cost reports, browser storage, contact messages, and privacy requests.",
  alternates: { canonical: "/privacy-policy" },
  ...socialMetadata({
    path: "/privacy-policy",
    title: "Privacy Policy | FaultFlow",
    description: "How FaultFlow handles vote and repair-cost reports, browser storage, contact messages, and privacy requests.",
  }),
};

export default function PrivacyPolicyPage() {
  return (
    <article className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-6">
      <header>
        <p className="text-sm font-semibold text-primary-700">Privacy</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">Privacy Policy</h1>
        <p className="mt-3 text-sm text-ink-soft">Last updated: December 6, 2026</p>
        <p className="mt-4 max-w-3xl leading-7 text-ink-soft">This policy explains the information FaultFlow processes when you browse the site, submit a community report, or use the contact form. FaultFlow does not require an account.</p>
      </header>

      <div className="mt-8 space-y-8 leading-7 text-ink-soft">
        <section aria-labelledby="privacy-votes">
          <h2 id="privacy-votes" className="text-xl font-semibold text-ink">Community votes and duplicate prevention</h2>
          <p className="mt-2">When you vote on a diagnostic result, FaultFlow sets a first-party, HttpOnly cookie named <code className="rounded bg-canvas-muted px-1">faultflow_voter</code> with a random token. It is configured to last up to one year and is used to discourage repeat reports for the same resolution. The token is not an account or a name.</p>
          <p className="mt-2">The application stores a salted, one-way hash for vote deduplication, together with the resolution and report. If the cookie is unavailable, a salted hash derived from the network address and user-agent is used as a fallback. Rate limiting also uses a salted network hash held in process memory; it is not saved with contact messages. FaultFlow&rsquo;s application tables do not store raw IP addresses, though the hosting provider may process routine network logs under its own terms.</p>
          <p className="mt-2">Percentages are hidden until at least 15 deduplicated community reports exist for a resolution. Deduplication does not mean that a technician inspected or verified a repair. Reports are self-reported, and aggregated results are not guarantees.</p>
        </section>

        <section aria-labelledby="privacy-repair-cost">
          <h2 id="privacy-repair-cost" className="text-xl font-semibold text-ink">Repair-cost reports and duplicate prevention</h2>
          <p className="mt-2">If you submit a repair-cost report, FaultFlow stores the appliance type, optional brand and error code, repair category, broad city, country, currency, amount, whether the work was DIY or professional, and the submission time. The form has no name, email, phone, street address, postcode, or IP-address field. Please enter a city only and do not put personal details in that field. The application database does not store a raw IP address with the report; the hosting provider may process routine network logs under its own terms.</p>
          <p className="mt-2">To discourage repeat reports, FaultFlow uses the <code className="rounded bg-canvas-muted px-1">faultflow_voter</code> token described above when available and stores a salted, one-way hash scoped to the appliance, repair category, country, and city. If the cookie is unavailable, the hash is derived from a salted network key based on the network address and user-agent. A salted network hash is also used for rate limiting in process memory. These hashes are not account names, but they are used as pseudonymous duplicate-prevention data.</p>
          <p className="mt-2">Repair-cost records have no automatic expiry configured and remain in the application database until removed by the site operator. FaultFlow displays aggregates rather than report-level records. When fewer than five reports exist, the count and an early-data warning may be shown, but median, lowest, and highest prices are withheld. Reports are self-reported observations, not verified quotes.</p>
          <p className="mt-2">To request access to, correction of, or deletion of a report, use the <Link href="/contact" className="font-semibold text-primary-700 underline underline-offset-2">contact form</Link> and select General Feedback. Since reports are not linked to an account or direct contact details, include the city, appliance, repair category, and approximate date if you know them; FaultFlow may be unable to locate a report without enough detail.</p>
        </section>

        <section aria-labelledby="privacy-local-storage">
          <h2 id="privacy-local-storage" className="text-xl font-semibold text-ink">Browser storage and localStorage</h2>
          <p className="mt-2">FaultFlow uses browser localStorage for your display theme, selected market, consent/preferences state, the dismissal of this notice, and (if you use My Appliances) appliance nicknames, brand, appliance type, model number, purchase date, and maintenance-task dates. My Appliances data stays in that browser unless you choose to export it; it is not sent to FaultFlow by using that tool. Browser storage is device-specific and can be cleared in your browser settings.</p>
          <p className="mt-2">The privacy notice dismissal is stored under <code className="rounded bg-canvas-muted px-1">faultflow:privacy-notice-dismissed:v1</code>. Theme, market, and appliance records are kept under separate FaultFlow keys. The vote cookie described above is a cookie, not localStorage.</p>
        </section>

        <section aria-labelledby="privacy-analytics">
          <h2 id="privacy-analytics" className="text-xl font-semibold text-ink">Analytics and advertising</h2>
          <p className="mt-2">Advertising is disabled by default. No analytics script loads unless the site operator configures an analytics domain. When configured, FaultFlow loads Plausible&rsquo;s cookieless, aggregate analytics script; it is not used to build advertising profiles. The deployment operator and hosting provider may process technical logs needed to operate and protect the service.</p>
        </section>

        <section aria-labelledby="privacy-contact">
          <h2 id="privacy-contact" className="text-xl font-semibold text-ink">Contact messages</h2>
          <p className="mt-2">If you send feedback, the category, message, and any optional name, email, appliance brand, model or code, and page path are saved in the application database so maintainers can review the request and, where appropriate, follow up. The form does not store your IP address or send an automatic email. Please do not include serial numbers, passwords, addresses, or other sensitive information.</p>
          <p className="mt-2">Messages are kept for as long as reasonably needed to review, respond to, and improve the service, subject to applicable legal obligations. You may request access, correction, or deletion of a message. The contact form has basic rate limiting and spam controls.</p>
        </section>

        <section aria-labelledby="privacy-rights">
          <h2 id="privacy-rights" className="text-xl font-semibold text-ink">Your privacy rights</h2>
          <p className="mt-2">Depending on where you live and the applicable law—including the GDPR and UK GDPR, ePrivacy/PECR rules, or applicable US state privacy laws—you may have rights to access, correct, delete, restrict or object to certain processing, receive a portable copy where applicable, withdraw consent where processing relies on consent, or complain to a supervisory authority. To make a request, use the <Link href="/contact" className="font-semibold text-primary-700 underline underline-offset-2">contact form</Link> and select General Feedback, noting that it is a privacy request. Do not send identity documents unless they are specifically and securely requested.</p>
          <p className="mt-2">The vote-deduplication cookie supports the community-report feature. You can block or clear it in your browser, but doing so may reduce duplicate-vote protection. Clearing localStorage resets locally saved preferences and any My Appliances records not backed up.</p>
        </section>

        <section aria-labelledby="privacy-changes">
          <h2 id="privacy-changes" className="text-xl font-semibold text-ink">Changes and contact</h2>
          <p className="mt-2">This policy may be updated when site features or legal requirements change. The date above indicates the latest revision. Questions or privacy requests can be sent through <Link href="/contact" className="font-semibold text-primary-700 underline underline-offset-2">Contact FaultFlow</Link>.</p>
        </section>
      </div>
    </article>
  );
}
