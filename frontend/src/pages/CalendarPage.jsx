import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import { toast } from "sonner";
import { ChevronLeft, ChevronRight, Instagram, Music2, CalendarDays } from "lucide-react";
import { Link } from "react-router-dom";

const STATUS_COLORS = {
  scheduled: "bg-[#E8F3EE] text-[#092C20]",
  ready: "bg-[#092C20] text-white",
  published: "bg-[#1E8755] text-white",
  draft: "bg-[#F7F9F8] text-[#4A6359] border border-[#E5EBE8]",
};

function startOfMonth(d) { return new Date(d.getFullYear(), d.getMonth(), 1); }
function addMonths(d, n) { return new Date(d.getFullYear(), d.getMonth() + n, 1); }
function sameDay(a, b) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

export default function CalendarPage() {
  const [items, setItems] = useState([]);
  const [cursor, setCursor] = useState(startOfMonth(new Date()));
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    api.get("/calendar").then(({ data }) => setItems(data)).catch(() => setItems([])).finally(() => setLoading(false));
  };
  useEffect(() => { load(); }, []);

  const days = useMemo(() => {
    const first = startOfMonth(cursor);
    const startWeekday = (first.getDay() + 6) % 7; // Monday start
    const daysInMonth = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0).getDate();
    const grid = [];
    for (let i = 0; i < startWeekday; i++) grid.push(null);
    for (let d = 1; d <= daysInMonth; d++) grid.push(new Date(cursor.getFullYear(), cursor.getMonth(), d));
    while (grid.length % 7 !== 0) grid.push(null);
    return grid;
  }, [cursor]);

  const postsForDay = (day) => items.filter((p) => sameDay(new Date(p.scheduled_at), day));

  const monthLabel = cursor.toLocaleDateString(undefined, { month: "long", year: "numeric" });

  const updateStatus = async (post_id, status) => {
    try {
      await api.patch(`/posts/${post_id}`, { status });
      toast.success(`Marked ${status}`);
      load();
    } catch {
      toast.error("Failed to update");
    }
  };

  return (
    <div data-testid="calendar-page">
      <div className="flex items-end justify-between flex-wrap gap-4">
        <div>
          <div className="text-xs tracking-[0.24em] uppercase text-[#4A6359] font-semibold">Schedule</div>
          <h1 className="mt-2 font-display font-semibold text-4xl tracking-tight">Calendar</h1>
          <p className="mt-3 text-[#4A6359] max-w-xl">Plan every release — scheduled posts show up here with their status.</p>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={() => setCursor(addMonths(cursor, -1))} className="w-10 h-10 rounded-full border border-[#E5EBE8] hover:border-[#092C20] transition-colors flex items-center justify-center" data-testid="cal-prev">
            <ChevronLeft className="w-4 h-4" />
          </button>
          <div className="font-display font-semibold text-xl min-w-[180px] text-center" data-testid="cal-month">{monthLabel}</div>
          <button onClick={() => setCursor(addMonths(cursor, 1))} className="w-10 h-10 rounded-full border border-[#E5EBE8] hover:border-[#092C20] transition-colors flex items-center justify-center" data-testid="cal-next">
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="mt-8 bg-white rounded-2xl border border-[#E5EBE8] overflow-hidden">
        <div className="grid grid-cols-7 bg-[#F7F9F8] border-b border-[#E5EBE8]">
          {["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].map((d) => (
            <div key={d} className="px-4 py-3 text-[11px] tracking-[0.22em] uppercase text-[#4A6359] font-semibold">{d}</div>
          ))}
        </div>
        <div className="grid grid-cols-7">
          {days.map((day, i) => {
            const todays = day ? postsForDay(day) : [];
            const isToday = day && sameDay(day, new Date());
            return (
              <div key={i} className={`min-h-[120px] border-r border-b border-[#E5EBE8] p-2 ${i % 7 === 6 ? "border-r-0" : ""}`}>
                {day && (
                  <div className="flex items-center justify-between">
                    <div className={`w-7 h-7 flex items-center justify-center rounded-full text-sm ${isToday ? "bg-[#092C20] text-white font-semibold" : "text-[#4A6359]"}`}>{day.getDate()}</div>
                  </div>
                )}
                <div className="mt-2 space-y-1">
                  {todays.map((p) => (
                    <div key={p.post_id} className="rounded-lg bg-[#F7F9F8] border border-[#E5EBE8] p-2 text-left group" data-testid={`cal-item-${p.post_id}`}>
                      <div className="flex items-center justify-between gap-2">
                        <div className="text-xs font-semibold truncate">{p.song_title}</div>
                        <span className={`text-[9px] tracking-[0.2em] uppercase px-1.5 py-0.5 rounded-full font-bold ${STATUS_COLORS[p.status] || STATUS_COLORS.scheduled}`}>
                          {p.status}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center gap-1.5 text-[10px] text-[#4A6359]">
                        {p.platforms.includes("instagram") && <Instagram className="w-3 h-3" />}
                        {p.platforms.includes("tiktok") && <Music2 className="w-3 h-3" />}
                        <span>{new Date(p.scheduled_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                      </div>
                      <div className="mt-1 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        {["ready","published"].map((s) => (
                          <button
                            key={s}
                            onClick={() => updateStatus(p.post_id, s)}
                            className="text-[9px] tracking-wider uppercase px-1.5 py-0.5 rounded bg-white border border-[#E5EBE8] hover:border-[#092C20]"
                            data-testid={`cal-mark-${s}-${p.post_id}`}
                          >
                            {s === "ready" ? "Ready" : "Posted"}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {!loading && items.length === 0 && (
        <div className="mt-8 bg-[#F7F9F8] rounded-2xl border border-dashed border-[#E5EBE8] p-10 text-center">
          <div className="w-12 h-12 mx-auto rounded-full bg-[#E8F3EE] text-[#092C20] flex items-center justify-center">
            <CalendarDays className="w-5 h-5" />
          </div>
          <div className="mt-4 font-display font-semibold text-lg">Nothing scheduled yet</div>
          <p className="mt-2 text-sm text-[#4A6359]">Open any post in your library and schedule it to the calendar.</p>
          <Link to="/library" className="mt-5 inline-flex brand-button px-5 py-3 rounded-full text-sm font-semibold">
            Go to library
          </Link>
        </div>
      )}
    </div>
  );
}
