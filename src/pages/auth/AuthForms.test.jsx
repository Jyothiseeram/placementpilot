import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import Signup from "./Signup.jsx";
import Login from "./Login.jsx";
import ForgotPassword from "./ForgotPassword.jsx";

describe("Phase 2 Auth UI shells", () => {
  it("toggles password visibility with aria-pressed and validates Signup inputs", () => {
    render(
      <MemoryRouter>
        <Signup />
      </MemoryRouter>
    );

    const passwordInput = screen.getByLabelText("Password");
    const passwordToggle = screen.getByRole("button", { name: "Show password" });

    expect(passwordInput).toHaveAttribute("type", "password");
    expect(passwordToggle).toHaveAttribute("aria-pressed", "false");

    fireEvent.click(passwordToggle);
    expect(passwordInput).toHaveAttribute("type", "text");
    expect(screen.getByRole("button", { name: "Hide password" })).toHaveAttribute(
      "aria-pressed",
      "true"
    );

    const confirmInput = screen.getByLabelText("Confirm Password");
    const confirmToggle = screen.getByRole("button", {
      name: "Show confirm password",
    });
    expect(confirmInput).toHaveAttribute("type", "password");
    fireEvent.click(confirmToggle);
    expect(confirmInput).toHaveAttribute("type", "text");

    // Empty submit triggers inline validation errors
    fireEvent.click(screen.getByRole("button", { name: "Create Account" }));
    expect(screen.getByText("Please enter your full name.")).toBeInTheDocument();
    expect(
      screen.getByText("Please enter a valid email address.")
    ).toBeInTheDocument();
    expect(
      screen.getByText("Please accept the Terms of Service and Privacy Policy.")
    ).toBeInTheDocument();

    // Valid submit displays Phase 2 validation notice
    fireEvent.change(screen.getByLabelText("Full Name"), {
      target: { value: "Aarav Sharma" },
    });
    fireEvent.change(screen.getByLabelText("Email Address"), {
      target: { value: "aarav@example.edu" },
    });
    fireEvent.change(passwordInput, { target: { value: "StrongPass123" } });
    fireEvent.change(confirmInput, { target: { value: "StrongPass123" } });
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(screen.getByRole("button", { name: "Create Account" }));

    expect(screen.getByRole("status")).toHaveTextContent(/form validated/i);
  });

  it("toggles password visibility and validates Login inputs", () => {
    render(
      <MemoryRouter>
        <Login />
      </MemoryRouter>
    );

    const passwordInput = screen.getByLabelText("Password");
    const toggle = screen.getByRole("button", { name: "Show password" });

    expect(passwordInput).toHaveAttribute("type", "password");
    expect(toggle).toHaveAttribute("aria-pressed", "false");

    fireEvent.click(toggle);
    expect(passwordInput).toHaveAttribute("type", "text");
    expect(screen.getByRole("button", { name: "Hide password" })).toHaveAttribute(
      "aria-pressed",
      "true"
    );

    fireEvent.click(screen.getByRole("button", { name: "Login" }));
    expect(
      screen.getByText("Please enter a valid email address.")
    ).toBeInTheDocument();
    expect(screen.getByText("Please enter your password.")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /forgot password/i })
    ).toHaveAttribute("href", "/forgot-password");
  });

  it("validates ForgotPassword email input", () => {
    render(
      <MemoryRouter>
        <ForgotPassword />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole("button", { name: "Send Reset Link" }));
    expect(
      screen.getByText("Please enter a valid email address.")
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Email Address"), {
      target: { value: "student@college.edu" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Send Reset Link" }));
    expect(screen.getByRole("status")).toHaveTextContent(/email validated/i);
  });
});
