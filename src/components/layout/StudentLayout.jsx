import { useEffect } from "react";
import { Link, NavLink, Outlet } from "react-router-dom";
import {
  BarChart3,
  Briefcase,
  Code2,
  FileText,
  Home,
  LayoutDashboard,
  Map,
  Menu,
  MessageSquare,
  User,
  X,
} from "lucide-react";
import { useUiStore } from "../../stores/uiStore.js";
import IconButton from "../ui/IconButton.jsx";
import "./StudentLayout.css";

const STUDENT_NAV_ITEMS = [
  { to: "/app/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/app/roadmaps", label: "Roadmaps", icon: Map },
  { to: "/app/practice", label: "Practice", icon: Code2 },
  { to: "/app/interviews", label: "Interviews", icon: MessageSquare },
  { to: "/app/companies", label: "Companies", icon: Briefcase },
  { to: "/app/resume", label: "Resume", icon: FileText },
  { to: "/app/analytics", label: "Analytics", icon: BarChart3 },
  { to: "/app/profile", label: "Profile", icon: User },
];

const MOBILE_BOTTOM_ITEMS = STUDENT_NAV_ITEMS.slice(0, 4);

/**
 * Student workspace shell with desktop sidebar, topbar, mobile drawer, and bottom bar.
 */
function StudentLayout() {
  const mobileDrawerOpen = useUiStore((s) => s.mobileDrawerOpen);
  const toggleMobileDrawer = useUiStore((s) => s.toggleMobileDrawer);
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
      <aside className="pp-shell__sidebar" aria-label="Student sidebar">
        <Link to="/" className="pp-shell__brand">
          Placement<span>Pilot</span>
        </Link>

        <nav className="pp-shell__nav" aria-label="Student navigation">
          {STUDENT_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `pp-shell__link ${isActive ? "pp-shell__link--active" : ""}`
                }
              >
                <Icon size={18} aria-hidden="true" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="pp-shell__footer">
          <Link to="/" className="pp-shell__link">
            <Home size={18} aria-hidden="true" />
            <span>Public Site</span>
          </Link>
        </div>
      </aside>

      {mobileDrawerOpen ? (
        <div
          className="pp-shell__drawer-backdrop"
          role="presentation"
          onClick={closeMobileDrawer}
        >
          <aside
            className="pp-shell__drawer"
            aria-label="Mobile student navigation"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="pp-shell__drawer-top">
              <Link
                to="/"
                className="pp-shell__brand"
                onClick={closeMobileDrawer}
              >
                Placement<span>Pilot</span>
              </Link>
              <IconButton
                icon={<X size={20} />}
                label="Close navigation drawer"
                onClick={closeMobileDrawer}
              />
            </div>

            <nav className="pp-shell__nav">
              {STUDENT_NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={closeMobileDrawer}
                    className={({ isActive }) =>
                      `pp-shell__link ${isActive ? "pp-shell__link--active" : ""}`
                    }
                  >
                    <Icon size={18} aria-hidden="true" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
          </aside>
        </div>
      ) : null}

      <div className="pp-shell__main-wrap">
        <header className="pp-shell__topbar">
          <div className="pp-shell__topbar-left">
            <IconButton
              icon={<Menu size={20} />}
              label="Open navigation menu"
              className="pp-shell__menu-btn"
              aria-expanded={mobileDrawerOpen}
              onClick={toggleMobileDrawer}
            />
            <span className="pp-shell__topbar-title">Student Workspace</span>
          </div>
          <Link to="/" className="pp-shell__topbar-link">
            Home
          </Link>
        </header>

        <main className="pp-shell__content">
          <Outlet />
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
                className={({ isActive }) =>
                  `pp-shell__bottom-link ${
                    isActive ? "pp-shell__bottom-link--active" : ""
                  }`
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

export default StudentLayout;
