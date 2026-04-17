import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { Sparkles, TrendingUp, Music2, Youtube, ArrowUpRight } from "lucide-react";

function formatNum(n) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}k`;
  return `${n}`;
}

export default function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);

  useEffect(() => {
    api.get("/dashboard/stats").then(({ data }) => setStats(data)).catch(() => setStats(null));
  }, []);

  return (
    <div data-testid="dashboard-page">
      <div className="flex items-end justify-between flex-wrap gap-6">
        <div>
          <div className="text-xs tracking-[0.24em] uppercase text-[#4A6359] font-semibold">Dashboard</div>
          <h1 className="mt-2 font-display font-semibold text-4xl sm:text-5xl tracking-tight">
            Welcome back, {user?.name?.split(" ")[0] || "Artist"}.
          </h1>
          <p className="mt-3 text-[#4A6359] max-w-xl">Your music, your momentum — in one place.</p>
        </div>
        <Link
          to="/create"
          data-testid="dashboard-create-cta"
          className="brand-button px-5 py-3 rounded-full text-sm font-semibold inline-flex items-center gap-2"
        >
          <Sparkles className="w-4 h-4" />
          Create new post
        </Link>
      </div>

      <div className="mt-10 grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <StatCard
          label="Posts created"
          value={stats ? stats.total_posts : "—"}
          trend="All-time"
          icon={Sparkles}
          testid="stat-posts"
        />
        <StatCard
          label="Monthly streams"
          value={stats ? formatNum(stats.mock_monthly_streams) : "—"}
          trend="+6.2% vs last month"
          icon={Music2}
          testid="stat-streams"
          hint="Spotify (demo)"
        />
        <StatCard
          label="YouTube views"
          value={stats ? formatNum(stats.mock_youtube_views) : "—"}
          trend="+12% vs last month"
          icon={Youtube}
          testid="stat-yt"
          hint="Last 30 days (demo)"
        />
        <StatCard
          label="Follower growth"
          value={stats ? `+${stats.mock_followers_growth}%` : "—"}
          trend="Across channels"
          icon={TrendingUp}
          testid="stat-growth"
        />
      </div>

      <div className="mt-10 grid lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-[#E5EBE8] p-6 sm:p-8">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-semibold text-xl tracking-tight">Recent posts</h2>
            <Link to="/library" className="text-sm text-[#4A6359] hover:text-[#092C20] inline-flex items-center gap-1" data-testid="dashboard-view-library">
              View library <ArrowUpRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="mt-6 divide-y divide-[#E5EBE8]">
            {(stats?.recent_posts || []).length === 0 && (
              <div className="py-16 text-center text-[#4A6359]" data-testid="dashboard-empty">
                <div className="text-sm">No posts yet. Let's make your first one.</div>
                <Link
                  to="/create"
                  className="mt-5 inline-flex brand-button px-5 py-3 rounded-full text-sm font-semibold"
                >
                  <Sparkles className="w-4 h-4 mr-2" /> Create your first post
                </Link>
              </div>
            )}
            {(stats?.recent_posts || []).map((p) => (
              <div key={p.post_id} className="flex items-center justify-between py-4" data-testid="dashboard-recent-row">
                <div>
                  <div className="font-semibold">{p.song_title}</div>
                  <div className="text-xs text-[#4A6359] tracking-wider uppercase mt-1">
                    {p.genre} · {p.platforms.join(" · ")}
                  </div>
                </div>
                <Link
                  to={`/library`}
                  className="text-xs tracking-[0.22em] uppercase text-[#4A6359] hover:text-[#092C20]"
                >
                  Open
                </Link>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-[#092C20] text-white rounded-2xl p-6 sm:p-8 relative overflow-hidden">
          <div className="text-xs tracking-[0.24em] uppercase text-white/60 font-semibold">Today's idea</div>
          <h3 className="mt-3 font-display font-semibold text-2xl leading-tight">
            Turn a studio clip into 4 ready-to-post captions.
          </h3>
          <p className="mt-3 text-sm text-white/70 leading-relaxed">
            Describe your latest song in a sentence. GreenEye will spin it into Instagram and TikTok captions —
            plus matching cover visuals.
          </p>
          <Link
            to="/create"
            data-testid="dashboard-idea-cta"
            className="mt-6 inline-flex items-center gap-2 bg-white text-[#092C20] rounded-full px-5 py-3 text-sm font-semibold hover:bg-white/90 transition-colors"
          >
            Open post studio <ArrowUpRight className="w-4 h-4" />
          </Link>
          <div className="absolute -bottom-10 -right-10 w-48 h-48 rounded-full bg-white/5" />
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value, trend, icon: Icon, testid, hint }) {
  return (
    <div className="bg-white rounded-2xl border border-[#E5EBE8] p-6 hover:shadow-md transition-shadow" data-testid={testid}>
      <div className="flex items-center justify-between">
        <div className="text-[11px] tracking-[0.24em] uppercase text-[#4A6359] font-semibold">{label}</div>
        <div className="w-8 h-8 rounded-lg bg-[#E8F3EE] text-[#092C20] flex items-center justify-center">
          <Icon className="w-4 h-4" />
        </div>
      </div>
      <div className="mt-4 font-display font-semibold text-3xl tracking-tight">{value}</div>
      <div className="mt-2 text-xs text-[#1E8755]">{trend}</div>
      {hint && <div className="mt-1 text-[10px] tracking-[0.22em] uppercase text-[#4A6359]/70">{hint}</div>}
    </div>
  );
}
