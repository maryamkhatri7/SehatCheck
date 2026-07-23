import { Navigate } from "react-router-dom";
import { useAuthStore } from "../store/authStore";

/**
 * `role` can be a single role string ("admin") or an array of allowed
 * roles (["admin", "doctor"]).
 */
export default function ProtectedRoute({ children, role }) {
  const { isAuthenticated, user } = useAuthStore();

  if (!isAuthenticated) return <Navigate to="/login" replace />;

  if (role) {
    const allowedRoles = Array.isArray(role) ? role : [role];
    if (!allowedRoles.includes(user?.role)) return <Navigate to="/" replace />;
  }

  return children;
}
