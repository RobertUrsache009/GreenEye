import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { toast } from "sonner";
import { CalendarDays } from "lucide-react";

function toLocalInput(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function ScheduleDialog({ open, onClose, post, onUpdated }) {
  const [when, setWhen] = useState("");
  const [status, setStatus] = useState("scheduled");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open && post) {
      setWhen(toLocalInput(post.scheduled_at));
      setStatus(post.status || "scheduled");
    }
  }, [open, post]);

  if (!open || !post) return null;

  const save = async () => {
    if (!when) { toast.error("Pick a date and time"); return; }
    setSaving(true);
    try {
      const iso = new Date(when).toISOString();
      await api.patch(`/posts/${post.post_id}`, { scheduled_at: iso, status });
      toast.success("Scheduled");
      onUpdated?.();
      onClose();
    } catch {
      toast.error("Failed to schedule");
    } finally { setSaving(false); }
  };

  const clear = async () => {
    setSaving(true);
    try {
      await api.patch(`/posts/${post.post_id}`, { scheduled_at: "", status: "draft" });
      toast.success("Removed from calendar");
      onUpdated?.();
      onClose();
    } catch { toast.error("Failed to clear"); }
    finally { setSaving(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose} data-testid="schedule-dialog">
      <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#E8F3EE] text-[#092C20] flex items-center justify-center">
            <CalendarDays className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] tracking-[0.22em] uppercase text-[#4A6359] font-semibold">Schedule</div>
            <div className="font-display font-semibold text-lg">{post.song_title}</div>
          </div>
        </div>

        <div className="mt-6 space-y-4">
          <div>
            <label className="text-xs tracking-[0.22em] uppercase text-[#4A6359]">Publish date & time</label>
            <input
              type="datetime-local"
              value={when}
              onChange={(e) => setWhen(e.target.value)}
              data-testid="schedule-datetime"
              className="mt-2 w-full h-10 rounded-md border border-[#E5EBE8] px-3 text-sm focus:border-[#092C20] focus:outline-none"
            />
          </div>
          <div>
            <label className="text-xs tracking-[0.22em] uppercase text-[#4A6359]">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              data-testid="schedule-status"
              className="mt-2 w-full h-10 rounded-md border border-[#E5EBE8] px-3 text-sm focus:border-[#092C20] focus:outline-none"
            >
              <option value="scheduled">Scheduled</option>
              <option value="ready">Ready to post</option>
              <option value="published">Published</option>
              <option value="draft">Draft (unschedule)</option>
            </select>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-between">
          <button onClick={clear} disabled={saving} className="text-sm text-[#4A6359] hover:text-red-500" data-testid="schedule-clear">Remove from calendar</button>
          <div className="flex gap-3">
            <button onClick={onClose} className="px-4 py-2 rounded-full border border-[#E5EBE8] text-sm">Cancel</button>
            <button onClick={save} disabled={saving} className="brand-button px-5 py-2 rounded-full text-sm font-semibold disabled:opacity-60" data-testid="schedule-save">
              {saving ? "Saving…" : "Save"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
