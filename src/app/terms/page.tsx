import type { Metadata } from "next";
import Link from "next/link";
import { socialMetadata } from "@/lib/seo/social";

export const metadata: Metadata = {
  title: "Terms of Use",
  description: "Terms for using FaultFlow’s appliance information, diagnostic guides, estimates, and community reports.",
  alternates: { canonical: "/terms" },
  ...socialMetadata({
    path: "/terms",
    title: "Terms of Use | FaultFlow",
    description: "Terms for using FaultFlow’s appliance information, diagnostic guides, estimates, and community reports.",
  }),
};

export default function TermsPage() {
  return (
    <article className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-6">
      <header>
        <p className="text-sm font-semibold text-primary-700">Terms</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">Terms of Use</h1>
        <p className="mt-3 text-sm text-ink-soft">Last updated: December 5, 2026</p>
      </header>

      <div className="mt-8 space-y-8 leading-7 text-ink-soft">
        <section aria-labelledby="terms-acceptance">
          <h2 id="terms-acceptance" className="text-xl font-semibold text-ink">Using FaultFlow</h2>
          <p className="mt-2">FaultFlow provides general educational information, appliance error-code references, guided troubleshooting, and planning estimates. By using the site, you agree to use the information responsibly and to follow your appliance&rsquo;s exact manufacturer instructions and applicable local law.</p>
        </section>

        <section aria-labelledby="terms-safety">
          <h2 id="terms-safety" className="text-xl font-semibold text-ink">Safety and professional advice</h2>
          <p className="mt-2">The content is not a professional diagnosis, repair instruction tailored to your exact machine, or a substitute for a qualified technician. Appliance designs and electrical standards vary by model and jurisdiction. In the United States, do not assume a circuit is safe because it is nominally 120V; in the UK and EU, do not assume 230V equipment is safe to inspect. Isolate power only when the manufacturer says it is safe, and never work on live mains circuits.</p>
          <p className="mt-2">Gas work, sealed-refrigerant systems, live electrical work, and other regulated or hazardous repairs must be handled by appropriately licensed or qualified professionals under local rules. Stop if you smell gas, see smoke or sparks, encounter flooding near electricity, or feel unsure; move away and contact the appropriate emergency or service professional. FaultFlow cannot assess an appliance remotely.</p>
        </section>

        <section aria-labelledby="terms-estimates">
          <h2 id="terms-estimates" className="text-xl font-semibold text-ink">Estimates and community reports</h2>
          <p className="mt-2">Cost, energy, warranty, and replacement figures are estimates for planning, not quotes, guarantees, or promises of savings. Actual prices, parts, labor, taxes, eligibility, and outcomes vary by location and model. Check current terms with the manufacturer, retailer, insurer, or repair professional.</p>
          <p className="mt-2">Community reports are owner-submitted and deduplicated to discourage repeated votes. A deduplicated report is not a technician review or proof that a repair is safe, correct, or successful for another appliance. Fix rates appear only after the minimum sample threshold and still do not guarantee an outcome.</p>
        </section>

        <section aria-labelledby="terms-sources">
          <h2 id="terms-sources" className="text-xl font-semibold text-ink">Sources, marks, and availability</h2>
          <p className="mt-2">Manufacturer names, product names, and marks belong to their respective owners. Unless stated otherwise, FaultFlow is independent and is not affiliated with or endorsed by those manufacturers. Linked manuals and third-party sites are provided for reference; their content and availability are controlled by their owners.</p>
        </section>

        <section aria-labelledby="terms-liability">
          <h2 id="terms-liability" className="text-xl font-semibold text-ink">Disclaimer and liability</h2>
          <p className="mt-2">To the extent permitted by applicable law, FaultFlow is provided “as is” and without warranties that its content is complete, current, error-free, or suitable for a particular appliance. You are responsible for deciding whether a check is safe and for obtaining professional help. Nothing in these terms excludes or limits rights or liability that cannot legally be excluded or limited, including mandatory consumer protections in the United States, EU, UK, or your jurisdiction.</p>
        </section>

        <section aria-labelledby="terms-contact">
          <h2 id="terms-contact" className="text-xl font-semibold text-ink">Questions</h2>
          <p className="mt-2">For a content correction or question about these terms, use the <Link href="/contact" className="font-semibold text-primary-700 underline underline-offset-2">FaultFlow contact form</Link>.</p>
        </section>
      </div>
    </article>
  );
}
