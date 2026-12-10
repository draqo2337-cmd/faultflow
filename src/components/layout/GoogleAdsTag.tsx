"use client";

import { useEffect } from "react";
import Script from "next/script";
import { getGoogleAdsScriptUrl, updateGoogleAdsConsent } from "@/lib/analytics/google-ads";
import { useConsent } from "@/lib/privacy/consent-context";

export function GoogleAdsTag() {
  const { consent, isLoaded, canLoadPersonalizedAds } = useConsent();
  const scriptUrl = getGoogleAdsScriptUrl();

  useEffect(() => {
    if (!isLoaded) return;
    updateGoogleAdsConsent(consent.personalization, consent.ccpaOptOut);
  }, [consent.ccpaOptOut, consent.personalization, isLoaded]);

  if (!scriptUrl || !isLoaded || !canLoadPersonalizedAds) return null;

  return (
    <Script
      id="faultflow-google-ads-tag"
      src={scriptUrl}
      strategy="afterInteractive"
    />
  );
}
