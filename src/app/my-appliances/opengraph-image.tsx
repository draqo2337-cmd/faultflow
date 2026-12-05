import { makeSocialImage, SOCIAL_IMAGE_SIZE } from "@/lib/seo/open-graph-image";

export const alt = "FaultFlow private home appliance passport";
export const size = SOCIAL_IMAGE_SIZE;
export const contentType = "image/png";

export default function OpenGraphImage() {
  return makeSocialImage({
    eyebrow: "Private, on-device inventory",
    title: "My Home Appliances Passport",
    description: "Keep model details and maintenance reminders in a private inventory with local backups.",
  });
}
