import { Link } from "react-router-dom";
import { ROUTES } from "../app/routes.js";
import BrandMark from "./BrandMark.jsx";
import "./Footer.css";

function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <div className="site-footer-brand">
          <Link to={ROUTES.HOME} className="site-footer-logo">
            <BrandMark size={26} />
            <span className="site-footer-logo-text">
              Placement<span>Pilot</span>
            </span>
          </Link>
          <p className="site-footer-tagline">
            A unified placement preparation platform helping students manage
            company applications, close skill gaps, follow personalized roadmaps,
            and track interview readiness.
          </p>
        </div>

        <nav className="site-footer-col" aria-label="Platform">
          <h3>Platform</h3>
          <ul>
            <li>
              <Link to="/#features">Features</Link>
            </li>
            <li>
              <Link to="/#how-it-works">How It Works</Link>
            </li>
            <li>
              <Link to={ROUTES.ROADMAPS}>Roadmaps</Link>
            </li>
            <li>
              <Link to={ROUTES.ABOUT}>About</Link>
            </li>
          </ul>
        </nav>

        <nav className="site-footer-col" aria-label="Preparation Modules">
          <h3>Preparation Modules</h3>
          <ul>
            <li>
              <Link to="/#preparation-modules">Student Dashboard</Link>
            </li>
            <li>
              <Link to="/#preparation-modules">Company Applications</Link>
            </li>
            <li>
              <Link to={ROUTES.PRACTICE}>Aptitude Practice</Link>
            </li>
            <li>
              <Link to={ROUTES.PRACTICE}>Technical Preparation</Link>
            </li>
            <li>
              <Link to={ROUTES.PRACTICE}>Coding Practice</Link>
            </li>
          </ul>
        </nav>

        <nav className="site-footer-col" aria-label="Account and Legal">
          <h3>Account</h3>
          <ul>
            <li>
              <Link to={ROUTES.LOGIN}>Log In</Link>
            </li>
            <li>
              <Link to={ROUTES.REGISTER}>Get Started Free</Link>
            </li>
            <li>
              <Link to={ROUTES.FORGOT_PASSWORD}>Reset Password</Link>
            </li>
            <li>
              <Link to={ROUTES.TERMS}>Terms of Service</Link>
            </li>
            <li>
              <Link to={ROUTES.PRIVACY}>Privacy Policy</Link>
            </li>
          </ul>
        </nav>
      </div>

      <div className="site-footer-bottom">
        <p>© {currentYear} PlacementPilot. All rights reserved.</p>
      </div>
    </footer>
  );
}

export default Footer;
