import { Outlet } from "react-router-dom";

/**
 * Pass-through public-only route guard stub until Phase 3 authentication is implemented.
 */
function PublicOnlyRoute({ children }) {
  return children || <Outlet />;
}

export default PublicOnlyRoute;
