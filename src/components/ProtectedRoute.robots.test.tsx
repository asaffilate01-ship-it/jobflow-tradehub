import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ProtectedRoute from "@/components/ProtectedRoute";

vi.mock("@/contexts/AuthContext", () => ({
  useAuth: () => ({ user: { id: "test-user" }, roles: ["customer"], loading: false }),
}));

const robots = () => document.querySelector('meta[name="robots"]');

describe("protected-route robots metadata", () => {
  beforeEach(() => {
    robots()?.remove();
  });

  it("restores the index directive when navigating away from a private route", () => {
    const tag = document.createElement("meta");
    tag.setAttribute("name", "robots");
    tag.setAttribute("content", "index,follow");
    document.head.appendChild(tag);

    const view = render(
      <MemoryRouter>
        <ProtectedRoute><p>Private project view</p></ProtectedRoute>
      </MemoryRouter>,
    );
    expect(screen.getByText("Private project view")).toBeInTheDocument();
    expect(robots()?.getAttribute("content")).toBe("noindex,nofollow");
    view.unmount();
    expect(robots()?.getAttribute("content")).toBe("index,follow");
  });

  it("removes a temporary noindex meta if none existed before private route", () => {
    const view = render(
      <MemoryRouter>
        <ProtectedRoute><p>Private dashboard</p></ProtectedRoute>
      </MemoryRouter>,
    );
    expect(robots()?.getAttribute("content")).toBe("noindex,nofollow");
    view.unmount();
    expect(robots()).toBeNull();
  });

  it("does not overwrite a newer page's metadata on cleanup", () => {
    const tag = document.createElement("meta");
    tag.setAttribute("name", "robots");
    tag.setAttribute("content", "index,follow");
    document.head.appendChild(tag);

    const view = render(
      <MemoryRouter>
        <ProtectedRoute><p>Private quotation</p></ProtectedRoute>
      </MemoryRouter>,
    );
    expect(robots()?.getAttribute("content")).toBe("noindex,nofollow");
    robots()?.setAttribute("content", "index,follow");
    view.unmount();
    expect(robots()?.getAttribute("content")).toBe("index,follow");
  });
});
