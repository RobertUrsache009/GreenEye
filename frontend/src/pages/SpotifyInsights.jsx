import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "@/lib/api";
import { Users, Music2, TrendingUp, Headphones } from "lucide-react";
import {
  ResponsiveContainer, LineChart, Line, CartesianGrid, XAxis, YAxis, Tooltip,
  BarChart, Bar,
} from "recharts";

function fmt(n) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}k`;
  return n.toString();
}

export default function SpotifyInsights() {
  const [data, setData] = useState(null);

  useEffect(() => {
    api.get("/insights/spotify").then(({ data }) => setData(data)).catch(() => setData(null));
  }, []);

  if (!data) return <div className="text-sm text-[#4A6359]">Loading Spotify insights…</div>;
  const a = data.artist;

  return (
    <div data-testid="spotify-page">
      <div className="rounded-2xl border border-[#E5EBE8] bg-[#F7F9F8] p-5 flex items-center justify-between gap-4 flex-wrap" data-testid="sp-connect-banner">
        <div className="flex items-center gap-3">
          <span className="text-[10px] tracking-[0.22em] uppercase px-3 py-1 rounded-full bg-[#E8F3EE] text-[#092C20] font-semibold">Demo data</span>
          <span className="text-sm text-[#4A6359]">Connect your Spotify artist profile to pull real streams and listeners.</span>
        </div>
        <Link to="/settings" className="brand-button px-4 py-2 rounded-full text-xs font-semibold inline-flex items-center gap-2">
          Connect Spotify
        </Link>
      </div>
      <h1 className="mt-6 font-display font-semibold text-4xl tracking-tight">Spotify</h1>
      <p className="mt-2 text-[#4A6359]">{a.name}</p>

      <div className="mt-8 grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <Stat icon={Headphones} label="Monthly listeners" value={fmt(a.monthly_listeners)} trend={`+${a.listener_growth_pct}%`} />
        <Stat icon={Users} label="Followers" value={fmt(a.followers)} trend="Lifetime" />
        <Stat icon={Music2} label="Total streams" value={fmt(a.total_streams)} trend="Lifetime" />
        <Stat icon={TrendingUp} label="Momentum" value="Rising" trend="4-week trend" />
      </div>

      <div className="mt-8 grid lg:grid-cols-2 gap-5">
        <div className="bg-white rounded-2xl border border-[#E5EBE8] p-6 sm:p-8">
          <h2 className="font-display font-semibold text-xl">Streams — last 30 days</h2>
          <div className="mt-6 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.streams_over_time}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5EBE8" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: "#4A6359" }} />
                <YAxis tick={{ fontSize: 11, fill: "#4A6359" }} />
                <Tooltip />
                <Line type="monotone" dataKey="value" stroke="#1E8755" strokeWidth={2.5} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#E5EBE8] p-6 sm:p-8">
          <h2 className="font-display font-semibold text-xl">Listeners — last 30 days</h2>
          <div className="mt-6 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.listeners_over_time}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5EBE8" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: "#4A6359" }} />
                <YAxis tick={{ fontSize: 11, fill: "#4A6359" }} />
                <Tooltip />
                <Line type="monotone" dataKey="value" stroke="#092C20" strokeWidth={2.5} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="mt-8 grid lg:grid-cols-5 gap-5">
        <div className="lg:col-span-3 bg-white rounded-2xl border border-[#E5EBE8] p-6 sm:p-8">
          <h2 className="font-display font-semibold text-xl">Top tracks</h2>
          <div className="mt-6 divide-y divide-[#E5EBE8]">
            {data.top_tracks.map((t, i) => (
              <div key={i} className="py-4 flex items-center justify-between gap-4" data-testid={`sp-track-${i}`}>
                <div className="flex items-center gap-4 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-[#092C20] text-white flex items-center justify-center font-display font-semibold">
                    {i + 1}
                  </div>
                  <div className="min-w-0">
                    <div className="font-semibold truncate">{t.title}</div>
                    <div className="text-xs text-[#4A6359] mt-1">{fmt(t.saves)} saves</div>
                  </div>
                </div>
                <div className="font-display font-semibold">{fmt(t.streams)}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-2 bg-white rounded-2xl border border-[#E5EBE8] p-6 sm:p-8">
          <h2 className="font-display font-semibold text-xl">Top countries</h2>
          <div className="mt-6 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.top_countries} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#E5EBE8" />
                <XAxis type="number" tick={{ fontSize: 11, fill: "#4A6359" }} />
                <YAxis type="category" dataKey="country" width={90} tick={{ fontSize: 11, fill: "#092C20" }} />
                <Tooltip />
                <Bar dataKey="listeners" fill="#092C20" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="mt-8 bg-white rounded-2xl border border-[#E5EBE8] p-6 sm:p-8">
        <h2 className="font-display font-semibold text-xl">Editorial playlist adds</h2>
        <div className="mt-6 grid sm:grid-cols-3 gap-4">
          {data.playlists_features.map((p, i) => (
            <div key={i} className="rounded-xl bg-[#F7F9F8] p-5 border border-[#E5EBE8]">
              <div className="text-[11px] tracking-[0.22em] uppercase text-[#4A6359] font-semibold">{p.name}</div>
              <div className="mt-3 font-display font-semibold text-2xl">{p.adds} adds</div>
              <div className="mt-1 text-xs text-[#4A6359]">{fmt(p.followers)} followers</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Stat({ icon: Icon, label, value, trend }) {
  return (
    <div className="bg-white rounded-2xl border border-[#E5EBE8] p-6">
      <div className="flex items-center justify-between">
        <div className="text-[11px] tracking-[0.24em] uppercase text-[#4A6359] font-semibold">{label}</div>
        <div className="w-8 h-8 rounded-lg bg-[#E8F3EE] text-[#092C20] flex items-center justify-center">
          <Icon className="w-4 h-4" />
        </div>
      </div>
      <div className="mt-4 font-display font-semibold text-3xl">{value}</div>
      <div className="mt-2 text-xs text-[#1E8755]">{trend}</div>
    </div>
  );
}
