import { Link } from "react-router-dom";
import "./Footer.css";

function Footer() {
  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <div className="site-footer-brand">
          <Link to="/" className="site-footer-logo">
            Placement<span>Pilot</span>
          </Link>
          <p className="site-footer-tagline">
            Structured roadmaps, daily coding and aptitude practice, interview
            preparation, and honest readiness tracking for campus placements.
          </p>
        </div>

        <nav className="site-footer-col" aria-label="Platform">
          <h3>Platform</h3>
          <ul>
            <li>
              <Link to="/">Home</Link>
            </li>
            <li>
              <Link to="/features">Features</Link>
            </li>
            <li>
              <Link to="/roadmaps">Roadmaps</Link>
            </li>
            <li>
              <Link to="/practice">Practice</Link>
            </li>
            <li>
              <Link to="/about">About</Link>
            </li>
          </ul>
        </nav>

        <nav className="site-footer-col" aria-label="Account">
          <h3>Get Started</h3>
          <ul>
            <li>
              <Link to="/signup">Create Account</Link>
            </li>
            <li>
              <Link to="/login">Login</Link>
            </li>
            <li>
              <Link to="/forgot-password">Reset Password</Link>
            </li>
          </ul>
        </nav>

        <nav className="site-footer-col" aria-label="Legal">
          <h3>Legal</h3>
          <ul>
            <li>
              <Link to="/terms">Terms of Service</Link>
            </li>
            <li>
              <Link to="/privacy">Privacy Policy</Link>
            </li>
          </ul>
        </nav>
      </div>

      <div className="site-footer-bottom">
        <p>© 2026 PlacementPilot. Built for engineering placement preparation.</p>
      </div>
    </footer>
  );
}

export default Footer;
