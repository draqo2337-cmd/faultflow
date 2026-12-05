import { brandBySlug, categoryBySlug } from "@/data/catalog";
import { findErrorCode } from "@/data/error-codes";
import { makeSocialImage, SOCIAL_IMAGE_SIZE } from "@/lib/seo/open-graph-image";

type Props = { params: Promise<{ brand: string; code: string }> };

export const alt = "FaultFlow source-cited appliance error-code guide";
export const size = SOCIAL_IMAGE_SIZE;
export const contentType = "image/png";

export default async function OpenGraphImage({ params }: Props) {
  const { brand, code } = await params;
  const entry = findErrorCode(brand, code);
  if (!entry) {
    return makeSocialImage({
      eyebrow: "Error-code guide",
      title: "Appliance error-code lookup",
      description: "Search source-cited appliance fault codes by brand and category.",
    });
  }
  const brandName = brandBySlug(entry.brand)?.name ?? entry.brand;
  const applianceName = categoryBySlug(entry.appliance)?.label ?? entry.appliance.replaceAll("-", " ");
  return makeSocialImage({
    eyebrow: `${brandName} · ${entry.code}`,
    title: `${brandName} ${applianceName}: ${entry.title}`,
    description: `${entry.plainEnglishMeaning} Source scope: ${entry.modelScopeNote}`,
  });
}
