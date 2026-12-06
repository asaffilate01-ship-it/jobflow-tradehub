import { categoryLabel } from "@/features/projects/catalog";

export type JobBoardPhase = "all" | "open" | "active" | "closed";

export type ProjectListing = {
  requested_trade: string;
  city: string | null;
  project_category: string | null;
  status: string;
};

export type JobBoardFilters = {
  search: string;
  category: string;
  phase: JobBoardPhase;
};

const phases: Record<Exclude<JobBoardPhase, "all">, readonly string[]> = {
  open: ["posted", "quoted"],
  active: ["awarded", "active", "paused"],
  closed: ["completed", "cancelled"],
};

export function tradeLabel(value: string): string {
  const readable = value.replace(/_/g, " ");
  return readable.charAt(0).toUpperCase() + readable.slice(1);
}

/** No customer-supplied title or address enters the general jobs-board cards. */
export function projectListingTitle(job: ProjectListing): string {
  return tradeLabel(job.requested_trade) + " · " + categoryLabel(job.project_category ?? "maintenance");
}

/** Only search non-sensitive summary fields already authorised by the server. */
export function filterProjectListings<T extends ProjectListing>(
  listings: readonly T[],
  filters: JobBoardFilters,
): T[] {
  const search = filters.search.trim().toLocaleLowerCase();
  return listings.filter((job) => {
    if (filters.category && job.project_category !== filters.category) return false;
    if (filters.phase !== "all" && !phases[filters.phase].includes(job.status)) return false;
    if (!search) return true;
    const searchable = [
      tradeLabel(job.requested_trade),
      job.city ?? "",
      categoryLabel(job.project_category ?? "maintenance"),
    ].join(" ").toLocaleLowerCase();
    return searchable.includes(search);
  });
}
