import { makeSocialImage, SOCIAL_IMAGE_SIZE } from "@/lib/seo/open-graph-image";

export const alt = "FaultFlow source-constrained appliance symptom helper";
export const size = SOCIAL_IMAGE_SIZE;
export const contentType = "image/png";

export default function OpenGraphImage() {
  return makeSocialImage({
    eyebrow: "Cited appliance guidance",
    title: "Describe the Fault in Your Own Words",
    description: "Match symptoms to existing cited codes and diagnostic trees—without guessed repair advice.",
  });
}
