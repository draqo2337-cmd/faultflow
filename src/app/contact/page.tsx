import type { Metadata } from "next";
import Link from "next/link";
import { ContactForm } from "@/components/contact/ContactForm";
import { socialMetadata } from "@/lib/seo/social";

export const metadata: Metadata = {
  title: "Contact FaultFlow",
  description: "Report a content issue, request an appliance model or error code, or send general feedback to FaultFlow.",
  alternates: { canonical: "/contact" },
  ...socialMetadata({
    path: "/contact",
    title: "Contact FaultFlow | FaultFlow",
    description: "Report a content issue, request an appliance model or error code, or send general feedback to FaultFlow.",
  }),
};

export default function ContactPage() {
  return (
    <article className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
      <header className="mb-7">
        <p className="text-sm font-semibold text-primary-700">Contact</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">Send FaultFlow a message</h1>
        <p className="mt-3 leading-7 text-ink-soft">Choose a topic and include the appliance brand, model prefix, or error code when it helps. This form is for site feedback, not emergency repair support.</p>
      </header>

      <div className="mb-6 rounded-lg border border-line bg-canvas-muted p-4 text-sm leading-6 text-ink-soft">
        Submissions are saved in FaultFlow&rsquo;s application database for review. Email is optional; no automatic email is sent and a reply is not guaranteed. Do not include serial numbers, passwords, addresses, or other sensitive information. See the <Link href="/privacy-policy" className="font-semibold text-primary-700 underline underline-offset-2">privacy policy</Link> for data requests and details.
      </div>

      <section id="contact-form" aria-label="Contact form">
        <ContactForm />
      </section>
    </article>
  );
}
