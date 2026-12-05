import { makeSocialImage, SOCIAL_IMAGE_SIZE } from "@/lib/seo/open-graph-image";

export const alt = "FaultFlow appliance model number and rating-plate finder";
export const size = SOCIAL_IMAGE_SIZE;
export const contentType = "image/png";

export default function OpenGraphImage() {
  return makeSocialImage({
    eyebrow: "Model number and rating-plate guide",
    title: "Find your appliance model number",
    description: "Locate manufacturer-described rating plates, check cautious model-prefix hints, and open related source-cited guides.",
  });
}
