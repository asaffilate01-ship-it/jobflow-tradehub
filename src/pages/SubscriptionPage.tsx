import { useEffect, useRef, useState } from "react";
import { safeBillingUrl } from "@/lib/subscription-state";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Check, Crown, Zap, Star, Loader2, ExternalLink, RefreshCw } from "lucide-react";
import { SUBSCRIPTION_TIERS, type SubscriptionTier } from "@/lib/subscriptions";
import { useSubscription } from "@/hooks/use-subscription";
import { usePageMeta } from "@/hooks/use-page-meta";

const SubscriptionPage = () => {
  usePageMeta("Plans & pricing", "Compare Craftvaro Free, Basic and Premium plans for trade businesses.");
  const { user } = useAuth();
  const { tier: currentTier, subscriptionEnd, loading, error, refreshError, refresh } = useSubscription();
  const [checkoutLoading, setCheckoutLoading] = useState<string | null>(null);

  const [billingLink, setBillingLink] = useState<{ owner: string; url: string; kind: "checkout" | "portal" } | null>(null);
  const busy = useRef(false);
  const owner = user?.id;
  const currentOwner = useRef(owner);
  useEffect(() => { currentOwner.current = owner; setBillingLink(null); }, [owner]);

  // Re-verify against Stripe once on mount so a fresh checkout is picked up.
  useEffect(() => {
    if (user) refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);


  const requestBilling = async (kind: "checkout" | "portal", priceId?: string) => {
    if (!owner || error || loading || busy.current) return;
    if (kind === "checkout" && (currentTier !== "free" || refreshError)) return;
    busy.current = true;
    setCheckoutLoading(priceId ?? "portal");
    setBillingLink(null);
    try {
      const result = kind === "checkout"
        ? await supabase.functions.invoke("create-checkout", { body: { priceId } })
        : await supabase.functions.invoke("customer-portal");
      if (result.error) throw result.error;
      const url = safeBillingUrl(result.data?.url, kind);
      if (!url) throw new Error("The billing link is temporarily unavailable.");
      if (currentOwner.current === owner) setBillingLink({ owner, url, kind });
    } catch {
      if (currentOwner.current === owner) toast.error("Could not prepare billing. Please try again.");
    } finally {
      busy.current = false;
      setCheckoutLoading(null);
    }
  };

  const handleCheckout = (priceId: string) => requestBilling("checkout", priceId);
  const handleManage = () => requestBilling("portal");

  const tierIcons: Record<SubscriptionTier, typeof Star> = {
    free: Star,
    basic: Zap,
    premium: Crown,
  };

  const tierColors: Record<SubscriptionTier, string> = {
    free: "border-border",
    basic: "border-info/40 shadow-info/10",
    premium: "border-primary/40 shadow-primary/10 glow",
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="glass-card max-w-lg mx-auto p-6 space-y-4" role="alert">
        <h1 className="text-xl font-semibold">Membership status unavailable</h1>
        <p className="text-sm text-muted-foreground">We could not check your membership. Retry rather than purchase a duplicate subscription.</p>
        <Button onClick={refresh}>Retry membership check</Button>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="text-center">
        <h1 className="text-3xl font-bold tracking-tight">Choose Your Plan</h1>
        <p className="text-muted-foreground mt-2">Find suitable work and manage your trade business</p>
      </div>

      {refreshError && <div role="status" className="rounded-lg border p-4 text-sm">Stripe refresh was unavailable. Showing the stored membership record. <Button variant="link" onClick={refresh}>Retry</Button></div>}
      {billingLink && billingLink.owner === owner && (
        <div role="status" className="glass-card p-4 flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
          <p className="text-sm">Your secure Stripe {billingLink.kind === "checkout" ? "checkout" : "billing portal"} link is ready. Continue to Stripe to confirm.</p>
          <Button asChild><a href={billingLink.url} target="_blank" rel="noopener noreferrer">Continue to Stripe <ExternalLink className="h-4 w-4 ml-2" /></a></Button>
        </div>
      )}
      {currentTier !== "free" && (
        <div className="glass-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <span className="text-sm text-muted-foreground">Current plan: </span>
            <span className="font-semibold text-foreground">{SUBSCRIPTION_TIERS[currentTier].name}</span>
            {subscriptionEnd && (
              <span className="text-xs text-muted-foreground ml-2">
                Current period ends {new Date(subscriptionEnd).toLocaleDateString()}
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="ghost" size="sm" onClick={refresh} className="gap-1">
              <RefreshCw className="h-3.5 w-3.5" /> Refresh
            </Button>
            <Button variant="outline" size="sm" onClick={handleManage} disabled={checkoutLoading !== null} className="gap-1">
              <ExternalLink className="h-3.5 w-3.5" /> Manage Subscription
            </Button>
          </div>
        </div>
      )}


      <div className="rounded-xl border border-border bg-muted/30 p-4 text-sm text-muted-foreground">
        <p className="font-semibold text-foreground">Membership, verification and job access are separate.</p>
        <p className="mt-1">Paid membership does not guarantee enquiries or awarded work. Marketplace participation depends on verification, relevant credentials and availability. Private customer details must only be used with authorisation for the relevant job.</p>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        {(Object.entries(SUBSCRIPTION_TIERS) as [SubscriptionTier, typeof SUBSCRIPTION_TIERS[SubscriptionTier]][]).map(
          ([key, tier]) => {
            const Icon = tierIcons[key];
            const isCurrent = key === currentTier;
            return (
              <div
                key={key}
                className={`glass-card p-6 space-y-6 relative ${tierColors[key]} ${isCurrent ? "ring-2 ring-primary" : ""}`}
              >
                {isCurrent && (
                  <Badge className="absolute -top-3 left-1/2 -translate-x-1/2 bg-primary text-primary-foreground">
                    Your Plan
                  </Badge>
                )}
                <div className="text-center space-y-2">
                  <Icon className="h-8 w-8 mx-auto text-primary" />
                  <h2 className="text-xl font-bold">{tier.name}</h2>
                  <div className="text-3xl font-bold text-gradient">
                    {tier.price === 0 ? "Free" : `£${tier.price}`}
                    {tier.price > 0 && <span className="text-sm font-normal text-muted-foreground">/mo</span>}
                  </div>
                </div>

                <ul className="space-y-3">
                  {tier.features.map((f) => (
                    <li key={f} className="flex items-start gap-2 text-sm">
                      <Check className="h-4 w-4 text-success shrink-0 mt-0.5" />
                      <span className="text-muted-foreground">{f}</span>
                    </li>
                  ))}
                </ul>

                <div className="pt-2">
                  {key === "free" ? (
                    <Button variant="outline" className="w-full" disabled>
                      {isCurrent ? "Current Plan" : "Free"}
                    </Button>
                  ) : isCurrent ? (
                    <Button variant="outline" className="w-full" onClick={handleManage} disabled={checkoutLoading !== null}>
                      Manage Plan
                    </Button>
                  ) : currentTier !== "free" ? (
                    <Button variant="outline" className="w-full" onClick={handleManage} disabled={checkoutLoading !== null}>
                      Manage or change plan
                    </Button>
                  ) : (
                    <Button
                      className="w-full font-semibold gap-2"
                      onClick={() => handleCheckout(tier.price_id!)}
                      disabled={checkoutLoading !== null || refreshError}
                    >
                      {checkoutLoading === tier.price_id ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Zap className="h-4 w-4" />
                      )}
                      Subscribe — £{tier.price}/mo
                    </Button>
                  )}
                </div>
              </div>
            );
          }
        )}
      </div>
    </div>
  );
};

export default SubscriptionPage;
