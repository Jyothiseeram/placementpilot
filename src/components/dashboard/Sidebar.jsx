import { Link, NavLink } from "react-router-dom";
import {
  Brain,
  Building2,
  Code2,
  Cpu,
  Home,
  LayoutDashboard,
  Settings,
  User,
  X,
} from "lucide-react";
import { ROUTES } from "../../app/routes.js";
import { useUiStore } from "../../stores/uiStore.js";
import SignOutButton from "../auth/SignOutButton.jsx";
import IconButton from "../ui/IconButton.jsx";

const DASHBOARD_NAV_ITEMS = [
  { to: ROUTES.DASHBOARD, label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: ROUTES.COMPANIES, label: "Company Applications", icon: Building2 },
  { to: ROUTES.APTITUDE_HOME, label: "Aptitude Practice", icon: Brain },
  {
    to: ROUTES.INTERVIEW_TECHNICAL,
    label: "Technical Preparation",
    icon: Cpu,
  },
  { to: ROUTES.CODING_LIST, label: "Coding Practice", icon: Code2 },
  { to: ROUTES.PROFILE, label: "My Profile", icon: User },
  { to: ROUTES.ACCOUNT_SETTINGS, label: "Settings", icon: Settings },
];

function NavItemList({ collapsed = false, onNavigate }) {
  return (
    <nav className="pp-shell__nav" aria-label="Student navigation">
      {DASHBOARD_NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={onNavigate}
            title={collapsed ? item.label : undefined}
            aria-label={collapsed ? item.label : undefined}
            className={({ isActive }) =>
              `pp-shell__link ${isActive ? "pp-shell__link--active" : ""}`.trim()
            }
          >
            <Icon size={18} aria-hidden="true" className="pp-shell__link-icon" />
            {!collapsed ? <span className="pp-shell__link-text">{item.label}</span> : null}
          </NavLink>
        );
      })}
    </nav>
  );
}

/**
 * Collapsible desktop sidebar and mobile navigation drawer for the Student Workspace.
 */
function Sidebar() {
  const sidebarCollapsed = useUiStore((s) => s.sidebarCollapsed);
  const mobileDrawerOpen = useUiStore((s) => s.mobileDrawerOpen);
  const closeMobileDrawer = useUiStore((s) => s.closeMobileDrawer);

  return (
    <>
      <aside
        className={`pp-shell__sidebar ${
          sidebarCollapsed ? "pp-shell__sidebar--collapsed" : ""
        }`.trim()}
        aria-label="Student sidebar"
      >
        <Link
          to={ROUTES.DASHBOARD}
          className="pp-shell__brand"
          aria-label="PlacementPilot Dashboard"
        >
          {sidebarCollapsed ? (
            <span className="pp-shell__brand-mark">PP</span>
          ) : (
            <>
              Placement<span>Pilot</span>
            </>
          )}
        </Link>

        <NavItemList collapsed={sidebarCollapsed} />

        <div className="pp-shell__footer">
          <Link
            to={ROUTES.HOME}
            className="pp-shell__link"
            title={sidebarCollapsed ? "Public Site" : undefined}
            aria-label={sidebarCollapsed ? "Public Site" : undefined}
          >
            <Home size={18} aria-hidden="true" className="pp-shell__link-icon" />
            {!sidebarCollapsed ? <span>Public Site</span> : null}
          </Link>
          <SignOutButton
            redirectTo={ROUTES.LOGIN}
            className="pp-shell__link pp-shell__signout-link"
            title={sidebarCollapsed ? "Sign Out" : undefined}
            aria-label={sidebarCollapsed ? "Sign Out" : undefined}
          >
            {sidebarCollapsed ? "" : "Sign Out"}
          </SignOutButton>
        </div>
      </aside>

      {mobileDrawerOpen ? (
        <div
          className="pp-shell__drawer-backdrop"
          role="presentation"
          onClick={closeMobileDrawer}
        >
          <aside
            id="student-mobile-drawer"
            className="pp-shell__drawer"
            aria-label="Mobile student navigation"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="pp-shell__drawer-top">
              <Link
                to={ROUTES.DASHBOARD}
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

            <NavItemList onNavigate={closeMobileDrawer} />

            <div className="pp-shell__footer">
              <Link
                to={ROUTES.HOME}
                className="pp-shell__link"
                onClick={closeMobileDrawer}
              >
                <Home size={18} aria-hidden="true" />
                <span>Public Site</span>
              </Link>
              <SignOutButton
                redirectTo={ROUTES.LOGIN}
                className="pp-shell__link pp-shell__signout-link"
                onAfterSignOut={closeMobileDrawer}
              />
            </div>
          </aside>
        </div>
      ) : null}
    </>
  );
}

export default Sidebar;
