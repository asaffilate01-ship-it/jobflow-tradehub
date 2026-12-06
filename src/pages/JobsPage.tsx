import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { BriefcaseBusiness, ChevronDown, ChevronRight, LockKeyhole, MapPin, Plus, RefreshCw, Search, SlidersHorizontal } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/contexts/AuthContext";
import { projectCategories } from "@/features/projects/catalog";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { filterProjectListings, projectListingTitle } from "@/lib/job-board";
import type { JobBoardPhase } from "@/lib/job-board";
import { usePageMeta } from "@/hooks/use-page-meta";

type JobCard = Pick<
  Database["public"]["Tables"]["jobs"]["Row"],
  | "id" | "requested_trade" | "city" | "status" | "created_at"
  | "project_category" | "budget_min" | "budget_max"
>;

const statusStyle: Record<string, string> = {
  posted: "border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300",
  quoted: "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  awarded: "border-indigo-500/30 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300",
  active: "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  paused: "border-border bg-muted text-muted-foreground",
  completed: "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  cancelled: "border-border bg-muted text-muted-foreground",
};

const phaseChoices: { value: JobBoardPhase; label: string }[] = [
  { value: "all", label: "All" },
  { value: "open", label: "Accepting quotes" },
  { value: "active", label: "In progress" },
  { value: "closed", label: "Finished" },
];

const PAGE_SIZE = 12;
const MAX_RECENT = 100;

const JobsPage = () => {
  usePageMeta("Craftvaro job board", "Browse project opportunities by trade, status and area on Craftvaro.");
  const { user, roles } = useAuth();
  const isCustomer = roles.includes("customer");
  const isTrade = roles.includes("trade");
  const isAdmin = roles.includes("admin");
  const roleSignature = roles.slice().sort().join("|");

  const [jobs, setJobs] = useState<JobCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [subscriptionActive, setSubscriptionActive] = useState<boolean | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [category, setCategory] = useState("");
  const [phase, setPhase] = useState<JobBoardPhase>("all");
  const [search, setSearch] = useState("");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  useEffect(() => {
    let current = true;
    if (!user || !isTrade || isAdmin) {
      setSubscriptionActive(isAdmin);
      return;
    }
    setSubscriptionActive(null);
    void supabase.from("subscribers")
      .select("tier,subscribed,subscription_end")
      .eq("user_id", user.id)
      .maybeSingle()
      .then(({ data, error: subscriptionError }) => {
        if (!current) return;
        if (subscriptionError) {
          setSubscriptionActive(false);
          return;
        }
        setSubscriptionActive(Boolean(
          data?.subscribed &&
          data.tier !== "free" &&
          (!data.subscription_end || new Date(data.subscription_end).getTime() > Date.now()),
        ));
      });
    return () => { current = false; };
  }, [user?.id, isTrade, isAdmin]);

  useEffect(() => {
    let current = true;
    const load = async () => {
      setLoading(true);
      setError("");
      // This is deliberately a *summary* projection. The former SELECT *
      // brought full customer addresses and raw titles into every browser.
      // Server RLS is still authoritative and needs PR #19's staged migration.
      const privateRequest = supabase.from("jobs")
        .select("id,requested_trade,city,status,created_at,project_category,budget_min,budget_max")
        .order("created_at", { ascending: false })
        .limit(MAX_RECENT);
      // The RPC returns only authorised, generic open leads to verified paid
      // traders. A customer/admin continues to read their RLS-authorised rows.
      const previewsRequest = user && isTrade
        ? supabase.rpc("list_project_job_previews", { p_job_id: null })
        : Promise.resolve({
            data: [] as Database["public"]["Functions"]["list_project_job_previews"]["Returns"],
            error: null,
          });
      const [privateResult, previewsResult] = await Promise.all([privateRequest, previewsRequest]);
      if (!current) return;
      if (privateResult.error || previewsResult.error) {
        setJobs([]);
        setError("Job listings could not be loaded. Please try again.");
      } else {
        const combined = new Map<string, JobCard>();
        for (const lead of previewsResult.data ?? []) {
          combined.set(lead.id, {
            id: lead.id,
            requested_trade: lead.requested_trade,
            city: lead.city,
            status: lead.status,
            created_at: lead.created_at,
            project_category: lead.project_category,
            budget_min: lead.budget_min,
            budget_max: lead.budget_max,
          });
        }
        // Authenticated owner/accepted-party rows take precedence where
        // database RLS expressly allows them, with no private columns fetched
        // into the general work queue.
        for (const job of privateResult.data ?? []) combined.set(job.id, job);
        setJobs([...combined.values()]
          .sort((left, right) => right.created_at.localeCompare(left.created_at))
          .slice(0, MAX_RECENT));
      }
      setLoading(false);
    };
    void load();
    return () => { current = false; };
  }, [user?.id, roleSignature, isTrade, reloadKey]);

  const filtered = useMemo(
    () => filterProjectListings(jobs, { search, category, phase }),
    [jobs, search, category, phase],
  );
  const visibleJobs = filtered.slice(0, visibleCount);

  const onFilterChange = () => setVisibleCount(PAGE_SIZE);
  const clearFilters = () => {
    setSearch("");
    setCategory("");
    setPhase("all");
    onFilterChange();
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 pb-8">
      <section className="relative overflow-hidden rounded-3xl border border-border/80 bg-card px-5 py-7 shadow-sm sm:px-8 sm:py-10 lg:px-10">
        <div className="pointer-events-none absolute -right-12 -top-20 h-56 w-56 rounded-full border-[36px] border-primary/5" aria-hidden="true" />
        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl space-y-3">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-primary">
              <BriefcaseBusiness className="h-4 w-4" aria-hidden="true" />
              Craftvaro project board
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              Work opportunities, clearly organised.
            </h1>
            <p className="text-sm leading-6 text-muted-foreground sm:text-base">
              Browse project summaries by trade, area and stage. Customer-provided details
              and contractor access remain governed by account permissions.
            </p>
          </div>
          {isCustomer && (
            <Button asChild className="min-h-12 w-full shrink-0 gap-2 font-semibold sm:w-auto">
              <Link to="/post-job"><Plus className="h-4 w-4" aria-hidden="true" /> Post a project</Link>
            </Button>
          )}
        </div>
      </section>

      <section aria-label="Filter projects" className="space-y-4 rounded-2xl border border-border/80 bg-card p-4 sm:p-5">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <SlidersHorizontal className="h-4 w-4 text-primary" aria-hidden="true" />
          Find a project
        </div>
        <div className="grid gap-3 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_auto] md:items-end">
          <div className="space-y-1.5">
            <label htmlFor="job-search" className="text-xs font-medium text-muted-foreground">
              Trade, category or town
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-muted-foreground" aria-hidden="true" />
              <Input
                id="job-search"
                type="search"
                placeholder="e.g. plumbing, Luton or retrofit"
                className="min-h-11 pl-9"
                value={search}
                maxLength={80}
                onChange={(event) => { setSearch(event.target.value); onFilterChange(); }}
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <label htmlFor="job-category" className="text-xs font-medium text-muted-foreground">
              Project category
            </label>
            <select
              id="job-category"
              className="min-h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              value={category}
              onChange={(event) => { setCategory(event.target.value); onFilterChange(); }}
            >
              <option value="">All categories</option>
              {projectCategories.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
            </select>
          </div>
          <Button type="button" variant="outline" className="min-h-11 gap-2" onClick={clearFilters}>
            Clear filters
          </Button>
        </div>
        <div role="group" aria-label="Project stage" className="-mx-1 flex gap-2 overflow-x-auto px-1 py-1">
          {phaseChoices.map((item) => {
            const active = item.value === phase;
            return (
              <button
                key={item.value}
                type="button"
                aria-pressed={active}
                onClick={() => { setPhase(item.value); onFilterChange(); }}
                className={
                  "min-h-11 shrink-0 rounded-full border px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring " +
                  (active ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground")
                }
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </section>

      {isTrade && subscriptionActive === false && (
        <section className="flex flex-wrap items-center gap-3 rounded-xl border border-primary/20 bg-primary/5 p-4">
          <LockKeyhole className="h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold">Not seeing the work you expect?</p>
            <p className="text-xs leading-5 text-muted-foreground">
              Some opportunities require an active trade subscription and completed verification.
              Paid access does not by itself confirm a job award.
            </p>
          </div>
          <Button asChild variant="outline" size="sm" className="min-h-11 shrink-0">
            <Link to="/subscription">View plans</Link>
          </Button>
        </section>
      )}

      <section aria-label="Project listings" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground" role="status" aria-live="polite">
            {loading ? "Loading projects…" : error ? "Project list unavailable" : String(filtered.length) + " projects in the latest " + String(MAX_RECENT) + " accessible records"}
          </p>
          <Button type="button" variant="ghost" size="sm" className="min-h-11 gap-2" onClick={() => setReloadKey((value) => value + 1)} disabled={loading}>
            <RefreshCw className="h-4 w-4" aria-hidden="true" /> Refresh
          </Button>
        </div>

        {error && !loading ? (
          <div className="rounded-2xl border border-destructive/40 bg-card p-6" role="alert">
            <h2 className="font-semibold">Projects could not be loaded</h2>
            <p className="mt-2 text-sm text-muted-foreground">{error}</p>
            <Button type="button" variant="outline" className="mt-4 min-h-11" onClick={() => setReloadKey((value) => value + 1)}>
              Retry
            </Button>
          </div>
        ) : loading ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-busy="true">
            {Array.from({ length: 6 }, (_, i) => (
              <div key={i} className="space-y-4 rounded-2xl border border-border/80 bg-card p-5">
                <div className="skeleton-shimmer h-10 w-10 rounded-xl" />
                <div className="skeleton-shimmer h-5 w-3/4 rounded-md" />
                <div className="skeleton-shimmer h-4 w-2/5 rounded-md" />
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-card px-6 py-12 text-center">
            <BriefcaseBusiness className="mx-auto h-9 w-9 text-muted-foreground" aria-hidden="true" />
            <h2 className="mt-3 text-lg font-semibold">No matching projects</h2>
            <p className="mx-auto mt-2 max-w-lg text-sm text-muted-foreground">
              Try another trade, category or status. Access to opportunities also depends on your account role and subscription.
            </p>
            <Button variant="outline" className="mt-5 min-h-11" onClick={clearFilters}>Reset search</Button>
          </div>
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {visibleJobs.map((job) => (
                <Link
                  key={job.id}
                  to={"/jobs/" + job.id}
                  aria-label={"View " + projectListingTitle(job) + " in " + (job.city || "area unavailable")}
                  className="group flex min-w-0 flex-col gap-4 rounded-2xl border border-border/80 bg-card p-5 transition-colors hover:border-primary/40 hover:bg-secondary/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <BriefcaseBusiness className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <Badge variant="outline" className={statusStyle[job.status] ?? "border-border"}>
                      {job.status.replace(/_/g, " ")}
                    </Badge>
                  </div>
                  <div className="min-w-0 flex-1 space-y-2">
                    <h3 className="text-base font-semibold leading-snug text-foreground group-hover:text-primary">
                      {projectListingTitle(job)}
                    </h3>
                    <p className="flex items-center gap-2 text-sm text-muted-foreground">
                      <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
                      {job.city || "Area not listed"} · Summary only
                    </p>
                    {isCustomer || isAdmin || subscriptionActive === true ? (
                      job.budget_min !== null || job.budget_max !== null ? (
                        <p className="text-sm font-medium text-foreground">
                          Customer's indicated budget: £{job.budget_min?.toLocaleString("en-GB") ?? "?"} – £{job.budget_max?.toLocaleString("en-GB") ?? "?"}
                        </p>
                      ) : (
                        <p className="text-xs text-muted-foreground">Budget not specified</p>
                      )
                    ) : (
                      <p className="text-xs text-muted-foreground">
                        Full budget details depend on your account entitlements.
                      </p>
                    )}
                  </div>
                  <div className="flex items-center justify-between border-t border-border/60 pt-3 text-sm font-medium text-primary">
                    <span>View project details</span>
                    <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                  </div>
                </Link>
              ))}
            </div>
            {visibleCount < filtered.length && (
              <div className="flex justify-center">
                <Button type="button" variant="outline" className="min-h-11" onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}>
                  <ChevronDown className="mr-2 h-4 w-4" aria-hidden="true" />
                  Show more projects
                </Button>
              </div>
            )}
          </>
        )}
        {!loading && !error && (
          <p className="text-center text-xs leading-5 text-muted-foreground">
            Project summaries are indicative. Verification, award, contact details and exact site access are governed separately.
          </p>
        )}
      </section>
    </div>
  );
};

export default JobsPage;
