import { Link, useLocation } from "react-router-dom";
import { Menu, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { ROUTES } from "../../app/routes.js";
import { useUiStore } from "../../stores/uiStore.js";
import IconButton from "../ui/IconButton.jsx";
import ProfileMenu from "./ProfileMenu.jsx";

const ROUTE_TITLES = [
  { prefix: ROUTES.DASHBOARD, title: "Student Dashboard", root: ROUTES.DASHBOARD },
  { prefix: ROUTES.ONBOARDING, title: "Onboarding", root: ROUTES.ONBOARDING },
  { prefix: ROUTES.PROFILE, title: "My Profile", root: ROUTES.PROFILE },
  { prefix: ROUTES.ACCOUNT_SETTINGS, title: "Settings", root: ROUTES.ACCOUNT_SETTINGS },
  { prefix: ROUTES.CODING_LIST, title: "Coding Practice", root: ROUTES.CODING_LIST },
  { prefix: ROUTES.APTITUDE_HOME, title: "Aptitude Practice", root: ROUTES.APTITUDE_HOME },
  { prefix: ROUTES.INTERVIEW_TECHNICAL, title: "Technical Preparation", root: ROUTES.INTERVIEW_TECHNICAL },
  { prefix: ROUTES.COMPANIES, title: "Company Applications", root: ROUTES.COMPANIES },
];

function resolveRouteMeta(pathname) {
  const match = ROUTE_TITLES.find((item) => pathname.startsWith(item.prefix));
  if (!match) {
    return { title: "Student Workspace", parent: null };
  }
  const isNested =
    pathname !== match.prefix && pathname !== `${match.prefix}/`;
  return {
    title: match.title,
    parent: isNested ? match.root : null,
  };
}

/**
 * Top navigation header with sidebar toggle, accessible breadcrumbs, and student profile menu.
 */
function Topbar() {
  const location = useLocation();
  const sidebarCollapsed = useUiStore((s) => s.sidebarCollapsed);
  const toggleSidebar = useUiStore((s) => s.toggleSidebar);
  const mobileDrawerOpen = useUiStore((s) => s.mobileDrawerOpen);
  const toggleMobileDrawer = useUiStore((s) => s.toggleMobileDrawer);

  const routeMeta = resolveRouteMeta(location.pathname);

  return (
    <header className="pp-shell__topbar">
      <div className="pp-shell__topbar-left">
        <IconButton
          icon={<Menu size={20} />}
          label="Open navigation menu"
          className="pp-shell__menu-btn"
          aria-expanded={mobileDrawerOpen}
          aria-controls="student-mobile-drawer"
          onClick={toggleMobileDrawer}
        />
        <IconButton
          icon={
            sidebarCollapsed ? (
              <PanelLeftOpen size={18} />
            ) : (
              <PanelLeftClose size={18} />
            )
          }
          label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="pp-shell__collapse-btn"
          aria-expanded={!sidebarCollapsed}
          onClick={toggleSidebar}
        />
        <nav className="pp-shell__breadcrumb" aria-label="Breadcrumb">
          <Link to={ROUTES.DASHBOARD} className="pp-shell__breadcrumb-root">
            Workspace
          </Link>
          <span className="pp-shell__breadcrumb-sep" aria-hidden="true">
            /
          </span>
          {routeMeta.parent ? (
            <Link to={routeMeta.parent} className="pp-shell__topbar-title-link">
              {routeMeta.title}
            </Link>
          ) : (
            <span className="pp-shell__topbar-title" aria-current="page">
              {routeMeta.title}
            </span>
          )}
        </nav>
      </div>

      <div className="pp-shell__topbar-actions">
        <ProfileMenu />
      </div>
    </header>
  );
}

export default Topbar;
