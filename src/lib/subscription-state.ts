import type { SubscriptionTier } from "./subscriptions";
type StoredMembership = { tier: string | null; subscribed: boolean | null; subscription_end: string | null };
export function resolveMembership(row: StoredMembership | null, now = Date.now()): {
  tier: SubscriptionTier; subscriptionEnd: string | null;
} {
  if (!row?.subscribed || (row.tier !== "basic" && row.tier !== "premium")) return { tier: "free", subscriptionEnd: null };
  const expiry = row.subscription_end === null ? null : Date.parse(row.subscription_end);
  if (expiry !== null && (!Number.isFinite(expiry) || expiry <= now)) return { tier: "free", subscriptionEnd: null };
  return { tier: row.tier, subscriptionEnd: row.subscription_end };
}
export function safeBillingUrl(value: unknown, kind: "checkout" | "portal"): string | null {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value);
    const host = kind === "checkout" ? "checkout.stripe.com" : "billing.stripe.com";
    return url.protocol === "https:" && url.hostname === host && !url.port && !url.username && !url.password ? url.href : null;
  } catch { return null; }
}
