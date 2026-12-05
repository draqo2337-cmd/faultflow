import { makeSocialImage, SOCIAL_IMAGE_SIZE } from "@/lib/seo/open-graph-image";

export const alt = "Browse FaultFlow appliance diagnostics";
export const size = SOCIAL_IMAGE_SIZE;
export const contentType = "image/png";

export default function OpenGraphImage() {
  return makeSocialImage({
    eyebrow: "Interactive diagnostics",
    title: "Browse appliance diagnostics",
    description: "Search source-cited appliance troubleshooting by brand, appliance, fault code, or symptom.",
  });
}
