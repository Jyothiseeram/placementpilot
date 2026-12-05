import { Link, Outlet } from "react-router-dom";
import "./AuthLayout.css";

/**
 * Centered shell for authentication routes that do not supply their own full-page split layout.
 */
function AuthLayout() {
  return (
    <div className="pp-auth-layout">
      <header className="pp-auth-layout__header">
        <Link to="/" className="pp-auth-layout__brand">
          Placement<span>Pilot</span>
        </Link>
        <Link to="/" className="pp-auth-layout__home-link">
          Back to Home
        </Link>
      </header>
      <main className="pp-auth-layout__main">
        <Outlet />
      </main>
    </div>
  );
}

export default AuthLayout;
