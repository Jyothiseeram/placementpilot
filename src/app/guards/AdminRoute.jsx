import { Outlet } from "react-router-dom";

/**
 * Pass-through admin route guard stub until Phase 3/14 role checks are implemented.
 */
function AdminRoute({ children }) {
  return children || <Outlet />;
}

export default AdminRoute;
