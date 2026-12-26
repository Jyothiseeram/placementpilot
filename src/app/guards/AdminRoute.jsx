import { Navigate, Outlet, useLocation } from "react-router-dom";
import PageLoader from "../../components/common/PageLoader.jsx";
import { useAuth } from "../../hooks/useAuth.js";
import { ROUTES } from "../routes.js";

/**
 * Restricts admin console routes to active users whose profile role is 'admin'.
 */
function AdminRoute({ children }) {
  const location = useLocation();
  const { isAuthenticated, isLoading, isProfileLoading, profile } = useAuth();

  if (isLoading || (isAuthenticated && isProfileLoading)) {
    return <PageLoader label="Verifying admin access..." />;
  }

  if (!isAuthenticated) {
    const from = `${location.pathname}${location.search}`;
    return <Navigate to={ROUTES.LOGIN} replace state={{ from }} />;
  }

  if (profile?.role !== "admin" || profile?.is_active === false) {
    return <Navigate to={ROUTES.DASHBOARD} replace />;
  }

  return children || <Outlet />;
}

export default AdminRoute;
