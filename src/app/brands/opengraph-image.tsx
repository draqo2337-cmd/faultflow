import { makeSocialImage, SOCIAL_IMAGE_SIZE } from "@/lib/seo/open-graph-image";

export const alt = "FaultFlow appliance brand directory";
export const size = SOCIAL_IMAGE_SIZE;
export const contentType = "image/png";

export default function OpenGraphImage() {
  return makeSocialImage({
    eyebrow: "Brands and source coverage",
    title: "Appliance Brand Directory",
    description: "Browse appliance brands, sourced code coverage, and interactive diagnostics.",
  });
}
