import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it } from "vitest";
import Roadmaps from "./Roadmaps.jsx";
import RoadmapPreview from "./RoadmapPreview.jsx";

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
