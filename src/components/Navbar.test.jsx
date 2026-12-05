import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import Navbar from "./Navbar.jsx";

describe("Navbar keyboard navigation", () => {
  it("supports keyboard Tab across desktop links and toggles mobile menu", async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <Navbar />
      </MemoryRouter>
    );

    const expectedOrder = [
      screen.getByRole("link", { name: /placementpilot/i }),
      screen.getByRole("link", { name: "Home" }),
      screen.getByRole("link", { name: "Features" }),
      screen.getByRole("link", { name: "Roadmaps" }),
      screen.getByRole("link", { name: "Practice" }),
      screen.getByRole("link", { name: "About" }),
      screen.getByRole("link", { name: "Login" }),
      screen.getByRole("link", { name: "Get Started" }),
    ];

    for (const link of expectedOrder) {
      await user.tab();
      expect(link).toHaveFocus();
    }

    const toggle = screen.getByLabelText(/open navigation menu/i);
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(toggle);
    expect(screen.getByLabelText(/close navigation menu/i)).toHaveAttribute(
      "aria-expanded",
      "true"
    );
  });
});
