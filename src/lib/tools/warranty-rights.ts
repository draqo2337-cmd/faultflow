export const WARRANTY_REGIONS = ["US", "UK", "EU", "Asia/Other"] as const;
export type WarrantyRegion = (typeof WARRANTY_REGIONS)[number];

export const UK_NATIONS = ["England, Wales & Northern Ireland", "Scotland"] as const;
export type UKNation = (typeof UK_NATIONS)[number];

export interface WarrantyFormInput {
  region: WarrantyRegion | "";
  purchaseDate: string;
  warrantyEndDate: string;
  ukNation: UKNation | "";
  country: string;
  brand: string;
  applianceType: string;
  issueSummary: string;
  paidWithCreditCard: boolean;
}

export interface WarrantySource {
  label: string;
  publisher: string;
  url: string;
}

export type WarrantyStatus = "potentially-within-period" | "minimum-period-passed" | "nation-dependent" | "warranty-date-active" | "warranty-date-passed" | "needs-written-terms" | "invalid-date";

export interface WarrantyAssessment {
  status: WarrantyStatus;
  title: string;
  summary: string;
  sources: readonly WarrantySource[];
}

const SOURCES: Record<WarrantyRegion, readonly WarrantySource[]> = {
  EU: [
    {
      label: "EU legal guarantees for goods",
      publisher: "Your Europe",
      url: "https://europa.eu/youreurope/citizens/consumers/shopping/guarantees/index_en.htm",
    },
    {
      label: "EU Directive on repair of goods",
      publisher: "European Commission",
      url: "https://commission.europa.eu/law/law-topic/consumer-protection-law/directive-repair-goods_en",
    },
  ],
  UK: [
    {
      label: "Claim using a warranty or guarantee",
      publisher: "Citizens Advice",
      url: "https://www.citizensadvice.org.uk/consumer/somethings-gone-wrong-with-a-purchase/claim-using-a-warranty-or-guarantee/",
    },
    {
      label: "Consumer Rights Act explanatory notes — limitation periods",
      publisher: "Legislation.gov.uk",
      url: "https://www.legislation.gov.uk/ukpga/2015/15/notes/paragraph/105",
    },
  ],
  US: [
    {
      label: "Warranties",
      publisher: "Federal Trade Commission",
      url: "https://consumer.ftc.gov/articles/warranties",
    },
    {
      label: "Federal warranty law guide",
      publisher: "Federal Trade Commission",
      url: "https://www.ftc.gov/business-guidance/resources/businesspersons-guide-federal-warranty-law",
    },
  ],
  "Asia/Other": [],
};

function parseDate(value: string): Date | undefined {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  const [year, month, day] = value.split("-").map(Number);
  const parsed = new Date(Date.UTC(year!, month! - 1, day!));
  if (
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() !== month! - 1 ||
    parsed.getUTCDate() !== day
  ) {
    return undefined;
  }
  return parsed;
}

function todayAsUtcDay(today: Date): Date {
  return new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()));
}

function addCalendarYears(date: Date, years: number): Date {
  const result = new Date(Date.UTC(date.getUTCFullYear() + years, date.getUTCMonth(), date.getUTCDate()));
  if (result.getUTCMonth() !== date.getUTCMonth()) result.setUTCDate(0);
  return result;
}

function formatIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function invalidDateAssessment(region: WarrantyRegion): WarrantyAssessment {
  return {
    status: "invalid-date",
    title: "Check the purchase date",
    summary: "Enter a valid purchase date that is not in the future. This guide uses that date as an estimate; delivery, fault timing, and local rules may affect the actual deadline.",
    sources: SOURCES[region],
  };
}

export function assessWarrantyRights(
  input: Pick<WarrantyFormInput, "region" | "purchaseDate" | "warrantyEndDate" | "ukNation" | "country">,
  today = new Date(),
): WarrantyAssessment | null {
  const { region } = input;
  if (!region) return null;

  const purchaseDate = parseDate(input.purchaseDate);
  const todayDay = todayAsUtcDay(today);
  if (!purchaseDate || purchaseDate > todayDay) return invalidDateAssessment(region);

  const warrantyEndDate = input.warrantyEndDate ? parseDate(input.warrantyEndDate) : undefined;
  const malformedWarrantyEnd = Boolean(input.warrantyEndDate) && !warrantyEndDate;
  const warrantyEndBeforePurchase = Boolean(warrantyEndDate && warrantyEndDate < purchaseDate);
  const warrantyDateInvalid = malformedWarrantyEnd || warrantyEndBeforePurchase;

  if (region === "US") {
    if (warrantyDateInvalid) return invalidDateAssessment(region);
    if (!warrantyEndDate) {
      return {
        status: "needs-written-terms",
        title: "Check the written warranty terms",
        summary: "Purchase date alone cannot show whether a U.S. manufacturer's warranty is active. Coverage and length depend on the exact written warranty; federal law does not require manufacturers to offer a written warranty or set a universal one-year term.",
        sources: SOURCES.US,
      };
    }
    const active = todayDay <= warrantyEndDate;
    return {
      status: active ? "warranty-date-active" : "warranty-date-passed",
      title: active ? "Your stated warranty end date has not passed" : "Your stated warranty end date has passed",
      summary: `This is based only on the end date you entered (${formatIsoDate(warrantyEndDate)}). Confirm the exact written warranty, model eligibility, covered parts, exclusions, and claim steps. State consumer protections may also vary.`,
      sources: SOURCES.US,
    };
  }

  if (region === "Asia/Other") {
    if (warrantyDateInvalid) return invalidDateAssessment(region);
    if (!warrantyEndDate) {
      return {
        status: "needs-written-terms",
        title: "Check local rules and your warranty paperwork",
        summary: `${input.country ? `${input.country} is the country you entered, but ` : ""}Asia/Other covers many different legal systems. There is no single region-wide legal-guarantee period to apply here. Check the manufacturer's written terms and your country's consumer-protection authority.`,
        sources: [],
      };
    }
    const active = todayDay <= warrantyEndDate;
    return {
      status: active ? "warranty-date-active" : "warranty-date-passed",
      title: active ? "Your stated warranty end date has not passed" : "Your stated warranty end date has passed",
      summary: `This date check applies only to the commercial warranty end date you entered (${formatIsoDate(warrantyEndDate)}). Local statutory rights depend on your country and are not determined by this estimate.`,
      sources: [],
    };
  }

  if (warrantyDateInvalid) return invalidDateAssessment(region);

  if (region === "EU") {
    const legalEndDate = addCalendarYears(purchaseDate, 2);
    const withinMinimum = todayDay <= legalEndDate;
    const commercialNote = warrantyEndDate
      ? ` The separate commercial warranty end date you entered is ${formatIsoDate(warrantyEndDate)}; check its written terms too.`
      : " A manufacturer's or seller's commercial warranty is separate from these legal rights.";
    return {
      status: withinMinimum ? "potentially-within-period" : "minimum-period-passed",
      title: withinMinimum ? "Potentially within the EU minimum legal-guarantee period" : "The EU minimum period may have passed",
      summary: `${withinMinimum ? "For goods bought from a trader, EU rules provide a minimum 2-year legal guarantee from receipt, and the seller is the first contact for a remedy." : "The EU minimum 2-year legal-guarantee period may have elapsed."} Your purchase date is only a proxy for the delivery date; some countries provide longer protection, and the result depends on the defect and national rules.${commercialNote} EU repair and spare-parts duties are product-specific, not universal for every appliance.`,
      sources: SOURCES.EU,
    };
  }

  if (!input.ukNation) {
    return {
      status: "nation-dependent",
      title: "Choose your UK nation to estimate the general time limit",
      summary: "The general limitation period is six years in England, Wales, and Northern Ireland, and five years in Scotland. These are not warranty lengths or guaranteed remedies; a statutory right must have been breached. Choose the nation where you bought the appliance for a more useful date check.",
      sources: SOURCES.UK,
    };
  }

  const limitationYears = input.ukNation === "Scotland" ? 5 : 6;
  const legalEndDate = addCalendarYears(purchaseDate, limitationYears);
  const withinGeneralPeriod = todayDay <= legalEndDate;
  return {
    status: withinGeneralPeriod ? "potentially-within-period" : "minimum-period-passed",
    title: withinGeneralPeriod ? "Potentially within the general UK claim period" : "Beyond the general UK limitation period",
    summary: `Using the purchase date as an estimate, the general limitation period for a claim based on breached statutory rights in ${input.ukNation} is ${limitationYears} years. This is not a warranty length and does not guarantee a remedy for every fault; the goods must have breached a statutory standard, and facts and timing matter.${warrantyEndDate ? ` The separate commercial warranty end date you entered is ${formatIsoDate(warrantyEndDate)}; check its terms independently.` : " A commercial warranty may have different terms and duration."}`,
    sources: SOURCES.UK,
  };
}

export function generateWarrantyClaimEmail(input: WarrantyFormInput): string {
  const brand = input.brand.trim() || "[Brand]";
  const appliance = input.applianceType.trim() || "[appliance type]";
  const date = input.purchaseDate || "[purchase date]";
  const country = input.region === "Asia/Other" && input.country.trim()
    ? ` in ${input.country.trim()}`
    : "";
  const issue = input.issueSummary.trim() || "[describe the issue and when it began]";
  const statutoryNote = input.region === "EU" || input.region === "UK"
    ? "\nI understand that statutory consumer rights can be separate from a commercial warranty. If this matter should be handled by the retailer/seller, please let me know the appropriate process; I will also contact the seller.\n"
    : "";
  const cardNote = input.paidWithCreditCard
    ? "\nI paid by credit card and will separately check my card issuer’s current benefits, eligibility rules, and claim deadlines. I understand that any additional coverage depends on my card’s terms.\n"
    : "";

  return `Subject: Warranty and repair request — ${brand} ${appliance}\n\nDear ${brand} Customer Support,\n\nI am contacting you about my ${brand} ${appliance}, purchased on ${date}${country}. The issue is:\n\n${issue}\n\nPlease confirm whether this issue is covered by the written warranty for my exact model and advise the next steps for an inspection, repair, or replacement. If coverage is declined, please explain the relevant warranty term and the reason.\n${statutoryNote}${cardNote}\nModel and serial number: [add details]\nProof of purchase / order number: [attach or add details]\nPreferred contact details: [add details]\n\nThank you,\n[Your name]`;
}
