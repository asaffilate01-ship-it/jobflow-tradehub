import { projectCategories } from "./catalog";
import { findJobBriefPrivateDetails } from "@/lib/job-brief-privacy";

export const partnerKinds = [
  { value: "council", label: "Council / local authority" },
  { value: "housing_association", label: "Housing association" },
  { value: "letting_agent", label: "Estate or letting agent" },
  { value: "landlord", label: "Landlord / property portfolio" },
  { value: "developer", label: "Developer / main contractor" },
  { value: "facilities_manager", label: "Facilities manager" },
] as const;
export const partnerSources = [
  { value: "direct", label: "Direct work request" },
  { value: "gabley", label: "Gabley property survey" },
  { value: "gabley-retrofit", label: "Gabley Retrofit" },
  { value: "domureva", label: "Domureva vacant-property restoration" },
  { value: "immoviq", label: "Immoviq maintenance" },
  { value: "dokuvera", label: "Dokuvera evidence review" },
  { value: "dishbee", label: "Dishbee premises maintenance" },
  { value: "mealdeck", label: "MealDeck premises maintenance" },
  { value: "chefzhub", label: "ChefzHub premises maintenance" },
  { value: "other_business", label: "Other business maintenance" },
] as const;

export type PartnerBriefInput = {
  organisationKind: string; source: string; category: string; district: string;
  propertyCount: string; priority: string; scope: string; evidence: boolean;
};
export const initialPartnerBrief: PartnerBriefInput = {
  organisationKind: "letting_agent", source: "direct", category: "maintenance", district: "",
  propertyCount: "1", priority: "planned", scope: "", evidence: true,
};

export function buildPartnerBrief(input: PartnerBriefInput) {
  const district = input.district.trim().toUpperCase();
  const scope = input.scope.trim();
  const count = /^\d+$/.test(input.propertyCount) ? Number(input.propertyCount) : NaN;
  if (typeof input.evidence !== "boolean") throw new Error("Choose whether an evidence pack is requested.");
  if (!partnerKinds.some(item => item.value === input.organisationKind)) throw new Error("Choose an organisation type.");
  if (!partnerSources.some(item => item.value === input.source)) throw new Error("Choose the source of the work.");
  if (!projectCategories.some(item => item.value === input.category)) throw new Error("Choose a valid work category.");
  if (!/^[A-Z]{1,2}\d[A-Z\d]?$/.test(district)) throw new Error("Enter an outward postcode only, such as AL1 or LU4.");
  if (!Number.isSafeInteger(count) || count < 1 || count > 500) throw new Error("Enter between 1 and 500 properties.");
  if (!["planned", "priority"].includes(input.priority)) throw new Error("Choose a planned or priority work package.");
  if (scope.length < 10 || scope.length > 1000) throw new Error("Enter 10 to 1,000 characters describing the work.");
  if (findJobBriefPrivateDetails(scope).length) throw new Error("Remove any contact details, street addresses or full postcodes.");
  return {
    schema: "craftvaro.partner-brief.v1",
    status: "draft_for_review",
    market: "GB",
    organisation_kind: input.organisationKind,
    source_product: input.source,
    project_category: input.category,
    postcode_district: district,
    property_count: count,
    priority: input.priority,
    scope,
    evidence_pack_requested: input.evidence,
  } as const;
}
