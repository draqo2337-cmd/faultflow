import { makeSocialImage, SOCIAL_IMAGE_SIZE } from "@/lib/seo/open-graph-image";

export const alt = "FaultFlow appliance error-code lookup";
export const size = SOCIAL_IMAGE_SIZE;
export const contentType = "image/png";

export default function OpenGraphImage() {
  return makeSocialImage({
    eyebrow: "Manufacturer-source catalog",
    title: "Appliance Error Code Lookup",
    description: "Search source-cited appliance fault codes across brands, model scopes, and categories.",
  });
}
