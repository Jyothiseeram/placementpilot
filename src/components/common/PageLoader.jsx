import Spinner from "../ui/Spinner.jsx";
import "./PageLoader.css";

/**
 * Centered suspense fallback loader for lazy-loaded routes.
 */
function PageLoader({ message = "Loading page..." }) {
  return (
    <div className="pp-page-loader" role="status" aria-live="polite">
      <Spinner size="lg" label={message} />
      <p className="pp-page-loader__text">{message}</p>
    </div>
  );
}

export default PageLoader;
