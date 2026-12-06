import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import JobsPage from "@/pages/JobsPage";

const mock = vi.hoisted(() => ({
  from: vi.fn(),
  useAuth: vi.fn(),
}));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: { from: mock.from },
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
