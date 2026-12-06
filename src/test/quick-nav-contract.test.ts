// @vitest-environment node
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { quickNavEntries } from "@/lib/quick-navigation";

const read = (path: string) => readFileSync(new URL("../" + path, import.meta.url), "utf8");

describe("Craftvaro navigation integration contracts", () => {
  it("mounts a single palette per shell for one Ctrl/Cmd+K handler", () => {
    for (const layout of ["components/AppNav.tsx", "components/TraderLayout.tsx", "components/AdminLayout.tsx"]) {
      const content = read(layout);
      expect((content.match(/<QuickNavigate\b/g) ?? []).length).toBe(1);
    }
  });

  it("only contains existing static application route destinations", () => {
    const routes = read("App.tsx");
    for (const item of quickNavEntries) {
      const escaped = item.to.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const route = new RegExp('path="' + escaped + '"');
      expect(routes, "Missing route for " + item.label + ": " + item.to).toMatch(route);
    }
  });
});
