import { makeSocialImage, SOCIAL_IMAGE_SIZE } from "@/lib/seo/open-graph-image";

export const alt = "Appliance repair quote checker";
export const size = SOCIAL_IMAGE_SIZE;
export const contentType = "image/png";

export default function OpenGraphImage() {
  return makeSocialImage({
    eyebrow: "Repair cost guide",
    title: "Appliance Repair Quote Checker",
    description: "Compare repair quote ranges with source notes and questions to ask your technician.",
  });
}
