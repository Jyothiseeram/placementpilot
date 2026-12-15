import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import AppProviders from "./providers.jsx";
import { AppRouteDefinitions } from "./router.jsx";

function renderRoute(initialEntry) {
  return render(
    <AppProviders>
      <MemoryRouter initialEntries={[initialEntry]}>
        <AppRouteDefinitions />
      </MemoryRouter>
    </AppProviders>
  );
}

describe("AppRouter", () => {
  it("renders existing public pages on / and /features", async () => {
    renderRoute("/");
    expect(
      await screen.findByRole("heading", { name: /prepare smarter/i })
    ).toBeInTheDocument();

    renderRoute("/features");
    expect(
      await screen.findByRole("heading", { name: "Features" })
    ).toBeInTheDocument();

    renderRoute("/roadmaps");
    expect(
      await screen.findByRole("heading", { name: "Learning Roadmaps" })
    ).toBeInTheDocument();

    renderRoute("/practice");
    expect(
      await screen.findByRole("heading", {
        name: /practice every hiring round/i,
      })
    ).toBeInTheDocument();

    renderRoute("/about");
    expect(
      await screen.findByRole("heading", { name: "About PlacementPilot" })
    ).toBeInTheDocument();

    renderRoute("/forgot-password");
    expect(
      await screen.findByRole("heading", { name: "Reset Your Password" })
    ).toBeInTheDocument();
  });

  it("renders ComingSoon for scaffolded student dashboard route", async () => {
    renderRoute("/app/dashboard");
    expect(
      await screen.findByRole("heading", { name: "Student Dashboard" })
    ).toBeInTheDocument();
  });

  it("renders NotFound for invalid routes", async () => {
    renderRoute("/does-not-exist");
    expect(
      await screen.findByRole("heading", { name: "Page Not Found" })
    ).toBeInTheDocument();
  });
});
