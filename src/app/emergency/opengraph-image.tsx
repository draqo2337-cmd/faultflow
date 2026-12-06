import { makeSocialImage, SOCIAL_IMAGE_SIZE } from "@/lib/seo/open-graph-image";

export const alt = "FaultFlow 60-second appliance emergency safety mode";
export const size = SOCIAL_IMAGE_SIZE;
export const contentType = "image/png";

export default function OpenGraphImage() {
  return makeSocialImage({
    eyebrow: "Immediate safety guidance",
    title: "60-Second Emergency Mode",
    description: "Calm, non-invasive first steps for leaks, smoke, gas smells, and electrical hazards.",
  });
}
