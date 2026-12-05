import { makeSocialImage, SOCIAL_IMAGE_SIZE } from "@/lib/seo/open-graph-image";

export const alt = "FaultFlow fix-or-replace appliance calculator";
export const size = SOCIAL_IMAGE_SIZE;
export const contentType = "image/png";

export default function OpenGraphImage() {
  return makeSocialImage({
    eyebrow: "Repair versus replacement",
    title: "Fix or replace? Appliance cost calculator",
    description: "Compare repair and replacement costs for eight appliance categories using your own prices.",
  });
}
