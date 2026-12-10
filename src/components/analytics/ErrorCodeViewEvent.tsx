"use client";

import { useEffect } from "react";
import { trackGoogleAdsEvent } from "@/lib/analytics/google-ads";

export function ErrorCodeViewEvent({ eventKey }: { eventKey: string }) {
  useEffect(() => {
    trackGoogleAdsEvent("error_code_viewed", eventKey);
  }, [eventKey]);

  return null;
}
