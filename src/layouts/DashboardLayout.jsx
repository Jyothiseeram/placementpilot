import { useEffect } from "react";
import { NavLink, Outlet } from "react-router-dom";
import { Brain, Building2, Code2, Cpu, LayoutDashboard } from "lucide-react";
import { ROUTES } from "../app/routes.js";
import Sidebar from "../components/dashboard/Sidebar.jsx";
import Topbar from "../components/dashboard/Topbar.jsx";
import { useUiStore } from "../stores/uiStore.js";
import "../components/layout/StudentLayout.css";
import "./DashboardLayout.css";

const MOBILE_BOTTOM_ITEMS = [
  { to: ROUTES.DASHBOARD, label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: ROUTES.COMPANIES, label: "Companies", icon: Building2 },
  { to: ROUTES.APTITUDE_HOME, label: "Aptitude", icon: Brain },
  { to: ROUTES.INTERVIEW_TECHNICAL, label: "Technical", icon: Cpu },
  { to: ROUTES.CODING_LIST, label: "Coding", icon: Code2 },
];

/**
 * Unified student dashboard shell with collapsible sidebar, topbar, profile menu, and mobile drawer.
 */
function DashboardLayout({ children }) {
  const mobileDrawerOpen = useUiStore((s) => s.mobileDrawerOpen);
  const closeMobileDrawer = useUiStore((s) => s.closeMobileDrawer);

  useEffect(() => {
    if (!mobileDrawerOpen) return undefined;
    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        closeMobileDrawer();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [mobileDrawerOpen, closeMobileDrawer]);

  return (
    <div className="pp-shell">
      <a href="#main-content" className="pp-skip-link">
        Skip to main content
      </a>
      <Sidebar />

      <div className="pp-shell__main-wrap">
        <Topbar />

        <main id="main-content" className="pp-shell__content" tabIndex={-1}>
          {children || <Outlet />}
        </main>

        <nav
          className="pp-shell__bottom-bar"
          aria-label="Mobile quick navigation"
        >
          {MOBILE_BOTTOM_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `pp-shell__bottom-link ${
                    isActive ? "pp-shell__bottom-link--active" : ""
                  }`.trim()
                }
              >
                <Icon size={18} aria-hidden="true" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>
    </div>
  );
}

export default DashboardLayout;
