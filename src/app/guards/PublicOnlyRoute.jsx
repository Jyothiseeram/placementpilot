import { Navigate, Outlet, useLocation } from "react-router-dom";
import PageLoader from "../../components/common/PageLoader.jsx";
import { useAuth } from "../../hooks/useAuth.js";
import { ROUTES } from "../routes.js";

function getSafeRedirectTarget(from) {
  if (
    typeof from === "string" &&
    from.startsWith("/") &&
    !from.startsWith("//")
  ) {
    return from;
  }
  return ROUTES.DASHBOARD;
}

/**
 * Guards login, signup, and forgot-password routes from already-authenticated users.
 * Preserves any safe post-login redirect target stored in location.state.from.
 */
function PublicOnlyRoute({ children }) {
  const location = useLocation();
  const { isAuthenticated, isLoading, isRecoverySession, profile } = useAuth();

  if (isLoading) {
    return <PageLoader label="Loading..." />;
  }

  if (isAuthenticated && !isRecoverySession && profile?.is_active !== false) {
    return (
      <Navigate
        to={getSafeRedirectTarget(location.state?.from)}
        replace
      />
    );
  }

  return children || <Outlet />;
}

export default PublicOnlyRoute;
