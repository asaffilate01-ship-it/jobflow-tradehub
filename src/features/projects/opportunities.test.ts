import { describe, expect, it } from "vitest";
import { deadlineState, filterOpportunityRecords, procurementSources } from "./opportunities";

const row = { id: "one", title: "Council repairs", summary: "Roofing", council_name: "Test council", postcode_area: "LU", source_reference: "REF-1", project_category: "maintenance", nation: "England", opportunity_kind: "tender", published: true, deadline: "2026-12-11" };
const rows = [row, { ...row, id: "two", published: false }, { ...row, id: "three", deadline: "2026-12-09" }, { ...row, id: "four", deadline: null }];
const filters = { search: "", category: "", nation: "", kind: "", savedOnly: false, saved: new Set<string>(), deadline: "all" as const, admin: false };
describe("procurement opportunity discovery", () => {
  it("does not show unpublished records outside the admin view", () => {
    expect(filterOpportunityRecords(rows, filters).map(r => r.id)).toEqual(["one", "three", "four"]);
    expect(filterOpportunityRecords(rows, { ...filters, admin: true }).length).toBe(4);
  });
  it("distinguishes unknown, passed and future dates", () => {
    expect(deadlineState(null, "2026-12-10")).toBe("unknown");
    expect(deadlineState("2026-02-30", "2026-12-10")).toBe("unknown");
    expect(deadlineState("2026-12-10", "2026-12-10")).toBe("open");
    expect(filterOpportunityRecords(rows, { ...filters, deadline: "open" }, "2026-12-10").map(r => r.id)).toEqual(["one"]);
    expect(filterOpportunityRecords(rows, { ...filters, deadline: "passed" }, "2026-12-10").map(r => r.id)).toEqual(["three"]);
  });
  it("supports search and verified saved IDs", () => {
    expect(filterOpportunityRecords(rows, { ...filters, savedOnly: true, saved: new Set(["one", "two"]), search: " roofing " }).map(r => r.id)).toEqual(["one"]);
    expect(filterOpportunityRecords(rows, { ...filters, kind: "funding" })).toEqual([]);
    expect(procurementSources.every(s => new URL(s.url).protocol === "https:")).toBe(true);
  });
});
