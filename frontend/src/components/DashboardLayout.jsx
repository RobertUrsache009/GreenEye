import { useEffect, useState } from "react";
import { NavLink, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import {
  LayoutDashboard,
  Sparkles,
  Library as LibraryIcon,
  CalendarDays,
  Youtube,
  Music2,
  Settings as SettingsIcon,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Menu,
  X,
} from "lucide-react";

const navItems = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard, testid: "nav-dashboard" },
  { to: "/create", label: "Create Post", icon: Sparkles, testid: "nav-create" },
  { to: "/library", label: "Library", icon: LibraryIcon, testid: "nav-library" },
  { to: "/calendar", label: "Calendar", icon: CalendarDays, testid: "nav-calendar" },
  { to: "/youtube", label: "YouTube", icon: Youtube, testid: "nav-youtube" },
  { to: "/spotify", label: "Spotify", icon: Music2, testid: "nav-spotify" },
  { to: "/settings", label: "Settings", icon: SettingsIcon, testid: "nav-settings" },
];

export default function DashboardLayout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [collapsed, setCollapsed] = useState(() => {
    if (typeof window === "undefined") return false;
    return window.localStorage.getItem("ge_sidebar_collapsed") === "1";
  });
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    window.localStorage.setItem("ge_sidebar_collapsed", collapsed ? "1" : "0");
  }, [collapsed]);

  // Close mobile drawer on route change
  useEffect(() => { setMobileOpen(false); }, [location.pathname]);

  const sidebarWidth = collapsed ? "lg:w-20" : "lg:w-64";

  return (
    <div className="min-h-screen bg-white flex">
      {/* Mobile top bar */}
      <div className="lg:hidden fixed top-0 left-0 right-0 z-30 bg-white border-b border-[#E5EBE8] h-14 flex items-center justify-between px-4">
        <button
          onClick={() => setMobileOpen(true)}
          data-testid="mobile-menu-open"
          className="w-10 h-10 rounded-lg hover:bg-[#F7F9F8] flex items-center justify-center"
        >
          <Menu className="w-5 h-5 text-[#092C20]" />
        </button>
        <div className="flex items-center gap-2" onClick={() => navigate("/dashboard")}>
          <div className="w-8 h-8 rounded-full bg-[#092C20] text-white flex items-center justify-center font-display font-bold text-sm">G</div>
          <div className="font-display font-semibold text-[#092C20]">GreenEye</div>
        </div>
        <div className="w-10" />
      </div>

      {/* Mobile backdrop */}
      {mobileOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black/40 z-40"
          onClick={() => setMobileOpen(false)}
          data-testid="mobile-backdrop"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`
          fixed lg:sticky top-0 left-0 h-screen bg-[#092C20] text-white flex flex-col z-50
          transition-[width,transform] duration-300 ease-in-out
          ${mobileOpen ? "translate-x-0" : "-translate-x-full"} lg:translate-x-0
          w-64 ${sidebarWidth} shrink-0
        `}
        data-testid="sidebar"
        data-collapsed={collapsed ? "true" : "false"}
      >
        <div className={`flex items-center border-b border-white/10 ${collapsed ? "lg:justify-center" : ""} px-4 py-5 gap-3`}>
          <button
            onClick={() => navigate("/dashboard")}
            className="flex items-center gap-3 min-w-0 hover:opacity-90"
            data-testid="sidebar-brand"
          >
            <div className="w-9 h-9 rounded-full bg-white text-[#092C20] flex items-center justify-center font-display font-bold shrink-0">G</div>
            {!collapsed && (
              <div className="text-left min-w-0 lg:block">
                <div className="font-display font-semibold text-lg leading-none truncate">GreenEye</div>
                <div className="text-[11px] tracking-[0.22em] uppercase text-white/60 mt-1">Music</div>
              </div>
            )}
          </button>
          {/* Mobile close button */}
          <button
            onClick={() => setMobileOpen(false)}
            className="ml-auto lg:hidden w-9 h-9 rounded-lg hover:bg-white/10 flex items-center justify-center"
            data-testid="mobile-menu-close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 px-3 py-6 space-y-1 overflow-y-auto">
          {navItems.map(({ to, label, icon: Icon, testid }) => (
            <NavLink
              key={to}
              to={to}
              data-testid={testid}
              title={collapsed ? label : undefined}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl transition-colors text-sm ${
                  collapsed ? "lg:justify-center lg:px-0 px-4" : "px-4"
                } py-3 ${
                  isActive
                    ? "bg-white text-[#092C20] font-semibold"
                    : "text-white/80 hover:bg-white/10 hover:text-white"
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" strokeWidth={2} />
              {!collapsed && <span className="truncate">{label}</span>}
            </NavLink>
          ))}
        </nav>

        {/* Collapse toggle - desktop only */}
        <button
          onClick={() => setCollapsed((c) => !c)}
          data-testid="sidebar-toggle"
          className="hidden lg:flex items-center justify-center mx-3 mb-2 h-10 rounded-xl bg-white/5 hover:bg-white/10 text-white/80 hover:text-white transition-colors"
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          {!collapsed && <span className="ml-2 text-xs tracking-[0.18em] uppercase">Collapse</span>}
        </button>

        <div className="border-t border-white/10 p-3 space-y-2">
          <div
            className={`flex items-center gap-3 px-2 py-1 ${collapsed ? "lg:justify-center lg:px-0" : ""}`}
            data-testid="sidebar-user"
            title={collapsed ? `${user?.name} — ${user?.email}` : undefined}
          >
            {user?.picture ? (
              <img src={user.picture} alt={user.name} className="w-9 h-9 rounded-full object-cover shrink-0" />
            ) : (
              <div className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center font-display shrink-0">
                {user?.name?.[0] || "A"}
              </div>
            )}
            {!collapsed && (
              <div className="min-w-0">
                <div className="text-sm font-semibold truncate">{user?.name}</div>
                <div className="text-[11px] text-white/60 truncate">{user?.email}</div>
              </div>
            )}
          </div>
          <button
            onClick={logout}
            data-testid="logout-button"
            title={collapsed ? "Sign out" : undefined}
            className={`w-full flex items-center gap-2 rounded-xl bg-white/5 hover:bg-white/10 text-sm text-white/90 transition-colors ${
              collapsed ? "lg:justify-center lg:px-0 px-4" : "px-4"
            } py-2.5`}
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!collapsed && <span>Sign out</span>}
          </button>
        </div>
      </aside>

      <main className="flex-1 min-w-0 pt-14 lg:pt-0">
        <div className="max-w-[1400px] mx-auto px-5 sm:px-8 lg:px-12 py-8 lg:py-10">
          {children}
        </div>
      </main>
    </div>
  );
}
