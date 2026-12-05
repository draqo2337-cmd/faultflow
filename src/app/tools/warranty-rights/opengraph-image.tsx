import { makeSocialImage, SOCIAL_IMAGE_SIZE } from "@/lib/seo/open-graph-image";

export const alt = "Warranty rights and claim email helper";
export const size = SOCIAL_IMAGE_SIZE;
export const contentType = "image/png";

export default function OpenGraphImage() {
  return makeSocialImage({
    eyebrow: "General regional guidance",
    title: "Warranty Rights and Claim Email Helper",
    description: "Review general consumer guidance and draft a polite manufacturer support email.",
  });
}
