import { useEffect, useState } from "react";
import { Link, NavLink } from "react-router-dom";
import "./Navbar.css";

function getNavLinkClass({ isActive }) {
  return isActive ? "nav-link active" : "nav-link";
}

function getMobileNavLinkClass({ isActive }) {
  return isActive ? "mobile-nav-link active" : "mobile-nav-link";
}

function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);

  const closeMenu = () => setMenuOpen(false);

  useEffect(() => {
    if (!menuOpen) return undefined;

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        setMenuOpen(false);
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [menuOpen]);

  return (
    <header className="navbar">
      <div className="navbar-container">
        {/* LOGO */}
        <Link to="/" className="navbar-logo" onClick={closeMenu}>
          Placement<span>Pilot</span>
        </Link>

        {/* DESKTOP NAVIGATION */}
        <nav className="desktop-nav" aria-label="Primary navigation">
          <NavLink to="/" end className={getNavLinkClass}>
            Home
          </NavLink>
          <NavLink to="/features" className={getNavLinkClass}>
            Features
          </NavLink>
          <NavLink to="/roadmaps" className={getNavLinkClass}>
            Roadmaps
          </NavLink>
          <NavLink to="/practice" className={getNavLinkClass}>
            Practice
          </NavLink>
          <NavLink to="/about" className={getNavLinkClass}>
            About
          </NavLink>
        </nav>

        {/* DESKTOP AUTH BUTTONS */}
        <div className="navbar-actions">
          <Link to="/login" className="login-btn">
            Login
          </Link>
          <Link to="/register" className="signup-btn">
            Get Started
          </Link>
        </div>

        {/* MOBILE HAMBURGER */}
        <button
          type="button"
          className={`menu-toggle ${menuOpen ? "active" : ""}`}
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={menuOpen}
          aria-controls="mobile-navigation"
        >
          <span></span>
          <span></span>
          <span></span>
        </button>
      </div>

      {/* MOBILE NAVIGATION */}
      <nav
        id="mobile-navigation"
        aria-label="Mobile navigation"
        className={`mobile-nav ${menuOpen ? "open" : ""}`}
      >
        <NavLink to="/" end className={getMobileNavLinkClass} onClick={closeMenu}>
          Home
        </NavLink>
        <NavLink to="/features" className={getMobileNavLinkClass} onClick={closeMenu}>
          Features
        </NavLink>
        <NavLink to="/roadmaps" className={getMobileNavLinkClass} onClick={closeMenu}>
          Roadmaps
        </NavLink>
        <NavLink to="/practice" className={getMobileNavLinkClass} onClick={closeMenu}>
          Practice
        </NavLink>
        <NavLink to="/about" className={getMobileNavLinkClass} onClick={closeMenu}>
          About
        </NavLink>

        <div className="mobile-auth">
          <Link to="/login" onClick={closeMenu}>
            Login
          </Link>
          <Link to="/register" onClick={closeMenu}>
            Get Started
          </Link>
        </div>
      </nav>
    </header>
  );
}

export default Navbar;
