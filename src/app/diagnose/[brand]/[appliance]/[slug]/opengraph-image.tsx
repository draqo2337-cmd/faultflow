import { BRAND_DISPLAY, getTree } from "@/data/trees";
import { makeSocialImage, SOCIAL_IMAGE_SIZE } from "@/lib/seo/open-graph-image";

type Props = { params: Promise<{ brand: string; appliance: string; slug: string }> };

export const alt = "FaultFlow interactive appliance diagnostic guide";
export const size = SOCIAL_IMAGE_SIZE;
export const contentType = "image/png";

export default async function OpenGraphImage({ params }: Props) {
  const { brand, appliance, slug } = await params;
  const tree = getTree(brand, appliance, slug);
  const brandName = tree ? (BRAND_DISPLAY[tree.brand] ?? tree.brand) : brand;
  return makeSocialImage({
    eyebrow: tree?.errorCode ? `${brandName} · ${tree.errorCode}` : `${brandName} diagnostic guide`,
    title: tree?.title ?? "Interactive appliance diagnostics",
    description: tree?.summary ?? "Source-structured troubleshooting with clear safety gates and professional-repair boundaries.",
  });
}
