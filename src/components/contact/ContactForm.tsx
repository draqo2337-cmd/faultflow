"use client";

import { useState, type FormEvent } from "react";
import { CONTACT_CATEGORIES } from "@/lib/contact-categories";

type SubmissionState = "idle" | "sending" | "success" | "error";

export function ContactForm() {
  const [state, setState] = useState<SubmissionState>("idle");
  const [errorMessage, setErrorMessage] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state === "sending") return;
    setState("sending");
    setErrorMessage("");

    const form = event.currentTarget;
    const data = new FormData(form);
    const payload = {
      category: data.get("category"),
      name: data.get("name"),
      email: data.get("email"),
      applianceBrand: data.get("applianceBrand"),
      modelOrCode: data.get("modelOrCode"),
      message: data.get("message"),
      website: data.get("website"),
      pageUrl: window.location.pathname,
    };

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json() as { code?: string };
      if (!response.ok) {
        setErrorMessage(
          result.code === "RATE_LIMITED"
            ? "Too many messages were sent from this connection. Please wait and try again."
            : "We could not save your message. Check the fields and try again.",
        );
        setState("error");
        return;
      }
      setState("success");
    } catch {
      setErrorMessage("We could not reach the server. Check your connection and try again.");
      setState("error");
    }
  }

  if (state === "success") {
    return (
      <div role="status" className="rounded-xl border border-diy-300 bg-diy-50 p-5 text-diy-900">
        <h2 className="font-semibold">Your message was saved for review.</h2>
        <p className="mt-2 text-sm leading-6">
          FaultFlow does not send an automatic email or guarantee a reply. If you included an email address, it will only be used if a follow-up is appropriate.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5 rounded-xl border border-line bg-canvas p-5 sm:p-7">
      <div>
        <label htmlFor="contact-category" className="mb-1 block text-sm font-medium text-ink">What is this about?</label>
        <select id="contact-category" name="category" required defaultValue="" className="min-h-12 w-full rounded-md border border-line bg-canvas px-3 text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600">
          <option value="" disabled>Select a topic</option>
          {CONTACT_CATEGORIES.map((category) => <option key={category.value} value={category.value}>{category.label}</option>)}
        </select>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="contact-name" className="mb-1 block text-sm font-medium text-ink">Name <span className="font-normal text-ink-soft">(optional)</span></label>
          <input id="contact-name" name="name" type="text" autoComplete="name" maxLength={100} className="min-h-12 w-full rounded-md border border-line bg-canvas px-3 text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600" />
        </div>
        <div>
          <label htmlFor="contact-email" className="mb-1 block text-sm font-medium text-ink">Email <span className="font-normal text-ink-soft">(optional)</span></label>
          <input id="contact-email" name="email" type="email" autoComplete="email" maxLength={254} className="min-h-12 w-full rounded-md border border-line bg-canvas px-3 text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600" />
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="contact-brand" className="mb-1 block text-sm font-medium text-ink">Appliance brand <span className="font-normal text-ink-soft">(optional)</span></label>
          <input id="contact-brand" name="applianceBrand" type="text" maxLength={100} className="min-h-12 w-full rounded-md border border-line bg-canvas px-3 text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600" />
        </div>
        <div>
          <label htmlFor="contact-model-code" className="mb-1 block text-sm font-medium text-ink">Model or error code <span className="font-normal text-ink-soft">(optional)</span></label>
          <input id="contact-model-code" name="modelOrCode" type="text" maxLength={160} className="min-h-12 w-full rounded-md border border-line bg-canvas px-3 text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600" />
        </div>
      </div>

      <div>
        <label htmlFor="contact-message" className="mb-1 block text-sm font-medium text-ink">Message</label>
        <textarea id="contact-message" name="message" required minLength={20} maxLength={4000} rows={7} aria-describedby="contact-message-help" className="w-full rounded-md border border-line bg-canvas px-3 py-2 text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600" />
        <p id="contact-message-help" className="mt-1 text-xs leading-5 text-ink-soft">Please include enough detail to understand the issue. Do not include serial numbers, passwords, addresses, or other sensitive information.</p>
      </div>

      <div aria-hidden="true" className="pointer-events-none absolute -left-[10000px] top-auto h-px w-px overflow-hidden">
        <label htmlFor="contact-website">Leave this field empty</label>
        <input id="contact-website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      {state === "error" && <p role="alert" className="text-sm font-medium text-pro-800">{errorMessage}</p>}
      {state === "sending" && <p role="status" className="text-sm text-ink-soft">Saving your message…</p>}
      <button type="submit" disabled={state === "sending"} className="inline-flex min-h-12 items-center justify-center rounded-md bg-action px-5 font-semibold text-white hover:bg-action-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600 disabled:cursor-wait disabled:opacity-60">
        {state === "sending" ? "Sending…" : "Send message"}
      </button>
    </form>
  );
}
