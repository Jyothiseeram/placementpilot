import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import Tabs from "./Tabs.jsx";

describe("Tabs", () => {
  const items = [
    { value: "overview", label: "Overview", content: <p>Overview content</p> },
    { value: "practice", label: "Practice", content: <p>Practice content</p> },
    { value: "notes", label: "Notes", content: <p>Notes content</p> },
  ];

  it("supports arrow key navigation and updates active tabpanel", async () => {
    const user = userEvent.setup();
    render(<Tabs items={items} />);

    const firstTab = screen.getByRole("tab", { name: "Overview" });
    const secondTab = screen.getByRole("tab", { name: "Practice" });
    const thirdTab = screen.getByRole("tab", { name: "Notes" });

    expect(firstTab).toHaveAttribute("aria-selected", "true");
    expect(screen.getByText("Overview content")).toBeInTheDocument();

    firstTab.focus();
    await user.keyboard("{ArrowRight}");

    expect(secondTab).toHaveFocus();
    expect(secondTab).toHaveAttribute("aria-selected", "true");
    expect(screen.getByText("Practice content")).toBeInTheDocument();

    await user.keyboard("{End}");
    expect(thirdTab).toHaveFocus();
    expect(screen.getByText("Notes content")).toBeInTheDocument();

    await user.keyboard("{Home}");
    expect(firstTab).toHaveFocus();
  });
});
