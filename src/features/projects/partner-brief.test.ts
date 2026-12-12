import { describe, expect, it } from "vitest";
import { buildPartnerBrief, initialPartnerBrief } from "./partner-brief";

const valid = { ...initialPartnerBrief, district: "al1", propertyCount: "12", scope: "Repair damaged communal doors and inspect frames.", source: "domureva" };
describe("commercial partner work briefs", () => {
  it("creates a normalized local draft and does not create a live award", () => {
    expect(buildPartnerBrief(valid)).toEqual({
      schema: "craftvaro.partner-brief.v1", status: "draft_for_review", market: "GB",
      organisation_kind: "letting_agent", source_product: "domureva", project_category: "maintenance",
      postcode_district: "AL1", property_count: 12, priority: "planned", scope: valid.scope, evidence_pack_requested: true,
    });
  });
  it("rejects unknown partner source, unsupported role and invalid counts", () => {
    for (const changes of [{ source: "unknown" }, { organisationKind: "admin" }, { propertyCount: "1.5" }, { propertyCount: "501" }, { propertyCount: "0" }, { district: "AL1 1AA" }, { priority: "emergency" }]) {
      expect(() => buildPartnerBrief({ ...valid, ...changes })).toThrow();
    }
  });
  it("accepts portfolio maintenance sources as review-only labels", () => {
    for (const source of ["dishbee", "mealdeck", "chefzhub", "other_business"]) {
      expect(buildPartnerBrief({ ...valid, source })).toMatchObject({ source_product: source, status: "draft_for_review", market: "GB" });
    }
  });
  it("blocks common private contact and address data from a reviewable summary", () => {
    for (const scope of ["Repair at 12 Main Street.", "Contact resident@example.com", "Please call 07700 900123", "Repair at AL1 1AA"]) {
      expect(() => buildPartnerBrief({ ...valid, scope })).toThrow("Remove");
    }
  });
});
