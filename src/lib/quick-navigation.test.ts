import { describe, expect, it } from "vitest";
import { getQuickNavEntries, quickNavEntries } from "@/lib/quick-navigation";

const paths = (roles: Parameters<typeof getQuickNavEntries>[0], signedIn: boolean) =>
  getQuickNavEntries(roles, signedIn).map(item => item.to);

describe("role-aware Craftvaro quick navigation", () => {
  it("offers public discovery but not private portals to signed-out users", () => {
    const routes = paths([], false);
    expect(routes).toContain("/jobs");
    expect(routes).toContain("/marketplace");
    expect(routes).toContain("/commercial-partners");
    expect(routes).toContain("/login");
    for (const gated of ["/admin", "/dashboard", "/my-projects", "/driver", "/profile-setup"]) {
      expect(routes).not.toContain(gated);
    }
  });

  it("makes the reviewed customer post route available only to customer/admin", () => {
    expect(paths(["customer"], true)).toContain("/post-job");
    expect(paths(["admin"], true)).toContain("/post-job");
    expect(paths(["trade"], true)).not.toContain("/post-job");
    expect(paths(["driver"], true)).not.toContain("/post-job");
  });

  it("shows trader routes, but never admin/driver links to traders", () => {
    const routes = paths(["trade"], true);
    expect(routes).toContain("/dashboard");
    expect(routes).toContain("/site-evidence");
    expect(routes).not.toContain("/admin/kyc-review");
    expect(routes).not.toContain("/driver/deliveries");
    expect(routes).not.toContain("/login");
  });

  it("keeps driver, admin and agent destinations distinct", () => {
    expect(paths(["driver"], true)).toContain("/driver/kyc-upload");
    expect(paths(["driver"], true)).not.toContain("/dashboard");
    expect(paths(["admin"], true)).toContain("/admin/integration-operations");
    expect(paths(["agent"], true)).toContain("/agent/referrals");
    expect(paths(["agent"], true)).not.toContain("/admin");
  });

  it("uses unique route names and no dynamic private project records", () => {
    const all = quickNavEntries.map(item => item.to);
    expect(new Set(all).size).toBe(all.length);
    expect(all.every(path => path.startsWith("/") && !path.includes(":") && !path.includes("?"))).toBe(true);
    expect(all).not.toContain("/jobs/123");
  });
});
