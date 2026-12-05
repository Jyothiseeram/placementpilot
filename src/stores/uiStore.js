import { create } from "zustand";

/**
 * Web UI state store (sidebar, mobile drawer, theme preference).
 */
export const useUiStore = create((set) => ({
  sidebarCollapsed: false,
  mobileDrawerOpen: false,
  theme: "light",

  toggleSidebar: () =>
    set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
  setSidebarCollapsed: (collapsed) => set({ sidebarCollapsed: Boolean(collapsed) }),

  openMobileDrawer: () => set({ mobileDrawerOpen: true }),
  closeMobileDrawer: () => set({ mobileDrawerOpen: false }),
  toggleMobileDrawer: () =>
    set((state) => ({ mobileDrawerOpen: !state.mobileDrawerOpen })),

  setTheme: (theme) => set({ theme: theme === "dark" ? "dark" : "light" }),
  toggleTheme: () =>
    set((state) => ({ theme: state.theme === "dark" ? "light" : "dark" })),
}));
