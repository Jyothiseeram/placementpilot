import DashboardLayout from "../../layouts/DashboardLayout.jsx";

/**
 * Student workspace layout shell delegating to DashboardLayout.
 */
function StudentLayout({ children }) {
  return <DashboardLayout>{children}</DashboardLayout>;
}

export default StudentLayout;
