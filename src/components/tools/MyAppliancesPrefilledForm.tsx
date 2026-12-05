import { MyAppliancesTool } from "@/components/tools/MyAppliancesTool";
import { applianceCategories, brands } from "@/data/catalog";
import type { CatalogAppliance } from "@/types/catalog";

type QueryValue = string | string[] | undefined;
type Props = {
  searchParams: Promise<{ brand?: QueryValue; appliance?: QueryValue; model?: QueryValue }>;
};

function singleQueryValue(value: QueryValue): string {
  return typeof value === "string" ? value : "";
}

/** Resolve and validate optional URL prefill only inside the route's Suspense boundary. */
export async function MyAppliancesPrefilledForm({ searchParams }: Props) {
  const params = await searchParams;
  const brandParam = singleQueryValue(params.brand);
  const applianceParam = singleQueryValue(params.appliance);
  const brand = brands.find((item) => item.slug === brandParam)?.slug ?? "";
  const applianceType: CatalogAppliance | "" = applianceCategories.find((item) => item.slug === applianceParam)?.slug ?? "";
  const modelNumber = singleQueryValue(params.model).trim().slice(0, 120);

  return <MyAppliancesTool prefill={{ brand, applianceType, modelNumber }} />;
}
