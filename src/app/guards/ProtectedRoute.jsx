import { Outlet } from "react-router-dom";

/**
 * Pass-through route guard stub until Phase 3 authentication is implemented.
 */
function ProtectedRoute({ children }) {
  return children || <Outlet />;
}

export default ProtectedRoute;
