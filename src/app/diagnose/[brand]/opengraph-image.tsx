import { brandBySlug } from "@/data/catalog";
import { errorCodesForBrand } from "@/data/error-codes";
import { diagnosticTrees } from "@/data/trees";
import { makeSocialImage, SOCIAL_IMAGE_SIZE } from "@/lib/seo/open-graph-image";

export const alt = "FaultFlow brand diagnostics hub";
export const size = SOCIAL_IMAGE_SIZE;
export const contentType = "image/png";

type Props = { params: Promise<{ brand: string }> };

export default async function OpenGraphImage({ params }: Props) {
  const { brand: slug } = await params;
  const brand = brandBySlug(slug);
  const brandName = brand?.name ?? slug;
  const codes = errorCodesForBrand(slug);
  const treeCount = diagnosticTrees.filter((tree) => tree.brand === slug || tree.brandAliases?.includes(slug)).length;
  return makeSocialImage({
    eyebrow: `${brand?.region ?? "Brand"} diagnostics`,
    title: `${brandName} appliance diagnostics`,
    description: `Browse ${codes.length} sourced ${brandName} code entries and ${treeCount} interactive diagnostic trees. Model and region scope varies by source.`,
  });
}
