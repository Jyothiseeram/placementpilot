
import { useState } from "react";
import { Link } from "react-router-dom";
import "./Navbar.css";

function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);

  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="navbar">
      <div className="navbar-container">

        {/* LOGO */}
        <Link to="/" className="navbar-logo" onClick={closeMenu}>
          Placement<span>Pilot</span>
        </Link>

        {/* DESKTOP NAVIGATION */}
        <nav className="desktop-nav">
          <Link to="/" className="nav-link">Home</Link>
          <Link to="/features" className="nav-link">Features</Link>
          <Link to="/roadmaps" className="nav-link">Roadmaps</Link>
          <Link to="/practice" className="nav-link">Practice</Link>
          <Link to="/about" className="nav-link">About</Link>
        </nav>

        {/* DESKTOP AUTH BUTTONS */}
        <div className="navbar-actions">
          <Link to="/login" className="login-btn">Login</Link>
          <Link to="/register" className="signup-btn">Get Started</Link>
        </div>

        {/* MOBILE HAMBURGER */}
        <button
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
        className={`mobile-nav ${menuOpen ? "open" : ""}`}
      >
        <Link to="/" onClick={closeMenu}>Home</Link>
        <Link to="/features" onClick={closeMenu}>Features</Link>
        <Link to="/roadmaps" onClick={closeMenu}>Roadmaps</Link>
        <Link to="/practice" onClick={closeMenu}>Practice</Link>
        <Link to="/about" onClick={closeMenu}>About</Link>

        <div className="mobile-auth">
          <Link to="/login" onClick={closeMenu}>Login</Link>
          <Link to="/register" onClick={closeMenu}>Get Started</Link>
        </div>
      </nav>

    </header>
  );
}

export default Navbar;
