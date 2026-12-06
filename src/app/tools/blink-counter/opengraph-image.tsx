import { makeSocialImage, SOCIAL_IMAGE_SIZE } from "@/lib/seo/open-graph-image";

export const alt = "Appliance LED blink-code counter";
export const size = SOCIAL_IMAGE_SIZE;
export const contentType = "image/png";

export default function OpenGraphImage() {
  return makeSocialImage({
    eyebrow: "Indicator-light helper",
    title: "Appliance LED Blink-Code Counter",
    description: "Count indicator-light flashes and check for a match in cited manufacturer references.",
  });
}
