"use client";

import { useState } from "react";
import type { Stay } from "@/lib/owner-sample";
import { addDays, addMonths, clashOf, dateFull, dateLabel, daysBetween, lkr, logged, newId, nightsOf, plural, totalOf, weekday } from "@/lib/owner-stats";
import { PageHead, type ViewProps } from "./OwnerPortal";
import { MonthPicker, primary, secondary, StageTag } from "./ui";

const lookOf = (s: Stay) =>
  s.kind === "owner" ? "bg-gold text-forest-deep"
  : s.status === "pending" ? "border border-dashed border-[#866a33] bg-[#fbf5e8] text-[#5d4619]"
  : "bg-forest text-white";

/** A month of stays drawn as bars, each running from midday on arrival to midday on departure. */
export function CalendarView({ data, role, month, setMonth, update }: ViewProps) {
  const [open, setOpen] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const picked = data.stays.find((s) => s.id === open && s.status !== "cancelled");

  const first = `${month}-01`;
  const end = `${addMonths(month, 1)}-01`;
  const start = addDays(first, -weekday(first));
  const weeks = Array.from({ length: Math.ceil(daysBetween(start, end) / 7) }, (_, i) => addDays(start, i * 7));
  const go = (m: string) => { setMonth(m); setOpen(null); };

  return (
    <div>
      <PageHead title="Calendar">
        <MonthPicker month={month} first={data.firstMonth} last={data.lastMonth} onChange={go} />
        <button type="button" aria-expanded={adding} onClick={() => setAdding((a) => !a)} className={primary}>{role === "team" ? "Hold dates for the owner" : "Book your own stay"}</button>
      </PageHead>

      {adding && (
        <OwnerStayForm
          data={data}
          onClose={() => setAdding(false)}
          onAdd={(s) => { update((d) => logged({ ...d, stays: [...d.stays, s].sort((a, b) => a.checkIn.localeCompare(b.checkIn)) }, "Bookings", `Owner stay added, ${dateLabel(s.checkIn)} – ${dateLabel(s.checkOut)}`)); setAdding(false); setMonth(s.checkIn.slice(0, 7)); setOpen(s.id); }}
        />
      )}

      <div className="overflow-hidden rounded-lg border border-rule bg-white">
        <div aria-hidden className="grid grid-cols-7 border-b border-rule text-center text-xs font-semibold text-muted">
          {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <span key={d} className="py-3">{d}</span>)}
        </div>
        {weeks.map((week) => {
          const days = Array.from({ length: 7 }, (_, i) => addDays(week, i));
          const stays = data.stays.filter((s) => s.status !== "cancelled" && s.checkIn < addDays(week, 7) && s.checkOut >= week);
          return (
            <div key={week} className="relative grid grid-cols-7 border-b border-rule last:border-b-0">
              {days.map((d, i) => (
                <div key={d} className={`h-24 p-2 text-sm max-md:h-[4.5rem] max-md:p-1.5 max-md:text-xs ${i ? "border-l border-rule" : ""} ${d.startsWith(month) ? "" : "bg-paper text-[#767d78]"}`}>
                  <time dateTime={d} aria-current={d === data.today ? "date" : undefined} className={d === data.today ? "grid h-6 w-6 place-items-center rounded-full bg-blue font-semibold text-white" : "inline-block h-6 leading-6"}>
                    {Number(d.slice(8))}
                  </time>
                </div>
              ))}
              {stays.map((s) => {
                // Positions are in days from Monday; arrival and departure sit mid-day so stays can share a date.
                const from = Math.max(0, daysBetween(week, s.checkIn) + 0.5);
                const to = Math.min(7, daysBetween(week, s.checkOut) + 0.5);
                const begins = s.checkIn >= week;
                const ends = s.checkOut < addDays(week, 7);
                return (
                  <button
                    key={s.id}
                    type="button"
                    aria-pressed={open === s.id}
                    aria-label={`${s.guest}, ${dateLabel(s.checkIn)} to ${dateLabel(s.checkOut)}${s.status === "pending" ? ", pending" : ""}`}
                    onClick={() => setOpen(open === s.id ? null : s.id)}
                    style={{ left: `calc(${(from / 7) * 100}% + ${begins ? 2 : 0}px)`, width: `calc(${((to - from) / 7) * 100}% - ${(begins ? 2 : 0) + (ends ? 2 : 0)}px)` }}
                    className={`absolute top-11 h-8 cursor-pointer truncate px-3 text-left text-xs font-semibold hover:brightness-110 max-md:top-9 max-md:h-7 max-md:px-1.5 max-md:text-[0.6875rem] ${begins ? "rounded-l-full" : ""} ${ends ? "rounded-r-full" : ""} ${lookOf(s)} ${open === s.id ? "z-10 ring-2 ring-blue" : ""}`}
                  >
                    {/* A stub of a day or less has no room for a name. */}
                    {to - from > 1 ? s.guest : ""}
                  </button>
                );
              })}
            </div>
          );
        })}
      </div>

      <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted">
        <li className="flex items-center gap-2"><i className="h-3 w-5 rounded-full bg-forest" />Guest booking</li>
        <li className="flex items-center gap-2"><i className="h-3 w-5 rounded-full border border-dashed border-[#866a33] bg-[#fbf5e8]" />Pending</li>
        <li className="flex items-center gap-2"><i className="h-3 w-5 rounded-full bg-gold" />Your own stay</li>
      </ul>

      <div aria-live="polite" className="mt-6">
        {picked ? (
          <div className="rounded-lg border border-rule bg-white p-5">
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-lg font-semibold">{picked.guest}</h2>
              <StageTag stay={picked} today={data.today} />
            </div>
            <dl className="mt-4 grid grid-cols-5 gap-5 text-sm max-lg:grid-cols-2">
              {[
                ["Check-in", dateFull(picked.checkIn)],
                ["Check-out", dateFull(picked.checkOut)],
                ["Length", plural(nightsOf(picked), "night")],
                ["Booked through", picked.channel ?? "Your own use"],
                ["Total", picked.kind === "owner" ? "No charge" : lkr(totalOf(picked))],
              ].map(([k, v]) => <div key={k}><dt className="text-muted">{k}</dt><dd className="mt-1 font-semibold">{v}</dd></div>)}
            </dl>
            {picked.remark && <p className="mt-4 border-t border-rule pt-4 text-sm">{picked.remark}</p>}
            {role === "team" && picked.kind === "owner" && picked.checkOut > data.today && (
              <button
                type="button"
                className={`${secondary} mt-4`}
                onClick={() => update((d) => logged({ ...d, stays: d.stays.map((s) => (s.id === picked.id ? { ...s, status: "cancelled" as const } : s)) }, "Bookings", `Owner stay cancelled, ${dateLabel(picked.checkIn)} – ${dateLabel(picked.checkOut)}`))}
              >Cancel this stay and free the dates</button>
            )}
          </div>
        ) : (
          <p className="text-sm text-muted">Select a stay to see its details.</p>
        )}
      </div>
    </div>
  );
}

function OwnerStayForm({ data, onAdd, onClose }: { data: ViewProps["data"]; onAdd: (s: Stay) => void; onClose: () => void }) {
  const [error, setError] = useState("");
  const last = `${addMonths(data.lastMonth, 1)}-01`;
  const field = "mt-1.5 block h-11 w-44 rounded-md border border-[#b9b6af] bg-white px-3 text-base max-md:w-full";
  return (
    <form
      noValidate
      className="mb-6 rounded-lg border border-rule bg-white p-5"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const checkIn = String(f.get("in"));
        const checkOut = String(f.get("out"));
        if (!checkIn || !checkOut) return setError("Choose both dates.");
        if (checkIn < data.today) return setError("The arrival date has already passed.");
        if (checkOut <= checkIn) return setError("The departure date must be after the arrival date.");
        if (checkOut > last) return setError(`Choose dates before ${dateFull(last)}.`);
        const clash = clashOf(data, checkIn, checkOut);
        if (clash) return setError(`${clash.guest} is booked ${dateLabel(clash.checkIn)} – ${dateLabel(clash.checkOut)}. Choose other dates.`);
        onAdd({ id: newId(), kind: "owner", guest: "Owner stay", guests: 0, channel: null, checkIn, checkOut, nightly: 0, status: "confirmed", bookedOn: data.today, source: "leona" });
      }}
    >
      <h2 className="text-base font-semibold">Owner stay</h2>
      <p className="mt-1 text-sm text-muted">These dates will show as taken on the calendar.</p>
      <div className="mt-4 flex flex-wrap items-end gap-4">
        <label className="text-sm font-medium max-md:w-full">Arrival<input type="date" name="in" min={data.today} max={last} className={field} /></label>
        <label className="text-sm font-medium max-md:w-full">Departure<input type="date" name="out" min={data.today} max={last} className={field} /></label>
        <button type="submit" className={primary}>Add stay</button>
        <button type="button" onClick={onClose} className={secondary}>Cancel</button>
      </div>
      {error && <p role="alert" className="mt-3 text-sm font-semibold text-[#a33a2a]">{error}</p>}
    </form>
  );
}
