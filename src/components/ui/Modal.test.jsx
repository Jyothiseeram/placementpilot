import { useState } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import Modal from "./Modal.jsx";
import Button from "./Button.jsx";

function ModalHarness() {
  const [open, setOpen] = useState(false);

  return (
    <div>
      <Button onClick={() => setOpen(true)}>Open Dialog</Button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Keyboard Test Dialog"
      >
        <p>Dialog body content</p>
        <Button onClick={() => setOpen(false)}>Confirm</Button>
      </Modal>
    </div>
  );
}

describe("Modal", () => {
  it("supports keyboard Escape close and restores focus to trigger", async () => {
    const user = userEvent.setup();
    render(<ModalHarness />);

    const trigger = screen.getByRole("button", { name: "Open Dialog" });
    await user.click(trigger);

    const dialog = screen.getByRole("dialog", { name: "Keyboard Test Dialog" });
    expect(dialog).toHaveAttribute("aria-modal", "true");

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });
});
