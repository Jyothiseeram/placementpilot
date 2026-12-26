import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { AuthContext } from "../../hooks/useAuth.js";
import SignOutButton from "./SignOutButton.jsx";

describe("SignOutButton", () => {
  it("calls signOut and navigates to redirectTo on success", async () => {
    const signOut = vi.fn().mockResolvedValueOnce(undefined);

    render(
      <AuthContext.Provider value={{ signOut }}>
        <MemoryRouter initialEntries={["/app/dashboard"]}>
          <Routes>
            <Route
              path="/app/dashboard"
              element={<SignOutButton redirectTo="/login" />}
            />
            <Route path="/login" element={<div>Login Screen</div>} />
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>
    );

    fireEvent.click(screen.getByRole("button", { name: /sign out/i }));

    await waitFor(() => {
      expect(signOut).toHaveBeenCalledTimes(1);
    });
    expect(await screen.findByText("Login Screen")).toBeInTheDocument();
  });

  it("stays on current route and does not claim success when signOut fails", async () => {
    const signOut = vi
      .fn()
      .mockRejectedValueOnce(new Error("Network error while signing out"));

    render(
      <AuthContext.Provider value={{ signOut }}>
        <MemoryRouter initialEntries={["/app/dashboard"]}>
          <Routes>
            <Route
              path="/app/dashboard"
              element={<SignOutButton redirectTo="/login" />}
            />
            <Route path="/login" element={<div>Login Screen</div>} />
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>
    );

    fireEvent.click(screen.getByRole("button", { name: /sign out/i }));

    await waitFor(() => {
      expect(signOut).toHaveBeenCalledTimes(1);
    });
    expect(screen.queryByText("Login Screen")).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /sign out/i })
    ).not.toBeDisabled();
  });
});
