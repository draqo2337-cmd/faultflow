import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import AboutPage from "@/app/about/page";
import ContactPage from "@/app/contact/page";
import PrivacyPolicyPage from "@/app/privacy-policy/page";
import TermsPage from "@/app/terms/page";
import { PrivacyNotice } from "@/components/layout/PrivacyNotice";
import { ConsentProvider } from "@/lib/privacy/consent-context";
import { DICTIONARIES } from "@/lib/i18n/dictionary";
import { LOCALES } from "@/lib/i18n/locales";


describe("Phase 4 trust pages", () => {
  it("describes FaultFlow without claiming technician credentials or guarantees", () => {
    render(<AboutPage />);
    expect(screen.getByRole("heading", { name: /Practical appliance guidance/i })).toBeInTheDocument();
    expect(screen.getByText(/not human-verified repairs/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Contact FaultFlow" })).toHaveAttribute("href", "/contact");
  });

  it("explains that contact messages are stored and email is optional", () => {
    render(<ContactPage />);
    expect(screen.getByRole("heading", { name: "Send FaultFlow a message" })).toBeInTheDocument();
    expect(screen.getByText(/saved in FaultFlow’s application database/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "privacy policy" })).toHaveAttribute("href", "/privacy-policy");
  });

  it("details the vote cookie, salted deduplication, localStorage, and privacy rights", () => {
    render(<PrivacyPolicyPage />);
    expect(screen.getAllByText(/faultflow_voter/)).toHaveLength(2);
    expect(screen.getAllByText(/one-way hash/i)).toHaveLength(2);
    expect(screen.getByRole("heading", { name: /Browser storage and localStorage/i })).toBeInTheDocument();
    expect(screen.getByText(/access, correct, delete, restrict or object/i)).toBeInTheDocument();
    expect(screen.getByText(/does not mean that a technician inspected or verified a repair/i)).toBeInTheDocument();
    expect(screen.getByText(/The Google Ads tag loads only when FaultFlow has a configured ID/i)).toBeInTheDocument();
    expect(screen.queryByText(/Plausible/i)).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Privacy settings" })).toBeInTheDocument();
  });

  it("provides translated Google Ads consent and privacy-policy disclosures in all locales", () => {
    const keys = [
      "privacy.noticeBody",
      "privacy.optionalMeasurement",
      "privacy.policyAnalyticsTitle",
      "privacy.policyAnalyticsBody",
      "privacy.policyEventNames",
      "privacy.policyWithdrawalBody",
    ] as const;
    for (const { code } of LOCALES) {
      for (const key of keys) {
        expect(DICTIONARIES[code][key], `${code}:${key}`).toBeTruthy();
      }
    }
  });

  it("discloses repair-cost report fields, pseudonymous deduplication, aggregation threshold, and retention", () => {
    render(<PrivacyPolicyPage />);
    expect(screen.getByRole("heading", { name: /Repair-cost reports and duplicate prevention/i })).toBeInTheDocument();
    expect(screen.getByText(/broad city, country, currency, amount/i)).toBeInTheDocument();
    expect(screen.getByText(/salted, one-way hash scoped to the appliance, repair category, country, and city/i)).toBeInTheDocument();
    expect(screen.getByText(/no automatic expiry configured/i)).toBeInTheDocument();
    expect(screen.getByText(/median, lowest, and highest prices are withheld/i)).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: "contact form" })).toHaveLength(2);
    expect(screen.getAllByRole("link", { name: "contact form" }).every((link) => link.getAttribute("href") === "/contact")).toBe(true);
  });

  it("provides US/EU safety disclaimers and a contact path in the terms", () => {
    render(<TermsPage />);
    expect(screen.getByRole("heading", { name: "Terms of Use" })).toBeInTheDocument();
    expect(screen.getByText(/nominally 120V; in the UK and EU/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "FaultFlow contact form" })).toHaveAttribute("href", "/contact");
  });

  it("offers an explicit reject choice and stores it on-device", async () => {
    window.localStorage.clear();
    const user = userEvent.setup();
    render(<ConsentProvider><PrivacyNotice /></ConsentProvider>);
    expect(screen.getByRole("complementary", { name: "Your privacy choices" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /privacy policy/i })).toHaveAttribute("href", "/privacy-policy");
    await user.click(screen.getByRole("button", { name: "Reject optional measurement" }));
    expect(screen.queryByRole("complementary", { name: "Your privacy choices" })).not.toBeInTheDocument();
    expect(window.localStorage.getItem("faultflow:privacy-notice-dismissed:v1")).toBe("1");
    expect(window.localStorage.getItem("faultflow:consent:v1")).toContain('"personalization":"denied"');
  });
});
