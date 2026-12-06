import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import CustomerPortalPage from "@/pages/CustomerPortalPage";

type Response = { data: unknown; error: { message: string } | null };

const mocks = vi.hoisted(() => ({
  from: vi.fn(),
}));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: { from: mocks.from },
}));
vi.mock("@/contexts/AuthContext", () => ({
  useAuth: () => ({ user: { id: "customer-test" } }),
}));
vi.mock("@/hooks/use-page-meta", () => ({
  usePageMeta: () => undefined,
}));
vi.mock("@/hooks/use-evidence-urls", () => ({
  useEvidenceUrls: () => ({}),
}));

const job = {
  id: "00000000-0000-4000-8000-000000000021",
  title: "Kitchen refurbishment",
  requested_trade: "builder",
  city: "Luton",
  postcode: "LU3 1AA",
  status: "posted",
  description: "Replace existing cabinets",
  budget_min: 1000,
  budget_max: 2000,
  created_at: "2026-12-01",
};

class Query {
  constructor(private readonly result: Response) {}
  select() { return this; }
  eq() { return this; }
  order() { return this; }
  limit() { return Promise.resolve(this.result); }
  then(resolve: (value: Response) => unknown, reject?: (reason: unknown) => unknown) {
    return Promise.resolve(this.result).then(resolve, reject);
  }
}

const responses = new Map<string, Response>();
const mount = () => render(
  <MemoryRouter>
    <CustomerPortalPage />
  </MemoryRouter>,
);

describe("customer project status honesty", () => {
  beforeEach(() => {
    responses.clear();
    responses.set("jobs", { data: [job], error: null });
    for (const name of ["job_milestones", "job_tasks", "daily_logs", "job_media", "snag_items", "quotes"]) {
      responses.set(name, { data: [], error: null });
    }
    mocks.from.mockReset();
    mocks.from.mockImplementation((table: string) => new Query(
      responses.get(table) ?? { data: null, error: { message: "Unexpected table" } },
    ));
  });

  it("shows a deterministic pulse only after all project data loads", async () => {
    mount();
    fireEvent.click(await screen.findByRole("button", { name: /Kitchen refurbishment/ }));
    expect(await screen.findByRole("heading", { name: "Your project is posted" })).toBeInTheDocument();
    expect(screen.getByText(/Based on the project records currently available/)).toBeInTheDocument();
    expect(screen.getByText(/no submitted quotations/i)).toBeInTheDocument();
  });

  it("does not claim zero tasks or finances after a partial backend failure", async () => {
    responses.set("job_tasks", { data: null, error: { message: "Backend unavailable" } });
    mount();
    fireEvent.click(await screen.findByRole("button", { name: /Kitchen refurbishment/ }));
    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(screen.getByText(/Project details are temporarily unavailable/)).toBeInTheDocument();
    expect(screen.queryByText("No tasks created yet.")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Retry loading project" })).toBeInTheDocument();
  });

  it("distinguishes an owner-project list error from genuinely no jobs", async () => {
    responses.set("jobs", { data: null, error: { message: "Network failed" } });
    mount();
    await waitFor(() => expect(screen.getByRole("alert")).toBeInTheDocument());
    expect(screen.getByRole("heading", { name: "Could not load your projects" })).toBeInTheDocument();
    expect(screen.queryByText("You haven't posted any jobs yet.")).not.toBeInTheDocument();
  });
});
