import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import JobsPage from "@/pages/JobsPage";

const mock = vi.hoisted(() => ({
  from: vi.fn(),
  rpc: vi.fn(),
  useAuth: vi.fn(),
}));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: { from: mock.from, rpc: mock.rpc },
}));
vi.mock("@/contexts/AuthContext", () => ({
  useAuth: mock.useAuth,
}));
vi.mock("@/hooks/use-page-meta", () => ({
  usePageMeta: () => undefined,
}));

const jobs = [
  {
    id: "00000000-0000-4000-8000-000000000021",
    requested_trade: "builder",
    city: "Luton",
    status: "posted",
    created_at: "2026-12-01T09:00:00Z",
    project_category: "renovation",
    budget_min: 200,
    budget_max: 800,
  },
  {
    id: "00000000-0000-4000-8000-000000000022",
    requested_trade: "electrician",
    city: "Bedford",
    status: "completed",
    created_at: "2026-11-29T09:00:00Z",
    project_category: "retrofit",
    budget_min: null,
    budget_max: null,
  },
];

const renderBoard = () => render(
  <MemoryRouter initialEntries={["/jobs"]}>
    <JobsPage />
  </MemoryRouter>,
);

describe("jobs board and canonical job posting", () => {
  beforeEach(() => {
    mock.from.mockReset();
    mock.rpc.mockReset();
    mock.useAuth.mockReturnValue({ user: { id: "customer-1" }, roles: ["customer"] });
    mock.from.mockImplementation((table: string) => {
      if (table !== "jobs") throw new Error("Unexpected private/paid table query: " + table);
      return {
        select: () => ({
          order: () => ({
            limit: async () => ({ data: jobs, error: null }),
          }),
        }),
      };
    });
  });

  it("uses the reviewed posting route instead of the legacy inline form", async () => {
    renderBoard();
    expect(await screen.findByText(/Builder · Renovations/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Post a project" })).toHaveAttribute("href", "/post-job");
    expect(screen.queryByRole("button", { name: "Create job listing" })).not.toBeInTheDocument();
    expect(mock.from).toHaveBeenCalledWith("jobs");
  });

  it("supports mobile-friendly status filters and trade/area search", async () => {
    renderBoard();
    await screen.findByText(/Builder · Renovations/);
    fireEvent.click(screen.getByRole("button", { name: "Finished" }));
    expect(screen.queryByText(/Builder · Renovations/)).not.toBeInTheDocument();
    expect(screen.getByText(/Electrician · Energy retrofit/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "All" }));
    fireEvent.change(screen.getByRole("searchbox", { name: /Trade, category or town/ }), { target: { value: "Luton" } });
    expect(screen.getByText(/Builder · Renovations/)).toBeInTheDocument();
    expect(screen.queryByText(/Electrician · Energy retrofit/)).not.toBeInTheDocument();
  });


  it("combines only authorised private rows and protected RPC leads for subscribed traders", async () => {
    mock.useAuth.mockReturnValue({ user: { id: "trader-2" }, roles: ["trade"] });
    const selectedFields: string[] = [];
    mock.from.mockImplementation((table: string) => {
      if (table === "subscribers") {
        return { select: () => ({ eq: () => ({ maybeSingle: async () => ({
          data: { subscribed: true, tier: "basic", subscription_end: null }, error: null,
        }) }) }) };
      }
      if (table === "jobs") {
        return {
          select: (fields: string) => {
            selectedFields.push(fields);
            return { order: () => ({ limit: async () => ({ data: [], error: null }) }) };
          },
        };
      }
      throw new Error("Unexpected table: " + table);
    });
    mock.rpc.mockResolvedValue({
      data: [{
        id: jobs[0].id,
        title: "Builder project",
        requested_trade: "builder",
        city: "Luton",
        status: "posted",
        created_at: jobs[0].created_at,
        project_category: "renovation",
        postcode_district: "LU3",
        budget_min: 200,
        budget_max: 800,
      }],
      error: null,
    });
    renderBoard();
    expect(await screen.findByText(/Builder · Renovations/)).toBeInTheDocument();
    await waitFor(() => expect(mock.rpc).toHaveBeenCalledWith("list_project_job_previews", { p_job_id: null }));
    expect(selectedFields[0].split(",")).not.toContain("postcode");
    expect(selectedFields[0].split(",")).not.toContain("address_line1");
    expect(selectedFields[0].split(",")).not.toContain("title");
    expect(screen.queryByText("Private Lane 18")).not.toBeInTheDocument();
  });

  it("clearly distinguishes fetch failure from an empty job board", async () => {
    mock.from.mockImplementation(() => ({
      select: () => ({
        order: () => ({
          limit: async () => ({ data: null, error: { message: "Service unavailable" } }),
        }),
      }),
    }));
    renderBoard();
    await waitFor(() => expect(screen.getByRole("alert")).toBeInTheDocument());
    expect(screen.getByRole("heading", { name: "Projects could not be loaded" })).toBeInTheDocument();
    expect(screen.queryByText("No matching projects")).not.toBeInTheDocument();
  });
});
