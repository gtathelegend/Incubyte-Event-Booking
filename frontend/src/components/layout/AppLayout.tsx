import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

export function AppLayout() {
  const { isAuthenticated, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `rounded-[7px] px-3 py-2 text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-[#0D0D0C] ${
      isActive
        ? "bg-[#0D0D0C]/8 text-[#0D0D0C]"
        : "text-[#0D0D0C]/60 hover:bg-[#0D0D0C]/5 hover:text-[#0D0D0C]"
    }`;

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF6EF] text-[#0D0D0C]">
      <header className="sticky top-0 z-30 border-b border-[#0D0D0C]/10 bg-[#FBF6EF]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link
            to="/"
            className="flex items-center gap-2.5 text-xl font-semibold tracking-tight text-[#0D0D0C] focus:outline-none focus:ring-2 focus:ring-[#0D0D0C] rounded-lg px-1"
          >
            <span
              className="inline-block h-3 w-3 rounded-full bg-[#0D0D0C]"
              aria-hidden="true"
            />
            <span>EventHub</span>
          </Link>

          <nav aria-label="Main navigation" className="flex items-center gap-1 sm:gap-3">
            <NavLink to="/" end className={navLinkClass}>
              Home
            </NavLink>
            {isAuthenticated ? (
              <>
                <NavLink to="/events" className={navLinkClass}>
                  Events
                </NavLink>
                <NavLink to="/bookings" className={navLinkClass}>
                  My Bookings
                </NavLink>
                {isAdmin && (
                  <NavLink to="/admin" className={navLinkClass}>
                    Admin
                  </NavLink>
                )}
                <button
                  type="button"
                  onClick={handleLogout}
                  className="ml-2 rounded-[7px] border-[1.4px] border-[#0D0D0C] bg-transparent px-4 py-1.5 text-sm font-medium text-[#0D0D0C] transition-colors hover:bg-[#0D0D0C] hover:text-[#FBF6EF] focus:outline-none focus:ring-2 focus:ring-[#0D0D0C] focus:ring-offset-2 focus:ring-offset-[#FBF6EF]"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <NavLink to="/login" className={navLinkClass}>
                  Sign in
                </NavLink>
                <NavLink
                  to="/register"
                  className="ml-1 rounded-[7px] border-[1.4px] border-[#0D0D0C] bg-transparent px-4 py-1.5 text-sm font-medium text-[#0D0D0C] transition-colors hover:bg-[#0D0D0C] hover:text-[#FBF6EF] focus:outline-none focus:ring-2 focus:ring-[#0D0D0C]"
                >
                  Register
                </NavLink>
              </>
            )}
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <Outlet />
      </main>
    </div>
  );
}
