import { describe, expect, it } from "vitest";
import { deriveProjectPulse, type ProjectPulseInput } from "@/lib/project-pulse";

const build = (overrides: Partial<ProjectPulseInput> = {}): ProjectPulseInput => ({
  status: "posted",
  quotes: [],
  tasks: [],
  snags: [],
  dailyLogs: [],
  ...overrides,
});

describe("read-only customer project pulse", () => {
  it("distinguishes an actual submitted offer from no offers", () => {
    expect(deriveProjectPulse(build()).stageLabel).toBe("Awaiting offers");
    expect(deriveProjectPulse(build({ quotes: [{ status: "submitted" }] })).headline)
      .toBe("Quotations ready to review");
    expect(deriveProjectPulse(build({ quotes: [{ status: "rejected" }] })).stageLabel)
      .toBe("Awaiting offers");
  });

  it("highlights recorded open snags, never inventing completion", () => {
    const pulse = deriveProjectPulse(build({
      status: "active", snags: [{ status: "open" }, { status: "fixed" }],
      tasks: [{ status: "done" }],
    }));
    expect(pulse.headline).toBe("Review outstanding snags");
    expect(pulse.detail).toContain("1 snag item is");
  });

  it("uses real task and site-log state for an active job", () => {
    expect(deriveProjectPulse(build({
      status: "active",
      tasks: [{ status: "done" }, { status: "in_progress" }],
    })).detail).toContain("1 of 2 tasks");
    expect(deriveProjectPulse(build({
      status: "awarded",
      dailyLogs: [{ log_date: "2026-12-06" }],
    })).detail).toContain("recorded site updates");
  });

  it("preserves cancelled, paused and completed states above other signals", () => {
    expect(deriveProjectPulse(build({ status: "completed", snags: [{ status: "open" }] })).stageLabel).toBe("Completed");
    expect(deriveProjectPulse(build({ status: "cancelled", quotes: [{ status: "submitted" }] })).stageLabel).toBe("Closed");
    expect(deriveProjectPulse(build({ status: "paused" })).tone).toBe("attention");
  });
});
