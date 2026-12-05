import { useEffect } from "react";
import { Link, NavLink, Outlet } from "react-router-dom";
import {
  BookOpen,
  Briefcase,
  FileSpreadsheet,
  Home,
  LayoutDashboard,
  Map,
  Menu,
  ShieldCheck,
  Upload,
  Users,
  X,
} from "lucide-react";
import { useUiStore } from "../../stores/uiStore.js";
import IconButton from "../ui/IconButton.jsx";
import "./StudentLayout.css";
import "./AdminLayout.css";

const ADMIN_NAV_ITEMS = [
  { to: "/admin", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/admin/users", label: "Users", icon: Users },
  { to: "/admin/topics", label: "Topics", icon: BookOpen },
  { to: "/admin/questions", label: "Questions", icon: FileSpreadsheet },
  { to: "/admin/roadmaps", label: "Roadmaps", icon: Map },
  { to: "/admin/companies", label: "Companies", icon: Briefcase },
  { to: "/admin/import", label: "Bulk Import", icon: Upload },
];

/**
 * Admin console shell with navigation sidebar, topbar, and responsive drawer.
 */
function AdminLayout() {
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
    <div className="pp-shell pp-admin-shell">
      <aside className="pp-shell__sidebar" aria-label="Admin sidebar">
        <Link to="/admin" className="pp-shell__brand">
          Placement<span>Admin</span>
        </Link>

        <nav className="pp-shell__nav" aria-label="Admin navigation">
          {ADMIN_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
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
            aria-label="Mobile admin navigation"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="pp-shell__drawer-top">
              <Link
                to="/admin"
                className="pp-shell__brand"
                onClick={closeMobileDrawer}
              >
                Placement<span>Admin</span>
              </Link>
              <IconButton
                icon={<X size={20} />}
                label="Close admin menu"
                onClick={closeMobileDrawer}
              />
            </div>

            <nav className="pp-shell__nav">
              {ADMIN_NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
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
              label="Open admin menu"
              className="pp-shell__menu-btn"
              aria-expanded={mobileDrawerOpen}
              onClick={toggleMobileDrawer}
            />
            <span className="pp-admin-badge">
              <ShieldCheck size={16} aria-hidden="true" />
              <span>Admin Console</span>
            </span>
          </div>
          <Link to="/" className="pp-shell__topbar-link">
            Public Site
          </Link>
        </header>

        <main className="pp-shell__content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default AdminLayout;
