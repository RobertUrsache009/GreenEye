import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Sparkles, Youtube, Music2, LayoutDashboard, ArrowUpRight } from "lucide-react";

const features = [
  {
    icon: Sparkles,
    title: "AI post studio",
    body: "Generate bold caption variations and platform-ready visuals for Instagram and TikTok in seconds.",
  },
  {
    icon: LayoutDashboard,
    title: "Release command center",
    body: "One dashboard to see your posts, monthly momentum and what's driving growth this week.",
  },
  {
    icon: Youtube,
    title: "YouTube pulse",
    body: "Track views, watch time, subscribers and the top videos moving the needle for your channel.",
  },
  {
    icon: Music2,
    title: "Spotify insight",
    body: "Monitor streams, monthly listeners, playlist placements and your top geographies at a glance.",
  },
];

export default function LandingPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (user) navigate("/dashboard", { replace: true });
  }, [user, navigate]);

  return (
    <div className="min-h-screen bg-white text-[#092C20]">
      {/* Nav */}
      <header className="max-w-7xl mx-auto px-6 lg:px-12 py-6 flex items-center justify-between">
        <div className="flex items-center gap-3" data-testid="landing-brand">
          <div className="w-10 h-10 rounded-full bg-[#092C20] text-white flex items-center justify-center font-display font-bold">G</div>
          <div>
            <div className="font-display font-semibold text-lg leading-none">GreenEye</div>
            <div className="text-[10px] tracking-[0.3em] uppercase text-[#4A6359] mt-1">Music</div>
          </div>
        </div>
        <nav className="hidden md:flex items-center gap-8 text-sm text-[#4A6359]">
          <a href="#features" className="hover:text-[#092C20] transition-colors">Features</a>
          <a href="#insights" className="hover:text-[#092C20] transition-colors">Insights</a>
          <a href="#flow" className="hover:text-[#092C20] transition-colors">How it works</a>
        </nav>
        <button
          onClick={login}
          data-testid="landing-signin-btn"
          className="brand-button px-5 py-2.5 rounded-full text-sm font-medium inline-flex items-center gap-2"
        >
          Sign in with Google
          <ArrowUpRight className="w-4 h-4" />
        </button>
      </header>

      {/* Hero */}
      <section className="relative max-w-7xl mx-auto px-6 lg:px-12 pt-16 pb-28">
        <div className="grid lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#E8F3EE] border border-[#E5EBE8] text-[11px] tracking-[0.22em] uppercase text-[#092C20] font-semibold" data-testid="landing-badge">
              <span className="w-1.5 h-1.5 rounded-full bg-[#1E8755]" />
              Built for independent artists
            </div>
            <h1 className="mt-6 font-display font-semibold tracking-tight leading-[0.95] text-5xl sm:text-6xl lg:text-7xl">
              Promote your music like a <em className="not-italic text-[#1E8755]">label</em>.<br />
              Without the label.
            </h1>
            <p className="mt-8 max-w-xl text-lg text-[#4A6359] leading-relaxed">
              GreenEye Music turns a song idea into launch-ready Instagram and TikTok posts, while keeping your
              YouTube and Spotify growth in one clear dashboard.
            </p>
            <div className="mt-10 flex flex-col sm:flex-row gap-4">
              <button
                onClick={login}
                data-testid="landing-cta-primary"
                className="brand-button px-6 py-4 rounded-full text-sm font-semibold inline-flex items-center justify-center gap-2"
              >
                Start promoting free
                <ArrowUpRight className="w-4 h-4" />
              </button>
              <a
                href="#features"
                className="px-6 py-4 rounded-full border border-[#092C20]/15 hover:border-[#092C20] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                data-testid="landing-cta-secondary"
              >
                See what's inside
              </a>
            </div>
            <div className="mt-10 flex items-center gap-6 text-xs tracking-[0.22em] uppercase text-[#4A6359]">
              <span>AI Caption variants</span>
              <span className="w-1 h-1 rounded-full bg-[#4A6359]/40" />
              <span>Image studio</span>
              <span className="w-1 h-1 rounded-full bg-[#4A6359]/40" />
              <span>Analytics</span>
            </div>
          </div>

          <div className="lg:col-span-5 relative">
            <div className="relative rounded-3xl overflow-hidden border border-[#E5EBE8] bg-[#F7F9F8] aspect-[4/5]">
              <img
                src="https://images.unsplash.com/photo-1724273604154-d00516f69e08?crop=entropy&cs=srgb&fm=jpg&q=85"
                alt="Artist in studio"
                className="w-full h-full object-cover"
              />
              <div className="absolute left-4 bottom-4 right-4 rounded-2xl bg-white/95 backdrop-blur p-4 border border-white shadow-lg">
                <div className="text-[10px] tracking-[0.24em] uppercase text-[#4A6359]">Live — this week</div>
                <div className="mt-2 flex items-end justify-between">
                  <div>
                    <div className="font-display text-2xl font-semibold">+38%</div>
                    <div className="text-xs text-[#4A6359]">Spotify monthly listeners</div>
                  </div>
                  <div className="text-right">
                    <div className="font-display text-2xl font-semibold">12.4k</div>
                    <div className="text-xs text-[#4A6359]">YouTube views</div>
                  </div>
                </div>
              </div>
            </div>
            <div className="absolute -top-6 -left-6 w-28 h-28 rounded-2xl bg-[#092C20] text-white p-4 hidden lg:flex flex-col justify-between rotate-[-6deg] shadow-xl">
              <Sparkles className="w-5 h-5" />
              <div className="text-[11px] leading-tight">4 caption variants in 3 seconds</div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="max-w-7xl mx-auto px-6 lg:px-12 py-20 border-t border-[#E5EBE8]">
        <div className="flex items-end justify-between gap-8 flex-wrap">
          <div>
            <div className="text-xs tracking-[0.24em] uppercase text-[#4A6359] font-semibold">What's inside</div>
            <h2 className="mt-3 font-display font-semibold text-3xl sm:text-4xl lg:text-5xl tracking-tight max-w-2xl">
              Every release tool an artist actually opens daily.
            </h2>
          </div>
          <p className="max-w-sm text-[#4A6359]">
            From the first post idea to the first playlist add — GreenEye keeps your launch organized and your
            momentum visible.
          </p>
        </div>

        <div className="mt-14 grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {features.map((f, i) => (
            <div
              key={f.title}
              className="bg-[#F7F9F8] rounded-2xl p-7 border border-transparent hover:border-[#E5EBE8] hover:-translate-y-1 transition-all"
              data-testid={`landing-feature-${i}`}
            >
              <div className="w-11 h-11 rounded-xl bg-[#092C20] text-white flex items-center justify-center">
                <f.icon className="w-5 h-5" strokeWidth={2} />
              </div>
              <h3 className="mt-5 font-display font-semibold text-lg tracking-tight">{f.title}</h3>
              <p className="mt-2 text-sm text-[#4A6359] leading-relaxed">{f.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Insight block */}
      <section id="insights" className="bg-[#092C20] text-white py-24">
        <div className="max-w-7xl mx-auto px-6 lg:px-12 grid lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6">
            <div className="text-xs tracking-[0.24em] uppercase text-white/60 font-semibold">Built for the road</div>
            <h2 className="mt-3 font-display font-semibold text-4xl lg:text-5xl tracking-tight">
              Your YouTube + Spotify numbers, side by side.
            </h2>
            <p className="mt-6 text-white/70 max-w-xl leading-relaxed">
              No more swapping between tabs and dashboards. See what's working on each platform, spot the
              moment a song starts climbing, and know where to push next.
            </p>
            <button
              onClick={login}
              data-testid="landing-insights-cta"
              className="mt-10 px-6 py-4 rounded-full bg-white text-[#092C20] text-sm font-semibold inline-flex items-center gap-2 hover:bg-white/90 transition-colors"
            >
              Connect your artist profile
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>

          <div className="lg:col-span-6 grid grid-cols-2 gap-4">
            {[
              { label: "Monthly listeners", value: "214k", trend: "+6.2%" },
              { label: "YouTube views", value: "2.1M", trend: "+12%" },
              { label: "Saves", value: "84k", trend: "+3.1%" },
              { label: "Playlist adds", value: "124", trend: "+18%" },
            ].map((s) => (
              <div key={s.label} className="rounded-2xl bg-white/5 border border-white/10 p-6">
                <div className="text-[11px] tracking-[0.22em] uppercase text-white/60">{s.label}</div>
                <div className="mt-3 font-display font-semibold text-3xl">{s.value}</div>
                <div className="mt-1 text-xs text-[#8FD4B0]">{s.trend} this month</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="flow" className="max-w-7xl mx-auto px-6 lg:px-12 py-24">
        <div className="text-xs tracking-[0.24em] uppercase text-[#4A6359] font-semibold">How it works</div>
        <h2 className="mt-3 font-display font-semibold text-3xl sm:text-4xl lg:text-5xl tracking-tight max-w-3xl">
          Three steps from a song idea to a post you'd actually publish.
        </h2>
        <div className="mt-14 grid md:grid-cols-3 gap-5">
          {[
            { n: "01", t: "Sign in with Google", d: "Create your artist workspace in seconds. No credit card, no noise." },
            { n: "02", t: "Describe your release", d: "Tell us your song, mood and genre. We handle the rest — captions + visuals." },
            { n: "03", t: "Copy, download, publish", d: "Grab the variations you love, post to IG and TikTok, and watch the numbers move." },
          ].map((s) => (
            <div key={s.n} className="bg-white rounded-2xl border border-[#E5EBE8] p-8" data-testid={`landing-step-${s.n}`}>
              <div className="font-display text-5xl font-semibold text-[#1E8755]">{s.n}</div>
              <div className="mt-6 font-display font-semibold text-xl">{s.t}</div>
              <p className="mt-2 text-sm text-[#4A6359]">{s.d}</p>
            </div>
          ))}
        </div>

        <div className="mt-16 rounded-3xl bg-[#F7F9F8] border border-[#E5EBE8] p-10 lg:p-14 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
          <div>
            <h3 className="font-display font-semibold text-3xl tracking-tight">Ready to promote your next song?</h3>
            <p className="mt-3 text-[#4A6359] max-w-xl">Sign in with Google. Get your first AI-generated post variations in under a minute.</p>
          </div>
          <button
            onClick={login}
            data-testid="landing-final-cta"
            className="brand-button px-6 py-4 rounded-full text-sm font-semibold inline-flex items-center gap-2"
          >
            Get started
            <ArrowUpRight className="w-4 h-4" />
          </button>
        </div>
      </section>

      <footer className="border-t border-[#E5EBE8] py-10">
        <div className="max-w-7xl mx-auto px-6 lg:px-12 flex items-center justify-between text-sm text-[#4A6359]">
          <div>© {new Date().getFullYear()} GreenEye Music</div>
          <div className="tracking-[0.22em] uppercase text-xs">Made for artists</div>
        </div>
      </footer>
    </div>
  );
}
