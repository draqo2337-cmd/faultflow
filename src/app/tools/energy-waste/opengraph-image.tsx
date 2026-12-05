import { makeSocialImage, SOCIAL_IMAGE_SIZE } from "@/lib/seo/open-graph-image";

export const alt = "Appliance energy waste estimator";
export const size = SOCIAL_IMAGE_SIZE;
export const contentType = "image/png";

export default function OpenGraphImage() {
  return makeSocialImage({
    eyebrow: "Illustrative energy estimate",
    title: "Appliance Energy Waste Estimator",
    description: "Estimate possible extra electricity use and cost from your own annual kWh and local tariff.",
  });
}
