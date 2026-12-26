import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { ROUTES } from "../app/routes.js";
import { useAuth } from "../hooks/useAuth.js";
import BrandMark from "./BrandMark.jsx";
import SignOutButton from "./auth/SignOutButton.jsx";
import "./Navbar.css";

const SECTION_LINKS = [
  { id: "features", label: "Features", to: "/#features" },
  { id: "how-it-works", label: "How It Works", to: "/#how-it-works" },
  {
    id: "preparation-modules",
    label: "Preparation Modules",
    to: "/#preparation-modules",
  },
];

function scrollToSectionById(sectionId) {
  const el = document.getElementById(sectionId);
  if (!el) return;
  const prefersReduced =
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
  el.scrollIntoView({
    behavior: prefersReduced ? "auto" : "smooth",
    block: "start",
  });
}

function Navbar() {
  const { isAuthenticated, isRecoverySession, profile, user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const showAuthenticatedNav = isAuthenticated && !isRecoverySession;
  const workspaceRoute =
    profile?.role === "admin" ? ROUTES.ADMIN_ROOT : ROUTES.DASHBOARD;
  const workspaceLabel =
    profile?.role === "admin" ? "Admin Console" : "Dashboard";
  const displayName = profile?.full_name || user?.email || "";

  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState("");
  const toggleBtnRef = useRef(null);

  const isHomePage = location.pathname === ROUTES.HOME;

  const closeMenu = () => setMenuOpen(false);

  // Track subtle sticky elevation on scroll
  useEffect(() => {
    function handleScroll() {
      setScrolled(window.scrollY > 12);
    }
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Scrollspy for landing sections when on "/"
  useEffect(() => {
    if (!isHomePage || typeof IntersectionObserver === "undefined") {
      return undefined;
    }

    const targets = SECTION_LINKS.map((item) =>
      document.getElementById(item.id)
    ).filter(Boolean);

    if (targets.length === 0) return undefined;

    const visibleMap = new Map();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          visibleMap.set(entry.target.id, entry.isIntersecting);
        }
        const firstVisible = SECTION_LINKS.find((item) =>
          visibleMap.get(item.id)
        );
        if (firstVisible) {
          setActiveSection(firstVisible.id);
        } else if (window.scrollY < 260) {
          setActiveSection("");
        }
      },
      {
        rootMargin: "-20% 0px -55% 0px",
        threshold: 0,
      }
    );

    targets.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [isHomePage]);

  // Close mobile menu on Escape or resize to desktop
  useEffect(() => {
    if (!menuOpen) return undefined;

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        setMenuOpen(false);
        toggleBtnRef.current?.focus();
      }
    }

    function handleResize() {
      if (window.innerWidth > 960) {
        setMenuOpen(false);
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    window.addEventListener("resize", handleResize);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("resize", handleResize);
    };
  }, [menuOpen]);

  function handleSectionClick(event, item) {
    closeMenu();
    if (isHomePage) {
      event.preventDefault();
      setActiveSection(item.id);
      if (location.hash !== `#${item.id}`) {
        navigate(`/#${item.id}`, { replace: true });
      }
      scrollToSectionById(item.id);
    }
  }

  function handleBrandClick(event) {
    closeMenu();
    if (isHomePage) {
      event.preventDefault();
      setActiveSection("");
      const prefersReduced = window.matchMedia?.(
        "(prefers-reduced-motion: reduce)"
      )?.matches;
      window.scrollTo({ top: 0, behavior: prefersReduced ? "auto" : "smooth" });
      if (location.hash) {
        navigate(ROUTES.HOME, { replace: true });
      }
    }
  }

  return (
    <header className={`navbar ${scrolled ? "navbar--scrolled" : ""}`}>
      <div className="navbar-container">
        <Link
          to={ROUTES.HOME}
          className="navbar-logo"
          onClick={handleBrandClick}
          aria-label="PlacementPilot home"
        >
          <BrandMark size={28} />
          <span className="navbar-logo-text">
            Placement<span>Pilot</span>
          </span>
        </Link>

        <nav className="desktop-nav" aria-label="Primary">
          {SECTION_LINKS.map((item) => {
            const isActive = isHomePage && activeSection === item.id;
            return (
              <Link
                key={item.id}
                to={item.to}
                onClick={(event) => handleSectionClick(event, item)}
                className={`nav-link ${isActive ? "active" : ""}`}
                aria-current={isActive ? "location" : undefined}
              >
                {item.label}
              </Link>
            );
          })}
          <NavLink
            to={ROUTES.ABOUT}
            className={({ isActive }) =>
              `nav-link ${isActive ? "active" : ""}`
            }
          >
            About
          </NavLink>
        </nav>

        <div className="navbar-actions">
          {showAuthenticatedNav ? (
            <>
              {displayName ? (
                <span className="navbar-user-label" title={displayName}>
                  {displayName}
                </span>
              ) : null}
              <Link to={workspaceRoute} className="signup-btn">
                {workspaceLabel}
              </Link>
              <SignOutButton
                redirectTo={ROUTES.HOME}
                className="navbar-signout-btn"
                showIcon={false}
              />
            </>
          ) : (
            <>
              <Link to={ROUTES.LOGIN} className="login-btn">
                Log In
              </Link>
              <Link to={ROUTES.REGISTER} className="signup-btn">
                Get Started
              </Link>
            </>
          )}
        </div>

        <button
          ref={toggleBtnRef}
          type="button"
          className={`menu-toggle ${menuOpen ? "active" : ""}`}
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={menuOpen}
          aria-controls="mobile-navigation"
        >
          {menuOpen ? (
            <X size={20} aria-hidden="true" />
          ) : (
            <Menu size={20} aria-hidden="true" />
          )}
        </button>
      </div>

      <nav
        id="mobile-navigation"
        aria-label="Mobile"
        className={`mobile-nav ${menuOpen ? "open" : ""}`}
        hidden={!menuOpen}
      >
        {SECTION_LINKS.map((item) => {
          const isActive = isHomePage && activeSection === item.id;
          return (
            <Link
              key={item.id}
              to={item.to}
              onClick={(event) => handleSectionClick(event, item)}
              className={`mobile-nav-link ${isActive ? "active" : ""}`}
              aria-current={isActive ? "location" : undefined}
            >
              {item.label}
            </Link>
          );
        })}
        <NavLink
          to={ROUTES.ABOUT}
          className={({ isActive }) =>
            `mobile-nav-link ${isActive ? "active" : ""}`
          }
          onClick={closeMenu}
        >
          About
        </NavLink>

        <div className="mobile-auth">
          {showAuthenticatedNav ? (
            <>
              <Link
                to={workspaceRoute}
                className="mobile-auth-primary"
                onClick={closeMenu}
              >
                {workspaceLabel}
              </Link>
              <SignOutButton
                redirectTo={ROUTES.HOME}
                className="mobile-signout-btn"
                showIcon={false}
                onAfterSignOut={closeMenu}
              />
            </>
          ) : (
            <>
              <Link
                to={ROUTES.LOGIN}
                className="mobile-auth-secondary"
                onClick={closeMenu}
              >
                Log In
              </Link>
              <Link
                to={ROUTES.REGISTER}
                className="mobile-auth-primary"
                onClick={closeMenu}
              >
                Get Started
              </Link>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}

export default Navbar;
