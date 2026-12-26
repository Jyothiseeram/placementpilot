import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it } from "vitest";
import Home from "./Home.jsx";
import Features from "./Features.jsx";
import About from "./About.jsx";
import TermsOfService from "./TermsOfService.jsx";
import PrivacyPolicy from "./PrivacyPolicy.jsx";
import Practice from "../student/Practice.jsx";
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

  it("excludes unfinished modules from public Features, Practice, and About pages", () => {
    const featuresView = render(
      <MemoryRouter>
        <Features />
      </MemoryRouter>
    );
    expect(screen.getByText(/public beta workspace/i)).toBeInTheDocument();
    expect(screen.queryByText(/resume builder/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/timed aptitude mock tests/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/admin content & user console/i)).not.toBeInTheDocument();
    featuresView.unmount();

    const practiceView = render(
      <MemoryRouter>
        <Practice />
      </MemoryRouter>
    );
    expect(screen.getByText("100 DSA & Coding Practice")).toBeInTheDocument();
    expect(screen.queryByText("Timed Mock Tests")).not.toBeInTheDocument();
    expect(screen.queryByText("HR & Behavioural")).not.toBeInTheDocument();
    practiceView.unmount();

    render(
      <MemoryRouter>
        <About />
      </MemoryRouter>
    );
    expect(screen.queryByText(/\.example/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/private resumes/i)).not.toBeInTheDocument();
  });

  it("renders Terms of Service and Privacy Policy pages with accurate public beta disclosures", () => {
    const termsView = render(
      <MemoryRouter>
        <TermsOfService />
      </MemoryRouter>
    );
    expect(
      screen.getByRole("heading", { name: "Terms of Service" })
    ).toBeInTheDocument();
    expect(
      screen.queryByText(/this feature is currently in development/i)
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        name: /1\. operator & acceptance of terms/i,
      })
    ).toBeInTheDocument();
    expect(
      screen.getAllByText(/individual project owner \/ developer/i).length
    ).toBeGreaterThanOrEqual(1);
    expect(
      screen.getByRole("heading", { name: /2\. public beta scope/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        name: /5\. user content & educational guidance disclaimer/i,
      })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /8\. governing law/i })
    ).toBeInTheDocument();
    expect(screen.getByText(/laws of india/i)).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /10\. contact/i })
    ).toBeInTheDocument();
    expect(screen.getByText("[support email]")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Privacy Policy" })
    ).toHaveAttribute("href", "/privacy");
    expect(
      screen.getByRole("link", { name: /create free account/i })
    ).toHaveAttribute("href", "/register");
    termsView.unmount();

    render(
      <MemoryRouter>
        <PrivacyPolicy />
      </MemoryRouter>
    );
    expect(
      screen.getByRole("heading", { name: "Privacy Policy" })
    ).toBeInTheDocument();
    expect(
      screen.queryByText(/this feature is currently in development/i)
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        name: /1\. who operates placementpilot/i,
      })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /2\. information we collect/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        name: /4\. ai processing & infrastructure providers/i,
      })
    ).toBeInTheDocument();
    expect(screen.getAllByText(/google gemini/i).length).toBeGreaterThanOrEqual(
      1
    );
    expect(screen.getByText(/learning status/i)).toBeInTheDocument();
    expect(screen.getByText(/evidence summaries/i)).toBeInTheDocument();
    expect(
      screen.getByText(/fallback provider only if configured/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/deterministic local analysis/i)
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        name: /6\. data retention, controls & deletion requests/i,
      })
    ).toBeInTheDocument();
    expect(
      screen.getByText(/\[retention period and inactivity\/account lifecycle/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/\[deletion request turnaround timeline to be confirmed\]/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/self-service full account deletion is not currently available/i)
    ).toBeInTheDocument();
    expect(
      screen.getAllByText("[support email]").length
    ).toBeGreaterThanOrEqual(2);
    expect(
      screen.getByRole("link", { name: /read terms of service/i })
    ).toHaveAttribute("href", "/terms");
  });
});
