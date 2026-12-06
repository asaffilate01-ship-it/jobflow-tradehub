// @vitest-environment node
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const source = (relative: string) =>
  readFileSync(new URL(`../../${relative}`, import.meta.url), "utf8");

describe("Craftvaro release safety contracts", () => {
  it("never lets production use an unpinned major Supabase CLI", () => {
    const workflow = source(".github/workflows/deploy-supabase.yml");
    expect(workflow).toMatch(/version:\s*2\.81\.3/);
    expect(workflow).not.toMatch(/version:\s*latest/);
    expect(workflow).toContain("confirm_project_ref");
    expect(workflow).toContain('if [ "$CONFIRM_PROJECT_REF" != "$SUPABASE_PROJECT_ID" ]');
    expect(workflow).toContain("dry_run_only");
    expect(workflow).toMatch(/default:\s*true/);
    expect(workflow).toContain("supabase db push --dry-run");
  });

  it("does not broadcast a customer's original title or exact postcode from the job form", () => {
    const page = source("src/pages/PostJobPage.tsx");
    const start = page.indexOf("await notifyRole({");
    const end = page.indexOf("await notify({", start);
    expect(start).toBeGreaterThan(0);
    expect(end).toBeGreaterThan(start);
    const broadcast = page.slice(start, end);
    expect(page).toContain("privateJobLeadAlert()");
    expect(broadcast).toContain("body: safeAlert.body");
    expect(broadcast).not.toContain("form.postcode");
    expect(broadcast).not.toContain("form.title");
    expect(broadcast).not.toContain("form.address_line1");
  });

  it("keeps every evidence upload path behind the shared job-first formatter", () => {
    for (const filename of [
      "src/pages/JobDetailPage.tsx",
      "src/pages/EvidenceCameraPage.tsx",
      "src/pages/SiteEvidenceProjectPage.tsx",
    ]) {
      const page = source(filename);
      expect(page).toContain("makeEvidenceStoragePath(");
      expect(page).not.toContain("${user.id}/${id}/");
      expect(page).not.toContain("${jobId}/uploads/${Date.now()}");
    }
  });
});
