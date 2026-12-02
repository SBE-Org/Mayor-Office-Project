"use client";
import { useEffect, useMemo, useState } from "react";
import clsx from "clsx";

type Official = { id: string; name: string; title: string | null; departmentId?: string | null };
type Dept = { id: string; name: string };

export function SlotPicker({ officials, labels, minDate, departments = [] }: { officials: Official[]; labels: Record<string, string>; minDate: string; departments?: Dept[] }) {
  // "" = Mayor's Office (officials without a department); otherwise a department id.
  const showDept = departments.length > 0;
  const [deptId, setDeptId] = useState("");
  const list = useMemo(() => (showDept ? officials.filter((o) => (o.departmentId ?? "") === deptId) : officials), [officials, deptId, showDept]);
  const [officialId, setOfficialId] = useState(list.length === 1 ? list[0].id : "");
  const [date, setDate] = useState("");
  const [session, setSession] = useState<"AM" | "PM">("AM");
  const [time, setTime] = useState("");
  const [slots, setSlots] = useState<{ time: string; free: boolean }[] | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (officialId && !list.some((o) => o.id === officialId)) setOfficialId(list.length === 1 ? list[0].id : "");
  }, [list, officialId]);

  useEffect(() => {
    setTime("");
    if (!officialId || !date) return setSlots(null);
    let cancelled = false;
    setLoading(true);
    fetch(`/api/availability?officialId=${encodeURIComponent(officialId)}&date=${encodeURIComponent(date)}`)
      .then((r) => (r.ok ? r.json() : []))
      .then((s) => !cancelled && setSlots(s))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [officialId, date]);

  useEffect(() => setTime(""), [session]);

  const visible = (slots ?? []).filter((s) => (session === "AM" ? Number(s.time.slice(0, 2)) < 12 : Number(s.time.slice(0, 2)) >= 13));

  return (
    <div className="space-y-4">
      {showDept && (
        <label className="block">
          <span className="label">{labels.department ?? "Department"}</span>
          <select value={deptId} onChange={(e) => setDeptId(e.target.value)} className="input">
            <option value="">{labels.mayorOffice ?? "Mayor's Office"}</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </select>
        </label>
      )}
      <label className="block">
        <span className="label">{labels.official}</span>
        <select name="officialId" required value={officialId} onChange={(e) => setOfficialId(e.target.value)} className="input">
          {list.length !== 1 && <option value="">{list.length ? labels.chooseOfficial ?? "Choose…" : labels.noOfficials ?? "No officials are available for appointments yet"}</option>}
          {list.map((o) => (
            <option key={o.id} value={o.id}>{o.name}{o.title ? ` — ${o.title}` : ""}</option>
          ))}
        </select>
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="label">{labels.date}</span>
          <input type="date" name="date" required min={minDate} value={date} onChange={(e) => setDate(e.target.value)} className="input" />
        </label>
        <label className="block">
          <span className="label">{labels.session ?? "Session"}</span>
          <select value={session} onChange={(e) => setSession(e.target.value as "AM" | "PM")} className="input">
            <option value="AM">{labels.morning ?? "Morning"}</option>
            <option value="PM">{labels.afternoon ?? "Afternoon"}</option>
          </select>
        </label>
      </div>
      <input type="hidden" name="duration" value="30" />
      <input type="hidden" name="time" value={time} />
      {date && (
        <div>
          <span className="label">{labels.availableSlots}</span>
          {loading ? (
            <p className="text-sm text-slate-500">…</p>
          ) : visible.some((s) => s.free) ? (
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
              {visible.map((s) => (
                <button
                  key={s.time}
                  type="button"
                  disabled={!s.free}
                  onClick={() => setTime(s.time)}
                  aria-pressed={time === s.time}
                  className={clsx(
                    "rounded-md border px-2 py-1.5 text-sm",
                    !s.free && "cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 line-through",
                    s.free && time !== s.time && "border-brand-200 bg-white text-brand-800 hover:bg-brand-50",
                    time === s.time && "border-brand-700 bg-brand-700 text-white",
                  )}
                >
                  {s.time}
                </button>
              ))}
            </div>
          ) : (
            <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">{labels.noSlots}</p>
          )}
        </div>
      )}
    </div>
  );
}
