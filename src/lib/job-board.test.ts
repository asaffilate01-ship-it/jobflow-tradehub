import { describe, expect, it } from "vitest";
import { filterProjectListings, projectListingTitle } from "@/lib/job-board";
import type { JobBoardFilters } from "@/lib/job-board";

const fixtures = [
  { id: "a", requested_trade: "builder", city: "Luton", project_category: "renovation", status: "posted", title: "Private Lane 18" },
  { id: "b", requested_trade: "gas_engineer", city: "Leeds", project_category: "maintenance", status: "quoted", title: "21 High Street" },
  { id: "c", requested_trade: "electrician", city: "Luton", project_category: "retrofit", status: "awarded", title: "Confidential customer" },
  { id: "d", requested_trade: "builder", city: "London", project_category: "commercial", status: "completed", title: "Private project" },
];

const filters: JobBoardFilters = { search: "", category: "", phase: "all" };
const ids = (args: JobBoardFilters) => filterProjectListings(fixtures, args).map((job) => job.id);

describe("Craftvaro role-aware job board summaries", () => {
  it("groups open, working and finished states accurately", () => {
    expect(ids({ ...filters, phase: "open" })).toEqual(["a", "b"]);
    expect(ids({ ...filters, phase: "active" })).toEqual(["c"]);
    expect(ids({ ...filters, phase: "closed" })).toEqual(["d"]);
  });

  it("filters by category, trade or area without looking at private titles", () => {
    expect(ids({ ...filters, category: "renovation" })).toEqual(["a"]);
    expect(ids({ ...filters, search: "LUTON" })).toEqual(["a", "c"]);
    expect(ids({ ...filters, search: "gas engineer" })).toEqual(["b"]);
    expect(ids({ ...filters, search: "Private Lane" })).toEqual([]);
    expect(ids({ ...filters, search: "21 High Street" })).toEqual([]);
  });

  it("uses project taxonomy rather than customer-entered titles", () => {
    const label = projectListingTitle(fixtures[0]);
    expect(label).toContain("Builder");
    expect(label).toContain("Renovations");
    expect(label).not.toContain("Private Lane");
  });

  it("does not mutate the source order when applying filters", () => {
    const original = [...fixtures];
    filterProjectListings(fixtures, { ...filters, search: "luton", phase: "open" });
    expect(fixtures).toEqual(original);
  });
});
