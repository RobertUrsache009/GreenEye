import { useState } from "react";
import { api } from "@/lib/api";
import { toast } from "sonner";
import { Sparkles, Copy, Download, Instagram, Music2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";

const GENRES = ["Pop", "Hip-Hop", "R&B", "Indie", "Rock", "Electronic", "Afrobeat", "Latin", "Country", "Jazz", "Folk", "Lo-Fi"];
const MOODS = ["Energetic", "Melancholic", "Dreamy", "Hype", "Romantic", "Dark", "Uplifting", "Chill"];

export default function CreatePost() {
  const [form, setForm] = useState({
    artist_name: "",
    song_title: "",
    genre: "Indie",
    mood: "Dreamy",
    description: "",
    platforms: ["instagram", "tiktok"],
    include_image: true,
  });
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const togglePlatform = (p) => {
    setForm((f) => ({
      ...f,
      platforms: f.platforms.includes(p) ? f.platforms.filter((x) => x !== p) : [...f.platforms, p],
    }));
  };

  const generate = async (e) => {
    e?.preventDefault();
    if (!form.artist_name || !form.song_title) {
      toast.error("Add your artist name and song title");
      return;
    }
    if (form.platforms.length === 0) {
      toast.error("Pick at least one platform");
      return;
    }
    setLoading(true);
    setResult(null);
    try {
      const { data } = await api.post("/posts/generate", form);
      setResult(data);
      toast.success("Your post variations are ready");
    } catch (e) {
      toast.error(e?.response?.data?.detail || "Generation failed");
    } finally {
      setLoading(false);
    }
  };

  const copyCaption = (c) => {
    const text = `${c.caption}\n\n${c.hashtags.join(" ")}`;
    navigator.clipboard.writeText(text);
    toast.success("Caption copied");
  };

  const downloadImage = (img, idx) => {
    const a = document.createElement("a");
    a.href = `data:${img.mime_type};base64,${img.data}`;
    a.download = `greeneye-${img.platform}-${idx}.png`;
    a.click();
  };

  return (
    <div data-testid="create-page">
      <div>
        <div className="text-xs tracking-[0.24em] uppercase text-[#4A6359] font-semibold">Post studio</div>
        <h1 className="mt-2 font-display font-semibold text-4xl tracking-tight">Create a new post</h1>
        <p className="mt-3 text-[#4A6359] max-w-xl">
          Describe the release in a few lines. We'll generate caption variations and cover visuals for Instagram and TikTok.
        </p>
      </div>

      <div className="mt-10 grid lg:grid-cols-12 gap-8">
        {/* Form */}
        <form onSubmit={generate} className="lg:col-span-5 bg-[#F7F9F8] rounded-2xl border border-[#E5EBE8] p-6 sm:p-8 space-y-5" data-testid="create-form">
          <div>
            <Label className="text-xs tracking-[0.22em] uppercase text-[#4A6359]">Artist name</Label>
            <Input
              data-testid="input-artist"
              value={form.artist_name}
              onChange={(e) => setForm({ ...form, artist_name: e.target.value })}
              placeholder="e.g. Nova Ray"
              className="mt-2 bg-white border-[#E5EBE8] focus-visible:ring-[#092C20]/20 focus-visible:border-[#092C20]"
            />
          </div>
          <div>
            <Label className="text-xs tracking-[0.22em] uppercase text-[#4A6359]">Song title</Label>
            <Input
              data-testid="input-title"
              value={form.song_title}
              onChange={(e) => setForm({ ...form, song_title: e.target.value })}
              placeholder="e.g. Midnight Drive"
              className="mt-2 bg-white border-[#E5EBE8] focus-visible:ring-[#092C20]/20 focus-visible:border-[#092C20]"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label className="text-xs tracking-[0.22em] uppercase text-[#4A6359]">Genre</Label>
              <select
                data-testid="input-genre"
                value={form.genre}
                onChange={(e) => setForm({ ...form, genre: e.target.value })}
                className="mt-2 w-full h-10 rounded-md bg-white border border-[#E5EBE8] px-3 text-sm focus:border-[#092C20] focus:outline-none"
              >
                {GENRES.map((g) => <option key={g}>{g}</option>)}
              </select>
            </div>
            <div>
              <Label className="text-xs tracking-[0.22em] uppercase text-[#4A6359]">Mood</Label>
              <select
                data-testid="input-mood"
                value={form.mood}
                onChange={(e) => setForm({ ...form, mood: e.target.value })}
                className="mt-2 w-full h-10 rounded-md bg-white border border-[#E5EBE8] px-3 text-sm focus:border-[#092C20] focus:outline-none"
              >
                {MOODS.map((m) => <option key={m}>{m}</option>)}
              </select>
            </div>
          </div>
          <div>
            <Label className="text-xs tracking-[0.22em] uppercase text-[#4A6359]">Extra context (optional)</Label>
            <Textarea
              data-testid="input-description"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Anything you want to highlight — inspiration, release date, featured artist..."
              rows={4}
              className="mt-2 bg-white border-[#E5EBE8] focus-visible:ring-[#092C20]/20 focus-visible:border-[#092C20]"
            />
          </div>

          <div>
            <Label className="text-xs tracking-[0.22em] uppercase text-[#4A6359]">Platforms</Label>
            <div className="mt-3 flex gap-3">
              <PlatformChip
                active={form.platforms.includes("instagram")}
                onClick={() => togglePlatform("instagram")}
                icon={Instagram}
                label="Instagram"
                testid="chip-ig"
              />
              <PlatformChip
                active={form.platforms.includes("tiktok")}
                onClick={() => togglePlatform("tiktok")}
                icon={Music2}
                label="TikTok"
                testid="chip-tt"
              />
            </div>
          </div>

          <label className="flex items-center gap-3 pt-2 cursor-pointer select-none" data-testid="toggle-image">
            <input
              type="checkbox"
              checked={form.include_image}
              onChange={(e) => setForm({ ...form, include_image: e.target.checked })}
              className="w-4 h-4 accent-[#092C20]"
            />
            <span className="text-sm text-[#092C20]">Generate cover images (AI)</span>
          </label>

          <button
            type="submit"
            disabled={loading}
            data-testid="generate-btn"
            className="brand-button w-full py-3.5 rounded-full text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-60"
          >
            <Sparkles className="w-4 h-4" />
            {loading ? "Generating…" : "Generate variations"}
          </button>
        </form>

        {/* Results */}
        <div className="lg:col-span-7 space-y-6" data-testid="create-result">
          {!result && !loading && (
            <div className="bg-white rounded-2xl border border-dashed border-[#E5EBE8] p-12 text-center">
              <div className="font-display text-xl font-semibold">Your variations will appear here</div>
              <p className="mt-3 text-sm text-[#4A6359] max-w-md mx-auto">
                Fill in your release details and hit generate. You'll get captions per platform and matching cover
                images ready to download.
              </p>
            </div>
          )}

          {loading && (
            <div className="bg-white rounded-2xl border border-[#E5EBE8] p-10 text-center">
              <div className="inline-block w-8 h-8 border-2 border-[#092C20] border-t-transparent rounded-full animate-spin" />
              <div className="mt-4 text-sm tracking-[0.22em] uppercase text-[#4A6359]">Composing</div>
              <div className="mt-1 text-xs text-[#4A6359]/70">This usually takes ~20–40 seconds</div>
            </div>
          )}

          {result && (
            <>
              {/* Images */}
              {result.images?.length > 0 && (
                <div className="grid sm:grid-cols-2 gap-5">
                  {result.images.map((img, i) => (
                    <div key={i} className="bg-white rounded-2xl border border-[#E5EBE8] p-4" data-testid={`image-${img.platform}`}>
                      <div className="text-[11px] tracking-[0.22em] uppercase text-[#4A6359] font-semibold flex items-center justify-between">
                        <span>{img.platform} · {img.aspect_ratio}</span>
                        <button
                          onClick={() => downloadImage(img, i)}
                          className="inline-flex items-center gap-1 text-[#092C20] hover:underline"
                          data-testid={`download-${img.platform}`}
                        >
                          <Download className="w-3.5 h-3.5" /> Download
                        </button>
                      </div>
                      <div
                        className={`mt-3 rounded-xl overflow-hidden bg-[#F7F9F8] ${img.aspect_ratio === "9:16" ? "aspect-[9/16]" : "aspect-square"}`}
                      >
                        <img
                          src={`data:${img.mime_type};base64,${img.data}`}
                          alt={`${img.platform} cover`}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Captions */}
              <div className="space-y-4">
                {result.captions.map((c, i) => (
                  <div key={i} className="bg-white rounded-2xl border border-[#E5EBE8] p-6" data-testid={`caption-${i}`}>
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
                      <button
                        onClick={() => copyCaption(c)}
                        data-testid={`copy-caption-${i}`}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[#092C20]/15 hover:border-[#092C20] text-sm transition-colors"
                      >
                        <Copy className="w-3.5 h-3.5" /> Copy
                      </button>
                    </div>
                    <p className="mt-5 whitespace-pre-wrap text-[15px] leading-relaxed">{c.caption}</p>
                    {c.hashtags?.length > 0 && (
                      <div className="mt-4 flex flex-wrap gap-2">
                        {c.hashtags.map((h, hi) => (
                          <span key={hi} className="text-xs px-2.5 py-1 rounded-full bg-[#E8F3EE] text-[#092C20] font-medium">{h}</span>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function PlatformChip({ active, onClick, icon: Icon, label, testid }) {
  return (
    <button
      type="button"
      onClick={onClick}
      data-testid={testid}
      className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-sm transition-all border ${
        active
          ? "bg-[#092C20] text-white border-[#092C20]"
          : "bg-white text-[#092C20] border-[#E5EBE8] hover:border-[#092C20]"
      }`}
    >
      <Icon className="w-4 h-4" />
      {label}
    </button>
  );
}
