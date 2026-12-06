import type { Metadata } from "next";
import { EmergencyMode } from "@/components/emergency/EmergencyMode";
import { JsonLd } from "@/components/seo/JsonLd";
import { breadcrumbJsonLd } from "@/lib/seo";
import { socialMetadata } from "@/lib/seo/social";

export const metadata: Metadata = {
  title: "60-Second Emergency Mode",
  description: "Immediate, non-invasive safety steps for appliance leaks, smoke, gas smells, and electrical hazards, with emergency contacts for your selected market.",
  alternates: { canonical: "/emergency" },
  ...socialMetadata({
    path: "/emergency",
    title: "60-Second Emergency Mode | FaultFlow",
    description: "Immediate safety steps for appliance leaks, smoke, gas smells, and electrical hazards.",
    imagePath: "/emergency/opengraph-image",
  }),
};

export default function EmergencyPage() {
  return (
    <>
      <JsonLd data={breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: "Emergency Mode", path: "/emergency" }])} />
      <EmergencyMode />
    </>
  );
}
