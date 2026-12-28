"use client";

import { useState } from "react";
import type { OwnerData } from "@/lib/owner-sample";
import { dateFull, dateLabel, lkr, nightsOf, plural, totalOf } from "@/lib/owner-stats";
import { PageHead } from "./OwnerPortal";
import { StageTag } from "./ui";

const FILTERS = ["Upcoming", "Past", "All"] as const;

export function Bookings({ data }: { data: OwnerData }) {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("Upcoming");
  const [channel, setChannel] = useState("");
  const past = filter === "Past";
  const rows = data.stays
    .filter((s) => s.kind === "guest" && (!channel || s.channel === channel))
    .filter((s) => filter === "All" || (past ? s.checkOut <= data.today : s.checkOut > data.today));
  // Upcoming reads soonest first; anything with history reads newest first.
  if (filter !== "Upcoming") rows.reverse();

  const cell = "px-5 py-4 align-middle";
  return (
    <div>
      <PageHead title="Bookings" />
      <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
        <div role="group" aria-label="Show" className="inline-flex rounded-md border border-[#cfccc5] bg-white p-1">
          {FILTERS.map((f) => (
            <button key={f} type="button" aria-pressed={filter === f} onClick={() => setFilter(f)} className={`min-h-10 cursor-pointer rounded px-4 text-sm font-semibold ${filter === f ? "bg-forest text-white" : "text-forest hover:bg-paper"}`}>
              {f}
            </button>
          ))}
        </div>
        <label className="flex items-center gap-3 text-sm font-medium">
          Channel
          <select value={channel} onChange={(e) => setChannel(e.target.value)} className="h-11 rounded-md border border-[#cfccc5] bg-white px-3 text-base">
            <option value="">All</option>
            {Object.keys(data.channelFee).map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
      </div>
      <p aria-live="polite" className="mb-3 text-sm text-muted">{plural(rows.length, "booking")}</p>

      <div className="overflow-hidden rounded-lg border border-rule bg-white">
        <table className="w-full text-left text-sm max-lg:hidden">
          <thead className="border-b border-rule text-muted">
            <tr>{["Guest", "Dates", "Nights", "Guests", "Channel", "Status", "Total"].map((h) => <th key={h} scope="col" className={`px-5 py-3 font-medium ${h === "Total" ? "text-right" : ""}`}>{h}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-rule">
            {rows.map((s) => (
              <tr key={s.id}>
                <th scope="row" className={`${cell} font-semibold`}>{s.guest}</th>
                <td className={cell}>{dateLabel(s.checkIn)} – {dateFull(s.checkOut)}</td>
                <td className={cell}>{nightsOf(s)}</td>
                <td className={cell}>{s.guests}</td>
                <td className={cell}>{s.channel}</td>
                <td className={cell}><StageTag stay={s} today={data.today} /></td>
                <td className={`${cell} text-right font-semibold whitespace-nowrap tabular-nums`}>{lkr(totalOf(s))}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <ul className="divide-y divide-rule lg:hidden">
          {rows.map((s) => (
            <li key={s.id} className="p-4 text-sm">
              <div className="flex items-center justify-between gap-4"><p className="text-base font-semibold">{s.guest}</p><StageTag stay={s} today={data.today} /></div>
              <p className="mt-1 text-muted">{dateLabel(s.checkIn)} – {dateFull(s.checkOut)} · {plural(nightsOf(s), "night")}</p>
              <div className="mt-2 flex items-center justify-between gap-4"><p className="text-muted">{s.channel} · {plural(s.guests, "guest")}</p><p className="font-semibold tabular-nums">{lkr(totalOf(s))}</p></div>
            </li>
          ))}
        </ul>
        {!rows.length && <p className="p-8 text-center text-sm text-muted">No bookings match. Try another channel.</p>}
      </div>
    </div>
  );
}
