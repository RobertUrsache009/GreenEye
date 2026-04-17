import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { toast } from "sonner";
import { Instagram, Youtube, Music2, Link2, CheckCircle2, Lock } from "lucide-react";

const PROVIDERS = [
  {
    id: "meta",
    name: "Facebook / Instagram",
    description: "Connect your Meta Business account to publish directly and read IG insights.",
    icon: Instagram,
    color: "#E4405F",
  },
  {
    id: "youtube",
    name: "YouTube",
    description: "Connect your channel to pull real views, watch time and subscriber growth.",
    icon: Youtube,
    color: "#FF0000",
  },
  {
    id: "spotify",
    name: "Spotify",
    description: "Connect your artist account for followers, top tracks and country data.",
    icon: Music2,
    color: "#1DB954",
  },
];

export default function Connections({ embedded = false }) {
  const [status, setStatus] = useState(null);
  const [busy, setBusy] = useState(null);

  const load = () => {
    api.get("/integrations/status").then(({ data }) => setStatus(data)).catch(() => setStatus(null));
  };

  useEffect(() => { load(); }, []);

  const connect = async (provider) => {
    setBusy(provider);
    try {
      const { data } = await api.post(`/integrations/${provider}/connect`);
      window.location.href = data.authorize_url;
    } catch (e) {
      const msg = e?.response?.data?.detail || "Could not start OAuth";
      toast.info(msg, { duration: 6000 });
    } finally {
      setBusy(null);
    }
  };

  const disconnect = async (provider) => {
    try {
      await api.delete(`/integrations/${provider}`);
      toast.success("Disconnected");
      load();
    } catch { toast.error("Failed to disconnect"); }
  };

  return (
    <div className={embedded ? "" : ""} data-testid="connections-section">
      {!embedded && (
        <div>
          <div className="text-xs tracking-[0.24em] uppercase text-[#4A6359] font-semibold">Connections</div>
          <h1 className="mt-2 font-display font-semibold text-4xl tracking-tight">Connect your accounts</h1>
        </div>
      )}

      <div className={`grid gap-4 ${embedded ? "" : "mt-8"}`}>
        {PROVIDERS.map((p) => {
          const st = status?.[p.id];
          const configured = st?.configured;
          const connected = st?.connected;
          return (
            <div key={p.id} className="bg-white rounded-2xl border border-[#E5EBE8] p-6 flex items-center justify-between gap-4 flex-wrap" data-testid={`connection-${p.id}`}>
              <div className="flex items-center gap-4 min-w-0">
                <div className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0" style={{ background: p.color + "15", color: p.color }}>
                  <p.icon className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="font-display font-semibold text-lg flex items-center gap-2">
                    {p.name}
                    {connected && <CheckCircle2 className="w-4 h-4 text-[#1E8755]" />}
                  </div>
                  <div className="text-sm text-[#4A6359]">{p.description}</div>
                </div>
              </div>

              <div className="flex items-center gap-3">
                {!configured && (
                  <span className="inline-flex items-center gap-1.5 text-[10px] tracking-[0.22em] uppercase text-[#4A6359] font-semibold px-3 py-1.5 rounded-full bg-[#F7F9F8] border border-[#E5EBE8]" data-testid={`connection-pending-${p.id}`}>
                    <Lock className="w-3 h-3" /> API keys needed
                  </span>
                )}
                {connected ? (
                  <button
                    onClick={() => disconnect(p.id)}
                    className="px-4 py-2 rounded-full border border-[#092C20]/15 hover:border-red-400 hover:text-red-500 text-sm transition-colors"
                    data-testid={`disconnect-${p.id}`}
                  >
                    Disconnect
                  </button>
                ) : (
                  <button
                    onClick={() => connect(p.id)}
                    disabled={busy === p.id}
                    className="brand-button px-4 py-2 rounded-full text-sm font-semibold inline-flex items-center gap-2 disabled:opacity-60"
                    data-testid={`connect-${p.id}`}
                  >
                    <Link2 className="w-3.5 h-3.5" /> Connect
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {status && !Object.values(status).some((s) => s.configured) && (
        <div className="mt-6 rounded-2xl bg-[#092C20] text-white p-6" data-testid="connections-help">
          <div className="text-[11px] tracking-[0.24em] uppercase text-white/60 font-semibold">For the admin</div>
          <div className="mt-2 font-display font-semibold text-lg">Go live when you're ready</div>
          <p className="mt-2 text-sm text-white/70 leading-relaxed">
            Add <code className="px-1.5 py-0.5 rounded bg-white/10 text-xs">META_APP_ID</code>, <code className="px-1.5 py-0.5 rounded bg-white/10 text-xs">YOUTUBE_CLIENT_ID</code> and <code className="px-1.5 py-0.5 rounded bg-white/10 text-xs">SPOTIFY_CLIENT_ID</code> (and their secrets + redirect URIs) to <code className="px-1.5 py-0.5 rounded bg-white/10 text-xs">backend/.env</code> and restart the backend. The connect flow activates automatically.
          </p>
        </div>
      )}
    </div>
  );
}
