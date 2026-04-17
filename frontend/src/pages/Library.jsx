import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "@/lib/api";
import { toast } from "sonner";
import { Sparkles, Trash2, Copy, Download, Instagram, Music2, CalendarDays } from "lucide-react";
import ScheduleDialog from "@/components/ScheduleDialog";

const STATUS_COLORS = {
  scheduled: "bg-[#E8F3EE] text-[#092C20]",
  ready: "bg-[#092C20] text-white",
  published: "bg-[#1E8755] text-white",
  draft: "bg-[#F7F9F8] text-[#4A6359] border border-[#E5EBE8]",
};

export default function Library() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [active, setActive] = useState(null);
  const [activeDetail, setActiveDetail] = useState(null);
  const [scheduleOpen, setScheduleOpen] = useState(false);

  const load = () => {
    setLoading(true);
    api.get("/posts").then(({ data }) => setPosts(data)).catch(() => setPosts([])).finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const open = async (id) => {
    setActive(id);
    setActiveDetail(null);
    try {
      const { data } = await api.get(`/posts/${id}`);
      setActiveDetail(data);
    } catch { setActiveDetail(null); }
  };

  const remove = async (id) => {
    try {
      await api.delete(`/posts/${id}`);
      setPosts((ps) => ps.filter((p) => p.post_id !== id));
      if (active === id) { setActive(null); setActiveDetail(null); }
      toast.success("Post removed");
    } catch { toast.error("Failed to remove"); }
  };

  const copyCaption = (c) => {
    navigator.clipboard.writeText(`${c.caption}\n\n${c.hashtags.join(" ")}`);
    toast.success("Caption copied");
  };

  const downloadImage = (img, idx) => {
    const a = document.createElement("a");
    a.href = `data:${img.mime_type};base64,${img.data}`;
    a.download = `greeneye-${img.platform}-${idx}.png`;
    a.click();
  };

  return (
    <div data-testid="library-page">
      <div className="flex items-end justify-between flex-wrap gap-4">
        <div>
          <div className="text-xs tracking-[0.24em] uppercase text-[#4A6359] font-semibold">Library</div>
          <h1 className="mt-2 font-display font-semibold text-4xl tracking-tight">Your posts</h1>
        </div>
        <Link to="/create" className="brand-button px-5 py-3 rounded-full text-sm font-semibold inline-flex items-center gap-2" data-testid="library-create-cta">
          <Sparkles className="w-4 h-4" /> New post
        </Link>
      </div>

      <div className="mt-10 grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 space-y-3">
          {loading && <div className="text-sm text-[#4A6359]">Loading…</div>}
          {!loading && posts.length === 0 && (
            <div className="bg-white rounded-2xl border border-dashed border-[#E5EBE8] p-10 text-center">
              <div className="font-display font-semibold text-lg">No posts yet</div>
              <p className="text-sm text-[#4A6359] mt-2">Generate your first post in the studio.</p>
              <Link to="/create" className="mt-5 inline-flex brand-button px-5 py-3 rounded-full text-sm font-semibold">
                <Sparkles className="w-4 h-4 mr-2" /> Create post
              </Link>
            </div>
          )}
          {posts.map((p) => (
            <button
              key={p.post_id}
              onClick={() => open(p.post_id)}
              data-testid={`library-row-${p.post_id}`}
              className={`w-full text-left bg-white rounded-xl border p-5 transition-all ${
                active === p.post_id ? "border-[#092C20]" : "border-[#E5EBE8] hover:border-[#092C20]/40"
              }`}
            >
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-display font-semibold">{p.song_title}</div>
                  <div className="text-[11px] tracking-[0.22em] uppercase text-[#4A6359] mt-1">
                    {p.genre} · {p.mood}
                  </div>
                </div>
                <div className="flex gap-2">
                  {p.platforms.map((pl) => (
                    <span key={pl} className="text-[10px] px-2 py-1 rounded-full bg-[#E8F3EE] text-[#092C20] uppercase tracking-wider font-semibold">{pl}</span>
                  ))}
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between text-xs text-[#4A6359]">
                <span>{p.caption_count} captions</span>
                <span>{new Date(p.created_at).toLocaleDateString()}</span>
              </div>
            </button>
          ))}
        </div>

        <div className="lg:col-span-7">
          {!active && (
            <div className="bg-white rounded-2xl border border-dashed border-[#E5EBE8] p-12 text-center">
              <div className="font-display font-semibold text-lg">Select a post to preview it</div>
              <p className="text-sm text-[#4A6359] mt-2">Captions and cover images will show here.</p>
            </div>
          )}
          {active && !activeDetail && <div className="text-sm text-[#4A6359]">Loading post…</div>}
          {activeDetail && (
            <div className="space-y-5" data-testid="library-detail">
              <div className="bg-white rounded-2xl border border-[#E5EBE8] p-6 flex items-start justify-between flex-wrap gap-4">
                <div>
                  <div className="text-[11px] tracking-[0.22em] uppercase text-[#4A6359] font-semibold">{activeDetail.artist_name}</div>
                  <div className="mt-1 font-display font-semibold text-2xl">{activeDetail.song_title}</div>
                  <div className="text-sm text-[#4A6359] mt-1">{activeDetail.genre} · {activeDetail.mood}</div>
                  {activeDetail.scheduled_at && (
                    <div className="mt-3 inline-flex items-center gap-2 text-xs">
                      <span className={`tracking-[0.2em] uppercase font-bold px-2 py-1 rounded-full ${STATUS_COLORS[activeDetail.status || "scheduled"]}`}>
                        {activeDetail.status || "scheduled"}
                      </span>
                      <span className="text-[#4A6359]">
                        {new Date(activeDetail.scheduled_at).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}
                      </span>
                    </div>
                  )}
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => setScheduleOpen(true)}
                    data-testid="library-schedule"
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-full brand-button text-sm"
                  >
                    <CalendarDays className="w-4 h-4" /> {activeDetail.scheduled_at ? "Reschedule" : "Schedule"}
                  </button>
                  <button
                    onClick={() => remove(activeDetail.post_id)}
                    data-testid="library-delete"
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[#092C20]/15 hover:border-red-400 hover:text-red-500 text-sm transition-colors"
                  >
                    <Trash2 className="w-4 h-4" /> Delete
                  </button>
                </div>
              </div>

              {activeDetail.images?.length > 0 && (
                <div className="grid sm:grid-cols-2 gap-4">
                  {activeDetail.images.map((img, i) => (
                    <div key={i} className="bg-white rounded-2xl border border-[#E5EBE8] p-4">
                      <div className="text-[11px] tracking-[0.22em] uppercase text-[#4A6359] font-semibold flex items-center justify-between">
                        <span>{img.platform} · {img.aspect_ratio}</span>
                        <button onClick={() => downloadImage(img, i)} className="inline-flex items-center gap-1 text-[#092C20] hover:underline">
                          <Download className="w-3.5 h-3.5" /> Download
                        </button>
                      </div>
                      <div className={`mt-3 rounded-xl overflow-hidden bg-[#F7F9F8] ${img.aspect_ratio === "9:16" ? "aspect-[9/16]" : "aspect-square"}`}>
                        <img src={`data:${img.mime_type};base64,${img.data}`} alt={img.platform} className="w-full h-full object-cover" />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="space-y-3">
                {activeDetail.captions.map((c, i) => (
                  <div key={i} className="bg-white rounded-2xl border border-[#E5EBE8] p-5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${c.platform === "instagram" ? "bg-[#E8F3EE] text-[#092C20]" : "bg-[#092C20] text-white"}`}>
                          {c.platform === "instagram" ? <Instagram className="w-4 h-4" /> : <Music2 className="w-4 h-4" />}
                        </div>
                        <div>
                          <div className="text-[10px] tracking-[0.24em] uppercase text-[#4A6359] font-semibold">{c.platform}</div>
                          <div className="font-display font-semibold">{c.style}</div>
                        </div>
                      </div>
                      <button onClick={() => copyCaption(c)} className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-[#092C20]/15 hover:border-[#092C20] text-sm">
                        <Copy className="w-3.5 h-3.5" /> Copy
                      </button>
                    </div>
                    <p className="mt-4 whitespace-pre-wrap text-[15px] leading-relaxed">{c.caption}</p>
                    {c.hashtags?.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {c.hashtags.map((h, hi) => (
                          <span key={hi} className="text-xs px-2.5 py-1 rounded-full bg-[#E8F3EE] text-[#092C20] font-medium">{h}</span>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
      <ScheduleDialog
        open={scheduleOpen}
        onClose={() => setScheduleOpen(false)}
        post={activeDetail}
        onUpdated={() => { open(activeDetail.post_id); load(); }}
      />
    </div>
  );
}
