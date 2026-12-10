import { describe, expect, it } from "vitest";
import { resolveMembership, safeBillingUrl } from "./subscription-state";

describe("membership boundary", () => {
  const now = Date.parse("2026-12-10T09:00:00Z");
  it("only admits known active tiers with valid expiry", () => {
    expect(resolveMembership({ subscribed: true, tier: "premium", subscription_end: "2026-12-11T09:00:00Z" }, now).tier).toBe("premium");
    for (const end of ["invalid", "2026-12-10T09:00:00Z", "2026-12-09T09:00:00Z"]) {
      expect(resolveMembership({ subscribed: true, tier: "premium", subscription_end: end }, now).tier).toBe("free");
    }
    expect(resolveMembership({ subscribed: false, tier: "premium", subscription_end: null }, now).tier).toBe("free");
    expect(resolveMembership({ subscribed: true, tier: "enterprise", subscription_end: null }, now).tier).toBe("free");
    expect(resolveMembership(null, now).tier).toBe("free");
  });
  it("only allows expected Stripe hosted HTTPS URLs", () => {
    expect(safeBillingUrl("https://checkout.stripe.com/c/pay/cs_test_example", "checkout")).not.toBeNull();
    expect(safeBillingUrl("https://billing.stripe.com/p/session/example", "portal")).not.toBeNull();
    for (const url of ["javascript:alert(1)", "https://checkout.stripe.com.example.com", "https://evil@checkout.stripe.com", "http://checkout.stripe.com", "https://checkout.stripe.com:444", "https://billing.stripe.com/session"]) {
      expect(safeBillingUrl(url, "checkout")).toBeNull();
    }
  });
});
