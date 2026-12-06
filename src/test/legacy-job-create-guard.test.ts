// @vitest-environment node
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const jobBoard = readFileSync(new URL("../pages/JobsPage.tsx", import.meta.url), "utf8");
const routes = readFileSync(new URL("../App.tsx", import.meta.url), "utf8");

describe("one canonical Craftvaro job-posting workflow", () => {
  it("does not allow an inline insert that bypasses privacy review and notifications", () => {
    expect(jobBoard).not.toMatch(/from\(["']jobs["']\)\s*\.insert\(/);
    expect(jobBoard).not.toContain("handlePostJob");
    expect(jobBoard).not.toContain("showForm");
    expect(jobBoard).toContain('to="/post-job"');
  });

  it("restricts the reviewed posting route to customer/admin roles", () => {
    expect(routes).toMatch(/path="\/post-job"[\\s\\S]{0,130}allowedRoles=\\{\\["customer", "admin"\\]\\}/);
  });

  it("does not fetch raw address, postcode, description or original customer title into general listing cards", () => {
    const selectCall = jobBoard.match(/\.from\("jobs"\)[\s\S]{0,200}\.select\("([^"]+)"\)/);
    expect(selectCall).not.toBeNull();
    const columns = selectCall?.[1].split(",") ?? [];
    for (const privateColumn of ["address_line1","postcode","customer_profile_id","title","description","scope_notes"]) {
      expect(columns).not.toContain(privateColumn);
    }
    expect(jobBoard).not.toContain('.select("*")');
  });
});
