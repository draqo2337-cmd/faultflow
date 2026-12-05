import { APPLIANCE_DISPLAY, BRAND_DISPLAY, getTreesForBrandAppliance } from "@/data/trees";
import { makeSocialImage, SOCIAL_IMAGE_SIZE } from "@/lib/seo/open-graph-image";

type Props = { params: Promise<{ brand: string; appliance: string }> };

export const alt = "FaultFlow appliance diagnostics hub";
export const size = SOCIAL_IMAGE_SIZE;
export const contentType = "image/png";

export default async function OpenGraphImage({ params }: Props) {
  const { brand, appliance } = await params;
  const brandName = BRAND_DISPLAY[brand.toLowerCase()] ?? brand;
  const applianceName = APPLIANCE_DISPLAY[appliance.toLowerCase() as keyof typeof APPLIANCE_DISPLAY] ?? appliance;
  const trees = getTreesForBrandAppliance(brand, appliance);
  return makeSocialImage({
    eyebrow: `${brandName} · ${applianceName}`,
    title: `${brandName} ${applianceName} diagnostics`,
    description: `${trees.length} source-structured troubleshooting ${trees.length === 1 ? "tree" : "trees"} with safety gates and clear professional-repair boundaries.`,
  });
}
