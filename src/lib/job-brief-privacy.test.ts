import { describe, expect, it } from "vitest";
import { findJobBriefPrivateDetails, privacySignalLabels } from "@/lib/job-brief-privacy";

describe("local job-brief privacy prompts", () => {
  it("detects contact details and precise location in customer-authored fields", () => {
    expect(findJobBriefPrivateDetails(
      "Kitchen refit at 14 Confidential Road",
      "Email homeowner@example.test or call 07700 900123, postcode LU3 1AA",
    )).toEqual(["email", "phone", "postcode", "street"]);
  });

  it("does not flag useful trade scopes without personal location or contact details", () => {
    expect(findJobBriefPrivateDetails(
      "Kitchen refit",
      "Install 12 square metres of tiles and relocate two radiators; quotes to include materials.",
    )).toEqual([]);
  });

  it("identifies compact UK postcodes, international UK mobile prefix and anonymises labels", () => {
    expect(findJobBriefPrivateDetails("Work near EC1A1BB")).toContain("postcode");
    expect(findJobBriefPrivateDetails("Call +44 7700 900123")).toContain("phone");
    expect(privacySignalLabels.street).toBe("street address");
  });
});
