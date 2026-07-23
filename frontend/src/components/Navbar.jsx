import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Activity, LogOut, LayoutDashboard, Menu, X, ShieldCheck } from "lucide-react";
import { useAuthStore } from "../store/authStore";
import Button from "./ui/Button";

// Nav link with a per-item animated underline: a thin bar that grows
// from the left on hover/focus and retracts on the way out.
function NavItem({ to, onClick, children }) {
  return (
    <Link
      to={to}
      onClick={onClick}
      className="group relative inline-flex w-fit items-center gap-1.5 py-1 text-[var(--color-ink-soft)] transition-colors hover:text-[var(--color-primary)]"
    >
      {children}
      <span className="pointer-events-none absolute -bottom-0.5 left-0 h-[2px] w-full origin-left scale-x-0 rounded-full bg-[var(--color-primary)] transition-transform duration-300 ease-out group-hover:scale-x-100 group-focus-visible:scale-x-100" />
    </Link>
  );
}

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuthStore();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate("/");
  };

  const dashboardPath =
    user?.role === "admin"
      ? "/admin/dashboard"
      : user?.role === "doctor"
      ? "/doctor/dashboard"
      : "/dashboard";

  const NavLinks = ({ onClick = () => {} }) => {
    const isStaff = user?.role === "doctor" || user?.role === "admin";
    return (
      <>
        {isStaff ? (
          <NavItem onClick={onClick} to="/symptom-trends">
            Analysis
          </NavItem>
        ) : (
          <NavItem onClick={onClick} to="/symptom-checker">
            Symptom Checker
          </NavItem>
        )}
        {isStaff ? null : (
          <NavItem onClick={onClick} to="/doctors">
            Find a Doctor
          </NavItem>
        )}
        <NavItem onClick={onClick} to="/health-library">
          Health Library
        </NavItem>
      </>
    );
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--color-border)] bg-white/80 backdrop-blur-md">
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
        <Link to="/" className="flex items-center gap-2">
          <Activity size={22} className="text-[var(--color-primary)]" strokeWidth={2.5} />
          <span className="font-display text-lg font-semibold tracking-tight text-[var(--color-ink)]">
            Sehat<span className="text-[var(--color-primary)]">Check</span>
          </span>
        </Link>

        {/* Desktop nav */}
        <div className="hidden items-center gap-6 text-sm font-medium text-[var(--color-ink-soft)] md:flex">
          <NavLinks />

          {isAuthenticated ? (
            <div className="flex items-center gap-3">
              <NavItem to={dashboardPath}>
                <span className="flex items-center gap-1.5">
                  {user?.role === "admin" ? <ShieldCheck size={16} /> : <LayoutDashboard size={16} />}
                  Dashboard
                </span>
              </NavItem>
              {user?.role === "patient" && <NavItem to="/profile">My Profile</NavItem>}
              <Button variant="ghost" size="sm" onClick={handleLogout}>
                <LogOut size={15} /> Logout
              </Button>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <NavItem to="/login">Log in</NavItem>
              <Button size="sm" onClick={() => navigate("/signup")}>
                Sign up
              </Button>
            </div>
          )}
        </div>

        {/* Mobile toggle */}
        <button
          className="rounded-lg p-2 text-[var(--color-ink)] md:hidden"
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label="Toggle menu"
        >
          {mobileOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </nav>

      {/* Mobile menu */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="overflow-hidden border-t border-[var(--color-border)] bg-white md:hidden"
          >
            <div className="flex flex-col gap-4 px-6 py-5 text-sm font-medium text-[var(--color-ink-soft)]">
              <NavLinks onClick={() => setMobileOpen(false)} />
              {isAuthenticated ? (
                <>
                  <Link
                    to={dashboardPath}
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-1.5 hover:text-[var(--color-primary)] hover:underline underline-offset-2"
                  >
                    {user?.role === "admin" ? <ShieldCheck size={16} /> : <LayoutDashboard size={16} />}
                    Dashboard
                  </Link>
                  {user?.role === "patient" && (
                    <Link to="/profile" onClick={() => setMobileOpen(false)} className="hover:text-[var(--color-primary)] hover:underline underline-offset-2">
                      My Profile
                    </Link>
                  )}
                  <button onClick={handleLogout} className="flex items-center gap-1.5 text-left hover:text-[var(--color-urgent)]">
                    <LogOut size={15} /> Logout
                  </button>
                </>
              ) : (
                <>
                  <Link to="/login" onClick={() => setMobileOpen(false)} className="hover:text-[var(--color-primary)] hover:underline underline-offset-2">
                    Log in
                  </Link>
                  <Link to="/signup" onClick={() => setMobileOpen(false)}>
                    <Button className="w-full">Sign up</Button>
                  </Link>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
