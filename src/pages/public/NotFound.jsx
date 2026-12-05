import { Link } from "react-router-dom";
import Card from "../../components/ui/Card.jsx";
import "./NotFound.css";

/**
 * 404 fallback page for unmatched URLs.
 */
function NotFound() {
  return (
    <section className="pp-not-found">
      <Card elevated padding="lg" className="pp-not-found__card">
        <p className="pp-not-found__code">404</p>
        <h1 className="pp-not-found__title">Page Not Found</h1>
        <p className="pp-not-found__desc">
          The page you requested does not exist or may have moved.
        </p>
        <div className="pp-not-found__actions">
          <Link to="/" className="pp-btn pp-btn--primary pp-btn--md">
            Go to Home
          </Link>
          <Link to="/features" className="pp-btn pp-btn--outline pp-btn--md">
            Explore Features
          </Link>
        </div>
      </Card>
    </section>
  );
}

export default NotFound;
