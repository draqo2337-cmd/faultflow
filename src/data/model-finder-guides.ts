import type { CatalogAppliance } from "@/types/catalog";

export interface RatingPlateGuide {
  brand: string;
  appliance: CatalogAppliance;
  locations: readonly string[];
  sourceTitle: string;
  sourceUrl: string;
  scopeNote: string;
  exactModelNote?: string;
  exactModelUrl?: string;
  exactModelTitle?: string;
}

/**
 * Manufacturer-published label guidance. Positions are intentionally recorded
 * at the source's scope; family-level guidance is not a promise for an exact unit.
 */
export const ratingPlateGuides: readonly RatingPlateGuide[] = [
  {
    brand: "bosch",
    appliance: "washing-machine",
    locations: [
      "Usually on the inner rim of the door, visible when the door is opened.",
      "Sometimes behind the filter door.",
      "Sometimes on the back of the appliance.",
    ],
    sourceTitle: "Where to find the model number",
    sourceUrl: "https://www.bosch-home.co.uk/en/c/spotlight/blte747206e23d24c29/customer-service/get-support/where-to-find-the-model-number",
    scopeNote: "Bosch UK guidance for washing machines and tumble dryers generally; it does not confirm these positions for a specific model.",
    exactModelNote: "WGG244A0GB was not independently confirmed on an official Bosch product page during this research.",
  },
  {
    brand: "samsung",
    appliance: "washing-machine",
    locations: [
      "Around the front door: check the frame or area beside the door seal with the door open.",
      "If it is not there, check the label at the back of the unit.",
    ],
    sourceTitle: "Guide to finding the model and serial numbers of your Samsung washer or dryer",
    sourceUrl: "https://www.samsung.com/ca/support/home-appliances/finding-the-model-and-serial-numbers-of-your-samsung-washer-or-dryer/",
    scopeNote: "Samsung Canada family-level guidance for front-load washers and dryers; not confirmed for the U.S. WF45R6100AW model.",
    exactModelNote: "Samsung U.S. identifies WF45R6100AW/US as a front-load washer, but its exact-model support page does not provide a model-specific label position.",
    exactModelUrl: "https://www.samsung.com/us/support/model/WF45R6100AW/US/",
    exactModelTitle: "WF45R6100AW/US support",
  },
  {
    brand: "lg",
    appliance: "washing-machine",
    locations: [
      "At the top of the door opening, on the silver label visible when the front-load washer door is open.",
    ],
    sourceTitle: "How to Check the Model and Serial Numbers on LG Products",
    sourceUrl: "https://www.lg.com/us/support/help-library/how-to-check-the-model-and-serial-numbers-on-lg-products--20155520754863",
    scopeNote: "LG USA article guidance for front-load washers generally; it does not confirm the position on WM4000HWA specifically.",
    exactModelNote: "LG U.S. has a support page for WM4000HWA, but the label position comes from the broader front-load washer instructions.",
    exactModelUrl: "https://www.lg.com/us/support/product/lg-WM4000HWA",
    exactModelTitle: "WM4000HWA support",
  },
  {
    brand: "whirlpool",
    appliance: "washing-machine",
    locations: [
      "For top-load washers, beneath the lid on the tub rim.",
    ],
    sourceTitle: "Where is my Model and Serial Number Located?",
    sourceUrl: "https://producthelp.whirlpool.com/FAQ/Where_is_my_Model_and_Serial_Number_Located%3F",
    scopeNote: "Whirlpool's general location table specifies this position for top-load washers; it does not confirm it for WTW5000DW individually.",
    exactModelNote: "Whirlpool's U.S. Owner's Center identifies WTW5000DW as a top-load washer; the label-location guidance remains category-level.",
    exactModelUrl: "https://www.whirlpool.com/owners-center-pdp.WTW5000DW.html",
    exactModelTitle: "WTW5000DW Owner's Center",
  },
  {
    brand: "miele",
    appliance: "washing-machine",
    locations: [
      "Above the porthole glass, visible when the door is opened.",
    ],
    sourceTitle: "Operating instructions for washing machines",
    sourceUrl: "https://media.miele.com/downloads/9d/18/09_C7F13838FFD31EEF93AFACA233359D18.pdf",
    scopeNote: "Miele washing-machine manual guidance. Miele links this manual from its WCA030 WCS Active product page; the manual itself is family-level.",
    exactModelNote: "Miele's U.K. product page identifies WCA030 WCS Active as a W1 front-loader and links the manual.",
    exactModelUrl: "https://www.miele.co.uk/product/11614250/w1-front-loader-washing-machine-wca030-wcs-active",
    exactModelTitle: "WCA030 WCS Active product information",
  },
  {
    brand: "aeg",
    appliance: "washing-machine",
    locations: [
      "Behind the appliance door.",
      "Behind the filter door.",
    ],
    sourceTitle: "Where can I find appliance's PNC number?",
    sourceUrl: "https://support.aeg.co.uk/support-articles/article/where-can-i-find-appliances-pnc-number",
    scopeNote: "AEG UK family-level guidance for front- and top-load washing machines; the two positions are alternatives and are not assigned to a specific model.",
    exactModelNote: "AEG's U.K. model page lists L7FEE845R; label location remains general washing-machine guidance.",
    exactModelUrl: "https://shop.aeg.co.uk/model/m/L7FEE845R",
    exactModelTitle: "Model L7FEE845R - AEG",
  },
];

export function findRatingPlateGuide(brand: string, appliance: CatalogAppliance): RatingPlateGuide | undefined {
  return ratingPlateGuides.find((guide) => guide.brand === brand && guide.appliance === appliance);
}
