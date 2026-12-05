import { makeSocialImage, SOCIAL_IMAGE_SIZE } from "@/lib/seo/open-graph-image";

export const alt = "FaultFlow appliance tools and calculators";
export const size = SOCIAL_IMAGE_SIZE;
export const contentType = "image/png";

export default function OpenGraphImage() {
  return makeSocialImage({
    eyebrow: "Free appliance tools",
    title: "Appliance Tools and Calculators",
    description: "Practical helpers for blink codes, warranty questions, repair quotes, energy estimates, and repair-or-replace decisions.",
  });
}
