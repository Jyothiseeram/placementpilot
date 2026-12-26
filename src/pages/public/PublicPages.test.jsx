import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it } from "vitest";
import Home from "./Home.jsx";
import Roadmaps from "./Roadmaps.jsx";
import RoadmapPreview from "./RoadmapPreview.jsx";

describe("Public Landing Page", () => {
  it("renders redesigned hero, features, how-it-works, showcase tabs, and CTA links", () => {
    render(
      <MemoryRouter>
        <Home />
      </MemoryRouter>
    );

    expect(
      screen.getByRole("heading", {
        name: /prepare smarter\. practice better\. get placement ready\./i,
      })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        name: /placement preparation shouldn't be scattered\./i,
      })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        name: /your placement journey starts here\./i,
      })
    ).toBeInTheDocument();

    const getStartedLinks = screen.getAllByRole("link", {
      name: /get started free/i,
    });
    expect(getStartedLinks.length).toBeGreaterThanOrEqual(2);
    getStartedLinks.forEach((link) => {
      expect(link).toHaveAttribute("href", "/register");
    });

    expect(
      screen.getByRole("link", { name: /already have an account\? log in/i })
    ).toHaveAttribute("href", "/login");

    // Interactive product showcase tabs
    const codingTab = screen.getByRole("tab", { name: "Coding Practice" });
    fireEvent.click(codingTab);
    expect(codingTab).toHaveAttribute("aria-selected", "true");
    expect(
      screen.getByRole("heading", {
        name: /100 dsa problems & coding workspace/i,
      })
    ).toBeInTheDocument();
  });
});

describe("Phase 2 Public Roadmap Pages", () => {
  it("renders all 4 sample roadmaps and filters by difficulty", () => {
    render(
      <MemoryRouter>
        <Roadmaps />
      </MemoryRouter>
    );

    expect(
      screen.getByText("Software Development Engineer (SDE) & DSA")
    ).toBeInTheDocument();
    expect(screen.getByText("Full-Stack Web Developer Track")).toBeInTheDocument();
    expect(
      screen.getByText("Campus Placement Foundation (Aptitude + Core)")
    ).toBeInTheDocument();
    expect(
      screen.getByText("Data Analyst & Business Intelligence")
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "advanced" }));
    expect(
      screen.getByText("Data Analyst & Business Intelligence")
    ).toBeInTheDocument();
    expect(
      screen.queryByText("Full-Stack Web Developer Track")
    ).not.toBeInTheDocument();
  });

  it("renders RoadmapPreview sections for valid slug and fallback for unknown slug", () => {
    render(
      <MemoryRouter initialEntries={["/roadmaps/dsa-sde-mastery"]}>
        <Routes>
          <Route path="/roadmaps/:slug" element={<RoadmapPreview />} />
        </Routes>
      </MemoryRouter>
    );

    expect(
      screen.getByRole("heading", {
        name: "Software Development Engineer (SDE) & DSA",
      })
    ).toBeInTheDocument();
    expect(
      screen.getByText("Arrays, Strings & Two Pointers")
    ).toBeInTheDocument();
  });

  it("renders fallback when roadmap slug does not exist", () => {
    render(
      <MemoryRouter initialEntries={["/roadmaps/unknown-track"]}>
        <Routes>
          <Route path="/roadmaps/:slug" element={<RoadmapPreview />} />
        </Routes>
      </MemoryRouter>
    );

    expect(
      screen.getByRole("heading", { name: "Roadmap Not Found" })
    ).toBeInTheDocument();
  });
});
