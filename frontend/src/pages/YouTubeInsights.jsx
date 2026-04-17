import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "@/lib/api";
import { Users, Eye, Clock, TrendingUp } from "lucide-react";
import {
  ResponsiveContainer, AreaChart, Area, CartesianGrid, XAxis, YAxis, Tooltip,
  PieChart, Pie, Cell, Legend,
} from "recharts";

const COLORS = ["#092C20", "#1E8755", "#4A9F78", "#8FD4B0", "#E8F3EE"];

function fmt(n) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}k`;
  return n.toString();
}

export default function YouTubeInsights() {
  const [data, setData] = useState(null);

  useEffect(() => {
    api.get("/insights/youtube").then(({ data }) => setData(data)).catch(() => setData(null));
  }, []);

  if (!data) return <div className="text-sm text-[#4A6359]">Loading YouTube insights…</div>;

  const ch = data.channel;

  return (
    <div data-testid="youtube-page">
      <div className="rounded-2xl border border-[#E5EBE8] bg-[#F7F9F8] p-5 flex items-center justify-between gap-4 flex-wrap" data-testid="yt-connect-banner">
        <div className="flex items-center gap-3">
          <span className="text-[10px] tracking-[0.22em] uppercase px-3 py-1 rounded-full bg-[#E8F3EE] text-[#092C20] font-semibold">Demo data</span>
          <span className="text-sm text-[#4A6359]">Connect your YouTube channel to replace this with real numbers.</span>
        </div>
        <Link to="/settings" className="brand-button px-4 py-2 rounded-full text-xs font-semibold inline-flex items-center gap-2">
          Connect YouTube
        </Link>
      </div>

      <h1 className="mt-6 font-display font-semibold text-4xl tracking-tight">YouTube</h1>
      <p className="mt-2 text-[#4A6359]">{ch.name}</p>

      <div className="mt-8 grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <Stat icon={Users} label="Subscribers" value={fmt(ch.subscribers)} trend={`+${ch.subscriber_growth_pct}%`} />
        <Stat icon={Eye} label="Total views" value={fmt(ch.total_views)} trend="Last 90 days" />
        <Stat icon={Clock} label="Watch time (hrs)" value={fmt(ch.watch_time_hours)} trend="All-time" />
        <Stat icon={TrendingUp} label="Channel trend" value="Growing" trend="Momentum up" />
      </div>

      <div className="mt-8 grid lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-[#E5EBE8] p-6 sm:p-8">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-semibold text-xl">Views — last 30 days</h2>
          </div>
          <div className="mt-6 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.views_over_time}>
                <defs>
                  <linearGradient id="views" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#092C20" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#092C20" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5EBE8" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: "#4A6359" }} />
                <YAxis tick={{ fontSize: 11, fill: "#4A6359" }} />
                <Tooltip />
                <Area type="monotone" dataKey="value" stroke="#092C20" strokeWidth={2} fill="url(#views)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#E5EBE8] p-6 sm:p-8">
          <h2 className="font-display font-semibold text-xl">Traffic sources</h2>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data.traffic_sources}
                  dataKey="pct"
                  nameKey="source"
                  outerRadius={78}
                  innerRadius={44}
                  paddingAngle={2}
                >
                  {data.traffic_sources.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Legend verticalAlign="bottom" height={36} iconSize={8} wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="mt-8 bg-white rounded-2xl border border-[#E5EBE8] p-6 sm:p-8">
        <h2 className="font-display font-semibold text-xl">Top videos</h2>
        <div className="mt-6 divide-y divide-[#E5EBE8]">
          {data.top_videos.map((v, i) => (
            <div key={i} className="py-4 flex items-center justify-between gap-6" data-testid={`yt-video-${i}`}>
              <div className="min-w-0">
                <div className="font-semibold truncate">{v.title}</div>
                <div className="text-xs text-[#4A6359] mt-1">Published {v.published}</div>
              </div>
              <div className="flex gap-8 text-sm shrink-0">
                <div className="text-right">
                  <div className="font-display font-semibold">{fmt(v.views)}</div>
                  <div className="text-[10px] tracking-[0.22em] uppercase text-[#4A6359]">Views</div>
                </div>
                <div className="text-right">
                  <div className="font-display font-semibold">{fmt(v.likes)}</div>
                  <div className="text-[10px] tracking-[0.22em] uppercase text-[#4A6359]">Likes</div>
                </div>
              </div>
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
