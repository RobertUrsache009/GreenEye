import { NavLink, useNavigate } from "react-router-dom";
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

  return (
    <div className="min-h-screen bg-white flex">
      <aside
        className="w-64 shrink-0 bg-[#092C20] text-white flex flex-col sticky top-0 h-screen"
        data-testid="sidebar"
      >
        <button
          onClick={() => navigate("/dashboard")}
          className="px-6 py-6 flex items-center gap-3 border-b border-white/10 hover:bg-white/5 transition-colors"
          data-testid="sidebar-brand"
        >
          <div className="w-9 h-9 rounded-full bg-white text-[#092C20] flex items-center justify-center font-display font-bold">
            G
          </div>
          <div className="text-left">
            <div className="font-display font-semibold text-lg leading-none">GreenEye</div>
            <div className="text-[11px] tracking-[0.22em] uppercase text-white/60 mt-1">Music</div>
          </div>
        </button>

        <nav className="flex-1 px-3 py-6 space-y-1">
          {navItems.map(({ to, label, icon: Icon, testid }) => (
            <NavLink
              key={to}
              to={to}
              data-testid={testid}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-xl transition-colors text-sm ${
                  isActive
                    ? "bg-white text-[#092C20] font-semibold"
                    : "text-white/80 hover:bg-white/10 hover:text-white"
                }`
              }
            >
              <Icon className="w-4 h-4" strokeWidth={2} />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-white/10 p-4 space-y-3">
          <div className="flex items-center gap-3 px-2" data-testid="sidebar-user">
            {user?.picture ? (
              <img src={user.picture} alt={user.name} className="w-9 h-9 rounded-full object-cover" />
            ) : (
              <div className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center font-display">
                {user?.name?.[0] || "A"}
              </div>
            )}
            <div className="min-w-0">
              <div className="text-sm font-semibold truncate">{user?.name}</div>
              <div className="text-[11px] text-white/60 truncate">{user?.email}</div>
            </div>
          </div>
          <button
            onClick={logout}
            data-testid="logout-button"
            className="w-full flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-sm text-white/90 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Sign out
          </button>
        </div>
      </aside>

      <main className="flex-1 min-w-0">
        <div className="max-w-[1400px] mx-auto px-8 lg:px-12 py-10">
          {children}
        </div>
      </main>
    </div>
  );
}
