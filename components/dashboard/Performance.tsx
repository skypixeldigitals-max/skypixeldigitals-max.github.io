"use client";

import { useState } from "react";
import type { OwnerData } from "@/lib/owner-sample";
import { axis, axisLabel, CHANNELS, lkr, monthLabel, monthShort, monthsOf, performance, plural } from "@/lib/owner-stats";
import { PageHead } from "./OwnerPortal";
import { Card } from "./ui";

/** Checked for colour-blind readers in this order, which is also the stacking order. */
const COLOUR = ["#1f7a55", "#c08a1e", "#3f72b7"];
const RANGES = ["So far", "Coming up", "All"] as const;

export function Performance({ data }: { data: OwnerData }) {
  const [range, setRange] = useState<(typeof RANGES)[number]>("So far");
  const now = data.today.slice(0, 7);
  const months = monthsOf(data).filter((m) => range === "All" || (range === "So far" ? m <= now : m > now));
  const p = performance(data, months);
  const best = [...p.channels].sort((a, b) => b.income - a.income)[0];
  const direct = p.channels.find((c) => c.channel === "Direct")!;
  const saved = direct.income * data.channelFee.Airbnb;
  const maxBucket = Math.max(1, ...p.buckets.map((b) => b.count));

  return (
    <div>
      <PageHead title="Performance" />
      <div className="mb-6 flex flex-wrap items-center gap-4">
        <div role="group" aria-label="Period" className="inline-flex rounded-md border border-[#cfccc5] bg-white p-1">
          {RANGES.map((r) => (
            <button key={r} type="button" aria-pressed={range === r} onClick={() => setRange(r)} className={`min-h-10 cursor-pointer rounded px-4 text-sm font-semibold ${range === r ? "bg-forest text-white" : "text-forest hover:bg-paper"}`}>{r}</button>
          ))}
        </div>
        <p aria-live="polite" className="text-sm text-muted">{monthLabel(months[0])} to {monthLabel(months[months.length - 1])}</p>
      </div>

      <Card>
        <dl className="grid grid-cols-4 max-lg:grid-cols-2">
          {[
            ["Booking income", lkr(p.gross)],
            ["Bookings", String(p.bookings)],
            ["Average stay", `${p.averageStay.toFixed(1)} nights`],
            ["Booked ahead", `${p.averageLead} days`],
          ].map(([label, value], i) => (
            <div key={label} className={`border-rule p-5 max-md:p-4 ${i ? "lg:border-l" : ""} ${i % 2 ? "max-lg:border-l" : ""} ${i > 1 ? "max-lg:border-t" : ""}`}>
              <dt className="text-sm text-muted">{label}</dt>
              <dd className="mt-2 text-2xl font-bold tracking-[-0.02em] whitespace-nowrap max-md:text-lg">{value}</dd>
            </div>
          ))}
        </dl>
      </Card>

      <Card title="Where bookings come from" className="mt-6">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-rule text-muted">
              <tr>
                <th scope="col" className="px-5 py-3 max-md:px-4 font-medium">Channel</th>
                <th scope="col" className="py-3 pr-5 max-md:pr-4 font-medium">Share of income</th>
                {["Bookings", "Nights", "Per night", "Channel fee", "Income"].map((h) => (
                  <th key={h} scope="col" className={`py-3 pr-5 max-md:pr-4 text-right font-medium whitespace-nowrap ${h === "Income" ? "" : "max-md:hidden"}`}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-rule">
              {p.channels.map((c, i) => (
                <tr key={c.channel}>
                  <th scope="row" className="px-5 py-4 max-md:px-4 font-semibold whitespace-nowrap"><i className="mr-3 max-md:mr-2 inline-block h-3 w-3 rounded-sm" style={{ background: COLOUR[i] }} />{c.channel}</th>
                  <td className="w-full min-w-24 max-md:min-w-14 py-4 pr-5 max-md:pr-4">
                    <span className="flex items-center gap-3">
                      <span className="h-2 flex-1 overflow-hidden rounded-full bg-[#eeece8] max-md:hidden"><span className="block h-full rounded-full" style={{ width: `${c.share * 100}%`, background: COLOUR[i] }} /></span>
                      <span className="w-9 text-right tabular-nums">{Math.round(c.share * 100)}%</span>
                    </span>
                  </td>
                  <td className="py-4 pr-5 max-md:pr-4 text-right tabular-nums max-md:hidden">{c.bookings}</td>
                  <td className="py-4 pr-5 max-md:pr-4 text-right tabular-nums max-md:hidden">{c.nights}</td>
                  <td className="py-4 pr-5 max-md:pr-4 text-right whitespace-nowrap tabular-nums max-md:hidden">{lkr(c.average)}</td>
                  <td className="py-4 pr-5 max-md:pr-4 text-right whitespace-nowrap tabular-nums max-md:hidden">{lkr(c.fee)}</td>
                  <td className="py-4 pr-5 max-md:pr-4 text-right font-semibold whitespace-nowrap tabular-nums">{lkr(c.income)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {p.gross > 0 && (
          <p className="border-t border-rule px-5 py-4 text-sm">
            {best.channel} brings in the most, at {Math.round(best.share * 100)}% of income.
            {saved > 0 && ` Direct bookings had no channel fee, which saved about ${lkr(saved)} compared with Airbnb.`}
          </p>
        )}
      </Card>

      <div className="mt-6 grid grid-cols-[minmax(0,3fr)_minmax(0,2fr)] gap-6 max-lg:grid-cols-1">
        <Card title="Income by month and channel"><Stacked rows={p.byMonth} /></Card>
        <Card title="How far ahead guests book">
          <ul className="space-y-5 p-5">
            {p.buckets.map((b) => (
              <li key={b.label} className="text-sm">
                <p className="flex justify-between gap-4"><span>{b.label}</span><span className="font-semibold">{plural(b.count, "booking")}</span></p>
                <div className="mt-2 h-3"><span className="block h-full rounded-r bg-forest" style={{ width: `${(b.count / maxBucket) * 100}%` }} /></div>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}

function Stacked({ rows }: { rows: { month: string; parts: number[] }[] }) {
  const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
  const { top, ticks } = axis(Math.max(...rows.map((r) => sum(r.parts))));
  return (
    <div className="p-5">
      <ul className="mb-6 flex flex-wrap gap-x-5 gap-y-2 text-sm">
        {CHANNELS.map((c, i) => <li key={c} className="flex items-center gap-2"><i className="h-3 w-3 rounded-sm" style={{ background: COLOUR[i] }} />{c}</li>)}
      </ul>
      <div className="relative ml-12 h-56">
        {ticks.map((t) => (
          <div key={t} className="absolute inset-x-0 border-t border-rule" style={{ bottom: `${(t / top) * 100}%` }}>
            <span className="absolute right-full mr-3 -translate-y-1/2 text-xs text-muted tabular-nums">{axisLabel(t)}</span>
          </div>
        ))}
        <div className="absolute inset-0 flex">
          {rows.map((r, i) => (
            <div key={r.month} tabIndex={0} role="img" aria-label={`${monthLabel(r.month)}: ${CHANNELS.map((c, k) => `${c} ${lkr(r.parts[k])}`).join(", ")}`} className="group relative flex h-full flex-1 items-end justify-center">
              <span className="flex w-6 max-w-[70%] flex-col-reverse gap-[2px] overflow-hidden rounded-t group-hover:brightness-110" style={{ height: `${(sum(r.parts) / top) * 100}%` }}>
                {r.parts.map((v, k) => v > 0 && <i key={k} style={{ flex: `${v} 0 0`, background: COLOUR[k] }} />)}
              </span>
              <span className={`pointer-events-none absolute top-0 z-10 hidden rounded-md bg-ink px-3 py-2 text-xs whitespace-nowrap text-white/80 group-hover:block group-focus-visible:block ${i < rows.length / 2 ? "left-0" : "right-0"}`}>
                <span className="block text-sm font-semibold text-white">{lkr(sum(r.parts))}</span>
                {monthLabel(r.month)}
                {CHANNELS.map((c, k) => (
                  <span key={c} className="mt-1 flex items-center gap-2"><i className="h-0.5 w-3" style={{ background: COLOUR[k] }} /><b className="text-white">{lkr(r.parts[k])}</b> {c}</span>
                ))}
              </span>
            </div>
          ))}
        </div>
      </div>
      <div aria-hidden className="mt-2 ml-12 flex text-center text-xs text-muted">{rows.map((r, i) => <span key={r.month} className="flex-1">{i % Math.ceil(rows.length / 12) ? "" : monthShort(r.month)}</span>)}</div>
      <p className="mt-4 text-sm text-muted">LKR, before fees.</p>
    </div>
  );
}
