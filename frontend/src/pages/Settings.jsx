import { useAuth } from "@/context/AuthContext";
import { LogOut } from "lucide-react";
import Connections from "@/pages/Connections";

export default function Settings() {
  const { user, logout } = useAuth();

  return (
    <div data-testid="settings-page">
      <div className="text-xs tracking-[0.24em] uppercase text-[#4A6359] font-semibold">Profile</div>
      <h1 className="mt-2 font-display font-semibold text-4xl tracking-tight">Settings</h1>

      <div className="mt-10 grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-[#E5EBE8] p-8">
          <div className="flex items-center gap-5">
            {user?.picture ? (
              <img src={user.picture} alt={user.name} className="w-20 h-20 rounded-full object-cover" />
            ) : (
              <div className="w-20 h-20 rounded-full bg-[#092C20] text-white flex items-center justify-center font-display text-2xl">
                {user?.name?.[0] || "A"}
              </div>
            )}
            <div>
              <div className="font-display font-semibold text-2xl">{user?.name}</div>
              <div className="text-sm text-[#4A6359] mt-1">{user?.email}</div>
            </div>
          </div>

          <div className="mt-10 space-y-5">
            <Row label="Account type" value="Artist" />
            <Row label="Sign in method" value="Google" />
            <Row label="Plan" value="Free · MVP" />
          </div>
        </div>

        <div className="bg-[#092C20] text-white rounded-2xl p-8">
          <h3 className="font-display font-semibold text-xl">Sign out</h3>
          <p className="mt-3 text-sm text-white/70">
            End your current session. You'll need to sign in again with Google to come back.
          </p>
          <button
            onClick={logout}
            data-testid="settings-logout"
            className="mt-6 inline-flex items-center gap-2 bg-white text-[#092C20] rounded-full px-5 py-3 text-sm font-semibold hover:bg-white/90 transition-colors"
          >
            <LogOut className="w-4 h-4" /> Sign out
          </button>
        </div>
      </div>

      <div className="mt-12">
        <div className="flex items-end justify-between">
          <div>
            <div className="text-xs tracking-[0.24em] uppercase text-[#4A6359] font-semibold">Connections</div>
            <h2 className="mt-2 font-display font-semibold text-2xl tracking-tight">Link your artist accounts</h2>
            <p className="mt-2 text-sm text-[#4A6359] max-w-xl">Plug in Facebook/Instagram, YouTube and Spotify. Until API keys are configured the connect buttons show a heads-up — no data is lost.</p>
          </div>
        </div>
        <div className="mt-6">
          <Connections embedded />
        </div>
      </div>
    </div>
  );
}

function Row({ label, value }) {
  return (
    <div className="flex items-center justify-between py-4 border-b border-[#E5EBE8] last:border-0">
      <div className="text-[11px] tracking-[0.22em] uppercase text-[#4A6359] font-semibold">{label}</div>
      <div className="text-sm font-semibold">{value}</div>
    </div>
  );
}
