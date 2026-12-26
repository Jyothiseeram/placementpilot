import { Navigate, Outlet, useLocation } from "react-router-dom";
import PageLoader from "../../components/common/PageLoader.jsx";
import { useAuth } from "../../hooks/useAuth.js";
import { ROUTES } from "../routes.js";

/**
 * Protects authenticated student/workspace routes.
 * Waits for session hydration before redirecting unauthenticated visitors to /login.
 */
function ProtectedRoute({ children }) {
  const location = useLocation();
  const {
    isAuthenticated,
    isLoading,
    isRecoverySession,
    profile,
    sessionExpired,
  } = useAuth();

  if (isLoading) {
    return <PageLoader label="Checking your session..." />;
  }

  if (!isAuthenticated) {
    const from = `${location.pathname}${location.search}`;
    return (
      <Navigate
        to={ROUTES.LOGIN}
        replace
        state={{ from, sessionExpired }}
      />
    );
  }

  if (isRecoverySession) {
    return (
      <Navigate
        to={ROUTES.RESET_PASSWORD}
        replace
        state={{ from: `${location.pathname}${location.search}` }}
      />
    );
  }

  if (profile && profile.is_active === false) {
    return (
      <Navigate
        to={ROUTES.LOGIN}
        replace
        state={{
          from: `${location.pathname}${location.search}`,
          inactiveAccount: true,
        }}
      />
    );
  }

  return children || <Outlet />;
}

export default ProtectedRoute;
