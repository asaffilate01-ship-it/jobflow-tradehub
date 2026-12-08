import { describe, expect, it } from "vitest";
import { getTierByProductId, SUBSCRIPTION_TIERS } from "./subscriptions";

describe("Craftvaro subscription catalogue", () => {
  it("preserves the established GBP plan prices and product mapping", () => {
    expect(SUBSCRIPTION_TIERS.free.price).toBe(0);
    expect(SUBSCRIPTION_TIERS.basic.price).toBe(29);
    expect(SUBSCRIPTION_TIERS.premium.price).toBe(79);
    expect(getTierByProductId(null)).toBe("free");
    expect(getTierByProductId("unknown")).toBe("free");
    expect(getTierByProductId(SUBSCRIPTION_TIERS.basic.product_id)).toBe("basic");
    expect(getTierByProductId(SUBSCRIPTION_TIERS.premium.product_id)).toBe("premium");
  });

  it("does not sell unrestricted access to private customer contacts", () => {
    const basic = SUBSCRIPTION_TIERS.basic.features.join(" ");
    expect(basic).toContain("after verification");
    expect(basic).toContain("customer authorisation");
    expect(basic).not.toContain("Full job details & customer contact");
  });
});
