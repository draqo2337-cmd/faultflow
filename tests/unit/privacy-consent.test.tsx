import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { GoogleAdsTag } from "@/components/layout/GoogleAdsTag";
import { PrivacyNotice } from "@/components/layout/PrivacyNotice";
import { PrivacySettingsButton } from "@/components/layout/PrivacySettingsButton";
import { I18nProvider } from "@/lib/i18n/i18n-context";
import { ConsentProvider, CONSENT_POLICY_VERSION, CONSENT_STORAGE_KEY } from "@/lib/privacy/consent-context";

vi.mock("next/script", () => ({
  default: ({ strategy, id, src }: { strategy: string; id: string; src: string }) => (
    <span id={id} data-src={src} data-strategy={strategy} />
  ),
}));

function PrivacyHarness() {
  return (
    <I18nProvider>
      <ConsentProvider>
        <PrivacyNotice />
        <PrivacySettingsButton />
        <GoogleAdsTag />
      </ConsentProvider>
    </I18nProvider>
  );
}

describe("privacy consent controls", () => {
  it("defaults to no optional consent, accepts explicitly, then permits revocation from the footer control", async () => {
    const user = userEvent.setup();
    render(<PrivacyHarness />);

    expect(window.localStorage.getItem(CONSENT_STORAGE_KEY)).toBeNull();
    expect(document.querySelector("#faultflow-google-ads-tag")).toBeNull();
    expect(screen.getByRole("button", { name: "Reject optional measurement" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Allow optional measurement" }));
    await waitFor(() => {
      expect(document.querySelector("#faultflow-google-ads-tag")).toHaveAttribute("data-strategy", "afterInteractive");
    });
    await waitFor(() => {
      expect(JSON.parse(window.localStorage.getItem(CONSENT_STORAGE_KEY) ?? "null")).toMatchObject({
        personalization: "granted",
        ccpaOptOut: false,
      });
    });
    expect(screen.queryByRole("complementary", { name: "Your privacy choices" })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Privacy settings" }));
    const reopenedToggle = await screen.findByRole("checkbox", { name: "Allow optional Google Ads conversion measurement" });
    expect(reopenedToggle).toBeChecked();
    await user.click(reopenedToggle);
    await user.click(screen.getByRole("button", { name: "Save choices" }));

    await waitFor(() => {
      expect(JSON.parse(window.localStorage.getItem(CONSENT_STORAGE_KEY) ?? "null")).toMatchObject({
        personalization: "denied",
        ccpaOptOut: false,
      });
      expect(document.querySelector("#faultflow-google-ads-tag")).toBeNull();
    });
    expect(screen.getByText("Privacy choices saved.")).toBeInTheDocument();
  });

  it("keeps optional tags denied when the separate sale/share opt-out is selected", async () => {
    const user = userEvent.setup();
    render(<PrivacyHarness />);
    await user.click(screen.getByRole("button", { name: "Manage choices" }));
    await user.click(screen.getByRole("checkbox", { name: "Allow optional Google Ads conversion measurement" }));
    await user.click(screen.getByRole("checkbox", { name: "Do not sell or share my personal information" }));
    await user.click(screen.getByRole("button", { name: "Save choices" }));

    await waitFor(() => {
      expect(JSON.parse(window.localStorage.getItem(CONSENT_STORAGE_KEY) ?? "null")).toMatchObject({
        personalization: "granted",
        ccpaOptOut: true,
      });
    });
    expect(screen.getByText("Optional measurement rejected")).toBeInTheDocument();
  });

  it("preserves an existing CCPA opt-out when the user accepts optional measurement", async () => {
    const user = userEvent.setup();
    window.localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify({
      policyVersion: CONSENT_POLICY_VERSION,
      personalization: "denied",
      ccpaOptOut: true,
    }));
    render(<PrivacyHarness />);

    await user.click(screen.getByRole("button", { name: "Allow optional measurement" }));
    await waitFor(() => {
      expect(JSON.parse(window.localStorage.getItem(CONSENT_STORAGE_KEY) ?? "null")).toMatchObject({
        personalization: "granted",
        ccpaOptOut: true,
      });
      expect(document.querySelector("#faultflow-google-ads-tag")).toBeNull();
    });
  });
});
