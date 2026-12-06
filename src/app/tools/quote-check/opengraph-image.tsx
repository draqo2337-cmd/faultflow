import { makeSocialImage, SOCIAL_IMAGE_SIZE } from "@/lib/seo/open-graph-image";

export const alt = "FaultFlow Quote Shield for appliance repair estimates";
export const size = SOCIAL_IMAGE_SIZE;
export const contentType = "image/png";

export default function OpenGraphImage() {
  return makeSocialImage({
    eyebrow: "Repair estimate review",
    title: "FaultFlow Quote Shield",
    description: "Compare itemized repairs with cited code context and published local guide ranges.",
  });
}
