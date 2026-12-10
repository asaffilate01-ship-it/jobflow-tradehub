import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import type { SubscriptionTier } from "@/lib/subscriptions";
import { resolveMembership } from "@/lib/subscription-state";

const TIER_RANK: Record<SubscriptionTier, number> = { free: 0, basic: 1, premium: 2 };
type Snapshot = { owner: string | null; tier: SubscriptionTier; subscriptionEnd: string | null; loading: boolean; error: boolean; refreshError: boolean };
const empty = (owner: string | null, loading = false): Snapshot => ({ owner, tier: "free", subscriptionEnd: null, loading, error: false, refreshError: false });

/** Server-backed membership view; RLS and server actions remain authoritative. */
export function useSubscription() {
  const { user } = useAuth();
  const owner = user?.id ?? null;
  const [snapshot, setSnapshot] = useState<Snapshot>(() => empty(owner, !!owner));
  const generation = useRef(0);
  const load = useCallback(async (syncStripe = false) => {
    const request = ++generation.current;
    setSnapshot(empty(owner, !!owner));
    if (!owner) return;
    let refreshError = false;
    try {
      if (syncStripe) {
        try {
          const { error } = await supabase.functions.invoke("check-subscription");
          refreshError = !!error;
        } catch { refreshError = true; }
      }
      if (generation.current !== request) return;
      const { data, error } = await supabase.from("subscribers")
        .select("tier, subscribed, subscription_end").eq("user_id", owner).maybeSingle();
      if (generation.current !== request) return;
      if (error) throw error;
      setSnapshot({ ...empty(owner), ...resolveMembership(data), refreshError });
    } catch {
      if (generation.current === request) setSnapshot({ ...empty(owner), error: true, refreshError });
    }
  }, [owner]);
  useEffect(() => {
    void load();
    return () => { generation.current++; };
  }, [load]);
  const refresh = useCallback(() => load(true), [load]);
  const current = snapshot.owner === owner ? snapshot : empty(owner, !!owner);
  const hasTier = useCallback((required: SubscriptionTier) =>
    !current.loading && !current.error && TIER_RANK[current.tier] >= TIER_RANK[required],
  [current.loading, current.error, current.tier]);
  return { tier: current.tier, subscriptionEnd: current.subscriptionEnd, loading: current.loading,
    error: current.error, refreshError: current.refreshError, refresh, hasTier };
}
