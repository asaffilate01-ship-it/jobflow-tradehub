export const procurementSources = [
  { id: "find-a-tender", name: "Find a Tender", url: "https://www.find-tender.service.gov.uk/", description: "Search UK public procurement notices and contract opportunities." },
  { id: "contracts-finder", name: "Contracts Finder", url: "https://www.contractsfinder.service.gov.uk/", description: "Explore published government and public-sector contract notices." },
  { id: "pfh", name: "Procurement for Housing", url: "https://www.procurementforhousing.co.uk/", description: "Explore housing procurement routes and supplier requirements." },
  { id: "lhc", name: "LHC Procurement Group", url: "https://www.lhcprocure.org.uk/", description: "Explore construction and property framework opportunities." },
] as const;
export type DeadlineState = "unknown" | "open" | "passed";
export function deadlineState(value: string | null, today = new Date().toISOString().slice(0, 10)): DeadlineState {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return "unknown";
  const date = new Date(value + "T00:00:00Z");
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== value) return "unknown";
  return value < today ? "passed" : "open";
}
type OpportunityRecord = {
  id: string; title: string; summary: string | null; council_name: string | null; postcode_area: string | null;
  source_reference: string | null; project_category: string; nation: string; opportunity_kind: string; published: boolean; deadline: string | null;
};
type Filters = { search: string; category: string; nation: string; kind: string; savedOnly: boolean; saved: ReadonlySet<string>; deadline: "all" | "open" | "passed"; admin: boolean };
export function filterOpportunityRecords<T extends OpportunityRecord>(rows: readonly T[], filters: Filters, today?: string): T[] {
  const search = filters.search.trim().toLowerCase();
  return rows.filter(r => (filters.admin || r.published) &&
    (!filters.category || r.project_category === filters.category) &&
    (!filters.nation || r.nation === filters.nation) &&
    (!filters.kind || r.opportunity_kind === filters.kind) &&
    (!filters.savedOnly || filters.saved.has(r.id)) &&
    (filters.deadline === "all" || deadlineState(r.deadline, today) === filters.deadline) &&
    [r.title, r.summary, r.council_name, r.postcode_area, r.source_reference].join(" ").toLowerCase().includes(search));
}
