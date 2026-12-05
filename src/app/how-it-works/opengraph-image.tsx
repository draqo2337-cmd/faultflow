import { makeSocialImage, SOCIAL_IMAGE_SIZE } from "@/lib/seo/open-graph-image";

export const alt = "How FaultFlow works";
export const size = SOCIAL_IMAGE_SIZE;
export const contentType = "image/png";

export default function OpenGraphImage() {
  return makeSocialImage({
    eyebrow: "Methodology and transparency",
    title: "How FaultFlow works",
    description: "Understand source checks, safety boundaries, community statistics, privacy, and review status.",
  });
}
